import axios from "axios";

// ============================================================
// CONFIGURATION
// ============================================================

const BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");

const REQUEST_TIMEOUT = 20000;

export const REFRESH_TOKEN_KEY = "blissora_refresh_token";

if (!BASE_URL) {
  console.error(
    "[Blissora] VITE_API_BASE_URL is not configured. " +
      "Copy .env.example to .env and restart the development server.",
  );
}

function createClientError(code, message) {
  const error = new Error(message);
  error.code = code;

  return error;
}

function assertBaseUrl() {
  if (!BASE_URL) {
    throw createClientError(
      "CLIENT_CONFIGURATION_ERROR",
      "The API server URL is not configured.",
    );
  }
}

// ============================================================
// AUTHENTICATION BRIDGE
// ============================================================

export const authBridge = {
  getAccessToken: () => null,
  setTokens: () => {},
  onAuthFailure: () => {},
};

export function registerAuthHandlers(handlers) {
  Object.assign(authBridge, handlers);
}

// ============================================================
// API CLIENTS
// ============================================================

const clientConfig = {
  baseURL: BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
};

export const api = axios.create(clientConfig);

// Separate client prevents recursive refresh attempts.
const refreshApi = axios.create(clientConfig);

// ============================================================
// AUTHENTICATION HELPERS
// ============================================================

const AUTH_ENDPOINT_PATTERN =
  /(?:^|\/)auth\/(?:login|register|refresh|logout)\/?$/;

const ACCOUNT_DISABLED_CODES = new Set([
  "ACCOUNT_DISABLED",
  "ACCOUNT_INACTIVE",
]);

const SESSION_DEAD_CODES = new Set([
  "UNAUTHORIZED",
  "INVALID_TOKEN",
  "INVALID_REFRESH_TOKEN",
  "REFRESH_TOKEN_EXPIRED",
  ...ACCOUNT_DISABLED_CODES,
]);

function isAuthEndpoint(url = "") {
  return AUTH_ENDPOINT_PATTERN.test(url.split(/[?#]/)[0]);
}

function getStoredRefreshToken() {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    throw createClientError(
      "CLIENT_REFRESH_STORAGE_UNAVAILABLE",
      "Your browser does not allow local storage access.",
    );
  }
}

function storeRefreshToken(token) {
  try {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } catch {
    throw createClientError(
      "CLIENT_REFRESH_STORAGE_UNAVAILABLE",
      "Unable to save your authentication session.",
    );
  }
}

function getRequestAccessToken(config) {
  const authorization =
    config?.headers?.get?.("Authorization") || config?.headers?.Authorization;

  if (
    typeof authorization !== "string" ||
    !authorization.startsWith("Bearer ")
  ) {
    return null;
  }

  return authorization.slice(7);
}

// ============================================================
// SESSION LIFECYCLE
// ============================================================

let sessionVersion = 0;
let refreshFlight = null;
let lastRotation = null;

// Ignore pending refresh responses from previous sessions.
export function invalidateRefreshSession() {
  sessionVersion += 1;
  refreshFlight = null;
  lastRotation = null;
}

// ============================================================
// RESPONSE DATA EXTRACTION
// ============================================================

export function unwrapApiData(response) {
  const body = response?.data;

  if (
    body !== null &&
    typeof body === "object" &&
    Object.prototype.hasOwnProperty.call(body, "data")
  ) {
    return body.data;
  }

  return body;
}

// Invoice requests use responseType: "blob".
// Their JSON error responses must be decoded before handling.
async function normalizeErrorResponse(error) {
  const response = error?.response;
  const body = response?.data;

  if (
    !response ||
    typeof Blob === "undefined" ||
    !(body instanceof Blob) ||
    body.size > 1024 * 1024
  ) {
    return;
  }

  try {
    const parsed = JSON.parse(await body.text());

    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      response.data = parsed;
    }
  } catch {
    // Non-JSON responses use standard HTTP error messages.
  }
}

// ============================================================
// REQUEST INTERCEPTOR
// ============================================================

api.interceptors.request.use((config) => {
  assertBaseUrl();

  const token = isAuthEndpoint(config.url) ? null : authBridge.getAccessToken();

  // Prevent retrying an old request with a new user's token.
  if (
    config._retry &&
    (config._sessionVersion !== sessionVersion ||
      config._retryAccessToken !== token)
  ) {
    throw createClientError(
      "CLIENT_SESSION_CHANGED",
      "The authentication session has changed.",
    );
  }

  config._sessionVersion = sessionVersion;

  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  } else {
    config.headers.delete("Authorization");
  }

  return config;
});

// ============================================================
// REFRESH TOKEN MANAGEMENT
// ============================================================

export function refreshTokens() {
  let refreshToken;

  try {
    assertBaseUrl();

    refreshToken = getStoredRefreshToken();

    if (!refreshToken) {
      throw createClientError(
        "CLIENT_NO_REFRESH_TOKEN",
        "No refresh token is available.",
      );
    }
  } catch (error) {
    return Promise.reject(error);
  }

  const currentVersion = sessionVersion;
  const previousAccessToken = authBridge.getAccessToken();

  // Concurrent requests share a single refresh operation.
  if (
    refreshFlight &&
    refreshFlight.token === refreshToken &&
    refreshFlight.version === currentVersion &&
    refreshFlight.accessToken === previousAccessToken
  ) {
    return refreshFlight.promise;
  }

  const flight = {
    token: refreshToken,
    accessToken: previousAccessToken,
    version: currentVersion,
    promise: null,
  };

  refreshFlight = flight;

  function assertSessionUnchanged() {
    if (
      sessionVersion !== currentVersion ||
      getStoredRefreshToken() !== refreshToken ||
      authBridge.getAccessToken() !== previousAccessToken
    ) {
      throw createClientError(
        "CLIENT_SESSION_CHANGED",
        "The authentication session has changed.",
      );
    }
  }

  flight.promise = refreshApi
    .post("/auth/refresh", { refreshToken })
    .then(
      (response) => {
        assertSessionUnchanged();

        const data = unwrapApiData(response);

        if (
          typeof data?.accessToken !== "string" ||
          !data.accessToken.trim() ||
          typeof data?.refreshToken !== "string" ||
          !data.refreshToken.trim()
        ) {
          throw createClientError(
            "CLIENT_INVALID_REFRESH_RESPONSE",
            "The server returned an invalid authentication response.",
          );
        }

        // Persist the rotated refresh token.
        storeRefreshToken(data.refreshToken);

        // Remember the latest rotation for delayed 401 responses.
        lastRotation = {
          from: previousAccessToken,
          to: data.accessToken,
          refreshToken: data.refreshToken,
          version: currentVersion,
        };

        authBridge.setTokens(data);

        return data;
      },

      (error) => {
        // A failed refresh from an old session must not
        // invalidate a newly authenticated user.
        assertSessionUnchanged();

        throw error;
      },
    )
    .finally(() => {
      if (refreshFlight === flight) {
        refreshFlight = null;
      }
    });

  return flight.promise;
}

// ============================================================
// SESSION FAILURE HANDLING
// ============================================================

function handleAuthFailure(message, expectedVersion) {
  // Invalidating the session immediately prevents duplicate
  // handling from simultaneous failed requests.
  if (expectedVersion !== sessionVersion) {
    return;
  }

  invalidateRefreshSession();

  authBridge.onAuthFailure(message);
}

function shouldEndSession(error) {
  const status = error?.response?.status;
  const errorCode = error?.response?.data?.errorCode;

  // These status checks apply specifically to failed refreshes.
  if (status === 401 || status === 403) {
    return true;
  }

  if (SESSION_DEAD_CODES.has(errorCode)) {
    return true;
  }

  return [
    "CLIENT_NO_REFRESH_TOKEN",
    "CLIENT_INVALID_REFRESH_RESPONSE",
    "CLIENT_REFRESH_STORAGE_UNAVAILABLE",
  ].includes(error?.code);
}

function getSessionFailureMessage(errorCode) {
  if (ACCOUNT_DISABLED_CODES.has(errorCode)) {
    return "Your account has been disabled.";
  }

  return "Your session has expired. Please sign in again.";
}

// ============================================================
// REQUEST RETRY HELPERS
// ============================================================

function wasRecentlyRefreshed(previousToken, currentToken) {
  if (!lastRotation || !previousToken || !currentToken) {
    return false;
  }

  try {
    return (
      lastRotation.version === sessionVersion &&
      lastRotation.from === previousToken &&
      lastRotation.to === currentToken &&
      lastRotation.refreshToken === getStoredRefreshToken()
    );
  } catch {
    return false;
  }
}

function retryRequest(config, accessToken) {
  config._retry = true;
  config._retryAccessToken = accessToken;

  return api(config);
}

// ============================================================
// RESPONSE INTERCEPTOR
// ============================================================

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const response = error?.response;
    const originalRequest = error?.config;

    // Network errors, timeouts and cancelled requests
    // remain the responsibility of the calling component.
    if (!response || !originalRequest) {
      throw error;
    }

    // Decode JSON errors returned by PDF invoice requests.
    await normalizeErrorResponse(error);

    const { status, data } = response;
    const errorCode = data?.errorCode;

    // Authentication endpoints manage their own errors.
    if (isAuthEndpoint(originalRequest.url)) {
      throw error;
    }

    // Ignore errors unrelated to authentication.
    if (status !== 401 && status !== 403) {
      throw error;
    }

    if (errorCode === "INVALID_CREDENTIALS") {
      throw error;
    }

    // Ignore responses from invalidated sessions.
    if (originalRequest._sessionVersion !== sessionVersion) {
      throw error;
    }

    const requestToken = getRequestAccessToken(originalRequest);

    const currentToken = authBridge.getAccessToken();

    // Public unauthenticated requests never trigger refresh.
    if (!requestToken || !currentToken) {
      throw error;
    }

    // A delayed response may belong to a previously rotated token.
    if (requestToken !== currentToken) {
      if (
        status === 401 &&
        errorCode === "TOKEN_EXPIRED" &&
        !originalRequest._retry &&
        wasRecentlyRefreshed(requestToken, currentToken)
      ) {
        return retryRequest(originalRequest, currentToken);
      }

      throw error;
    }

    // Disabled accounts must not attempt silent refresh.
    if (ACCOUNT_DISABLED_CODES.has(errorCode)) {
      handleAuthFailure(
        getSessionFailureMessage(errorCode),
        originalRequest._sessionVersion,
      );

      throw error;
    }

    // Ordinary role-based permission errors must not log out users.
    if (status === 403) {
      throw error;
    }

    // Expired access token: silently refresh once.
    if (errorCode === "TOKEN_EXPIRED" && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const tokens = await refreshTokens();

        return retryRequest(originalRequest, tokens.accessToken);
      } catch (refreshError) {
        const sessionStillCurrent =
          originalRequest._sessionVersion === sessionVersion &&
          authBridge.getAccessToken() === requestToken;

        if (sessionStillCurrent && shouldEndSession(refreshError)) {
          const info = getErrorInfo(refreshError);

          handleAuthFailure(
            getSessionFailureMessage(info.errorCode),
            originalRequest._sessionVersion,
          );
        }

        // Temporary network failures preserve the session.
        throw refreshError;
      }
    }

    // Refresh already attempted, or session credentials rejected.
    if (errorCode === "TOKEN_EXPIRED" || SESSION_DEAD_CODES.has(errorCode)) {
      handleAuthFailure(
        getSessionFailureMessage(errorCode),
        originalRequest._sessionVersion,
      );
    }

    throw error;
  },
);

// ============================================================
// VALIDATION ERROR PARSING
// ============================================================

export function parseValidationError(message) {
  if (typeof message !== "string" || !message.trim()) {
    return {
      formError: null,
      fields: {},
    };
  }

  const fields = {};
  const formErrors = [];

  const parts = message
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

  for (const part of parts) {
    const separatorIndex = part.indexOf(":");

    if (separatorIndex <= 0) {
      formErrors.push(part);
      continue;
    }

    const field = part.slice(0, separatorIndex).trim();

    const value = part.slice(separatorIndex + 1).trim();

    const validFieldName =
      /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field) &&
      !["__proto__", "constructor", "prototype"].includes(field);

    if (validFieldName && value) {
      fields[field] = Object.hasOwn(fields, field)
        ? `${fields[field]}; ${value}`
        : value;
    } else {
      formErrors.push(part);
    }
  }

  return {
    formError: formErrors.length ? formErrors.join("; ") : null,

    fields,
  };
}

// ============================================================
// CENTRALIZED ERROR NORMALIZATION
// ============================================================

const DEFAULT_ERROR_MESSAGES = {
  400: "Please check the information you entered.",
  401: "Authentication is required. Please sign in.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource could not be found.",
  409: "This action conflicts with existing information.",
  422: "Please check the information you entered.",
  429: "Too many requests. Please try again later.",
  500: "Something went wrong on our server.",
  502: "The server is temporarily unavailable.",
  503: "The service is temporarily unavailable.",
  504: "The server took too long to respond.",
};

export function getErrorInfo(error) {
  const response = error?.response;
  const data = response?.data;

  // Backend error responses.
  if (response) {
    const status = response.status;

    const errorCode =
      typeof data?.errorCode === "string" ? data.errorCode : null;

    const backendMessage =
      typeof data?.message === "string" ? data.message.trim() : "";

    return {
      status,
      errorCode,

      // Do not expose internal server details.
      message:
        (status < 500 ? backendMessage : "") ||
        DEFAULT_ERROR_MESSAGES[status] ||
        "Something went wrong. Please try again.",
    };
  }

  // Cancelled API request.
  if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
    return {
      status: 0,
      errorCode: "REQUEST_CANCELLED",
      message: "The request was cancelled.",
    };
  }

  // Request timeout.
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return {
      status: 0,
      errorCode: "REQUEST_TIMEOUT",
      message: "The server is taking too long to respond. Please try again.",
    };
  }

  // Explicitly generated client errors.
  if (typeof error?.code === "string" && error.code.startsWith("CLIENT_")) {
    return {
      status: 0,
      errorCode: error.code,
      message: error.message,
    };
  }

  // Network or connectivity failure.
  return {
    status: 0,
    errorCode: null,
    message:
      "Unable to connect to the server. Please check your internet connection and try again.",
  };
}
