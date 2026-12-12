import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useLocation, useNavigate } from "react-router-dom";

import {
  api,
  REFRESH_TOKEN_KEY,
  registerAuthHandlers,
  getErrorInfo,
  refreshTokens,
  unwrapApiData,
  invalidateRefreshSession,
} from "../api/client.api";

import { useToast } from "./ToastContext";

// ============================================================
// CONFIGURATION
// ============================================================

const AuthContext = createContext(null);

const VALID_ROLES = new Set(["CUSTOMER", "STAFF", "ADMIN"]);

const ACCOUNT_DISABLED_CODES = new Set([
  "ACCOUNT_DISABLED",
  "ACCOUNT_INACTIVE",
]);

const SESSION_FAILURE_CODES = new Set([
  "UNAUTHORIZED",
  "INVALID_TOKEN",
  "INVALID_REFRESH_TOKEN",
  "REFRESH_TOKEN_EXPIRED",
  ...ACCOUNT_DISABLED_CODES,
  "CLIENT_NO_REFRESH_TOKEN",
  "CLIENT_INVALID_REFRESH_RESPONSE",
  "CLIENT_REFRESH_STORAGE_UNAVAILABLE",
]);

// ============================================================
// AUTHENTICATION HELPERS
// ============================================================

function createAuthError(code, message) {
  const error = new Error(message);
  error.code = code;

  return error;
}

function validateAuthResponse(
  data,
  errorCode = "CLIENT_INVALID_REFRESH_RESPONSE",
) {
  const validAccessToken =
    typeof data?.accessToken === "string" && Boolean(data.accessToken.trim());

  const validRefreshToken =
    typeof data?.refreshToken === "string" && Boolean(data.refreshToken.trim());

  const validUser =
    data?.user &&
    typeof data.user === "object" &&
    data.user.id != null &&
    VALID_ROLES.has(data.user.role);

  if (!validAccessToken || !validRefreshToken || !validUser) {
    throw createAuthError(
      errorCode,
      "The server returned an invalid authentication response.",
    );
  }
}

function readRefreshToken() {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    throw createAuthError(
      "CLIENT_REFRESH_STORAGE_UNAVAILABLE",
      "Your browser does not allow access to local storage.",
    );
  }
}

function writeRefreshToken(token) {
  try {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } catch {
    throw createAuthError(
      "CLIENT_REFRESH_STORAGE_UNAVAILABLE",
      "Unable to save your authentication session.",
    );
  }
}

function removeRefreshToken() {
  try {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // In-memory authentication must still be cleared.
  }
}

function isSessionFailure(error) {
  const info = getErrorInfo(error);

  return (
    info.status === 401 ||
    info.status === 403 ||
    SESSION_FAILURE_CODES.has(info.errorCode)
  );
}

function getSessionFailureMessage(errorCode) {
  if (ACCOUNT_DISABLED_CODES.has(errorCode)) {
    return "Your account has been disabled.";
  }

  switch (errorCode) {
    case "CLIENT_REFRESH_STORAGE_UNAVAILABLE":
      return "Your browser could not restore your session.";

    case "CLIENT_INVALID_REFRESH_RESPONSE":
      return "Unable to verify your session. Please sign in again.";

    default:
      return "Your session has expired. Please sign in again.";
  }
}

// ============================================================
// AUTHENTICATION PROVIDER
// ============================================================

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const [user, setUserState] = useState(null);
  const [accessToken, setAccessTokenState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(null);

  // Synchronous access for Axios interceptors.
  const accessTokenRef = useRef(null);

  // Prevent outdated operations from restoring old sessions.
  const sessionVersionRef = useRef(0);
  const loginAttemptRef = useRef(0);

  // Keep navigation, location and notifications current
  // without restarting authentication initialization.
  const uiRef = useRef({
    navigate,
    location,
    showToast,
  });

  useEffect(() => {
    uiRef.current = {
      navigate,
      location,
      showToast,
    };
  }, [navigate, location, showToast]);

  // ==========================================================
  // APPLY AUTHENTICATED SESSION
  // ==========================================================

  const applyAuth = useCallback((data) => {
    validateAuthResponse(data);

    accessTokenRef.current = data.accessToken;

    setAccessTokenState(data.accessToken);
    setUserState(data.user);
    setSessionError(null);
  }, []);

  // ==========================================================
  // CLEAR AUTHENTICATED SESSION
  // ==========================================================

  const clearAuth = useCallback(() => {
    sessionVersionRef.current += 1;
    loginAttemptRef.current += 1;

    // Invalidate pending refresh requests in the API client.
    invalidateRefreshSession();

    accessTokenRef.current = null;

    setAccessTokenState(null);
    setUserState(null);
    setSessionError(null);
    setLoading(false);

    removeRefreshToken();
  }, []);

  // ==========================================================
  // PERMANENT AUTHENTICATION FAILURE
  // ==========================================================

  const endSession = useCallback(
    (message, redirectToLogin = true) => {
      const {
        navigate: currentNavigate,
        location: currentLocation,
        showToast: currentShowToast,
      } = uiRef.current;

      // Preserve the requested destination before clearing auth.
      const from = {
        pathname: currentLocation.pathname,
        search: currentLocation.search,
        hash: currentLocation.hash,
      };

      clearAuth();

      if (message) {
        currentShowToast(message, "error");
      }

      if (redirectToLogin) {
        currentNavigate("/login", {
          replace: true,
          state: { from },
        });
      }
    },
    [clearAuth],
  );

  // ==========================================================
  // AXIOS AUTHENTICATION BRIDGE
  // ==========================================================

  useEffect(() => {
    registerAuthHandlers({
      getAccessToken: () => accessTokenRef.current,

      setTokens: (data) => {
        // The API client has already persisted the rotated
        // refresh token. Only update React authentication state.
        applyAuth(data);
      },

      onAuthFailure: (message) => {
        endSession(message);
      },
    });

    return () => {
      registerAuthHandlers({
        getAccessToken: () => null,
        setTokens: () => {},
        onAuthFailure: () => {},
      });
    };
  }, [applyAuth, endSession]);

  // ==========================================================
  // SESSION RESTORATION
  // ==========================================================

  const restoreSession = useCallback(
    async (isActive = () => true) => {
      const currentVersion = sessionVersionRef.current;

      function isCurrentSession() {
        return isActive() && currentVersion === sessionVersionRef.current;
      }

      if (!isCurrentSession()) {
        return null;
      }

      setLoading(true);
      setSessionError(null);

      try {
        const storedRefreshToken = readRefreshToken();

        if (!storedRefreshToken) {
          return null;
        }

        // Share refresh requests with Axios interceptors,
        // including during React StrictMode initialization.
        const data = await refreshTokens();

        if (!isCurrentSession()) {
          return null;
        }

        // Authentication state has already been updated
        // through the registered bridge.
        return data.user;
      } catch (error) {
        if (!isCurrentSession()) {
          return null;
        }

        const info = getErrorInfo(error);

        if (info.errorCode === "CLIENT_SESSION_CHANGED") {
          return null;
        }

        if (isSessionFailure(error)) {
          const shouldNotify =
            ACCOUNT_DISABLED_CODES.has(info.errorCode) ||
            [
              "CLIENT_REFRESH_STORAGE_UNAVAILABLE",
              "CLIENT_INVALID_REFRESH_RESPONSE",
            ].includes(info.errorCode);

          // Public pages should remain accessible even when
          // a previously stored session is no longer valid.
          endSession(
            shouldNotify ? getSessionFailureMessage(info.errorCode) : null,
            false,
          );

          return null;
        }

        // Temporary connectivity and server errors:
        // preserve refresh credentials for another attempt.
        setSessionError(info);

        uiRef.current.showToast(
          "Unable to restore your session. Please try again.",
          "error",
        );

        return null;
      } finally {
        if (isCurrentSession()) {
          setLoading(false);
        }
      }
    },
    [endSession],
  );

  // Initial authentication bootstrap.
  useEffect(() => {
    let cancelled = false;

    void restoreSession(() => !cancelled);

    return () => {
      cancelled = true;
    };
  }, [restoreSession]);

  // ==========================================================
  // LOGIN
  // ==========================================================

  const login = useCallback(
    async (email, password) => {
      const attempt = ++loginAttemptRef.current;
      const currentVersion = sessionVersionRef.current;

      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const data = unwrapApiData(response);

      validateAuthResponse(data, "CLIENT_INVALID_LOGIN_RESPONSE");

      // Ignore outdated login responses.
      if (
        attempt !== loginAttemptRef.current ||
        currentVersion !== sessionVersionRef.current
      ) {
        throw createAuthError(
          "CLIENT_SESSION_CHANGED",
          "This authentication request is no longer active.",
        );
      }

      // Persist credentials before applying authentication.
      writeRefreshToken(data.refreshToken);

      invalidateRefreshSession();
      sessionVersionRef.current += 1;

      applyAuth(data);
      setLoading(false);

      // LoginPage handles role-aware destination selection.
      return data.user;
    },
    [applyAuth],
  );

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const logout = useCallback(async () => {
    let refreshToken = null;

    try {
      refreshToken = readRefreshToken();
    } catch {
      // Local logout must still work.
    }

    // Clear authentication immediately.
    clearAuth();

    // Explicit logout does not preserve the previous route.
    uiRef.current.navigate("/login", {
      replace: true,
    });

    // Best-effort backend session revocation.
    if (refreshToken) {
      void api
        .post("/auth/logout", {
          refreshToken,
        })
        .catch(() => {
          // Local authentication has already been cleared.
        });
    }
  }, [clearAuth]);

  // ==========================================================
  // MANUAL TOKEN REFRESH
  // ==========================================================

  const refresh = useCallback(async () => {
    const currentVersion = sessionVersionRef.current;

    try {
      const data = await refreshTokens();

      if (currentVersion !== sessionVersionRef.current) {
        throw createAuthError(
          "CLIENT_SESSION_CHANGED",
          "The authentication session has changed.",
        );
      }

      setSessionError(null);

      return data.user;
    } catch (error) {
      const info = getErrorInfo(error);

      if (
        currentVersion !== sessionVersionRef.current ||
        info.errorCode === "CLIENT_SESSION_CHANGED"
      ) {
        throw error;
      }

      if (isSessionFailure(error)) {
        endSession(getSessionFailureMessage(info.errorCode));
      } else {
        // Preserve authentication on temporary failures.
        setSessionError(info);
      }

      throw error;
    }
  }, [endSession]);

  // ==========================================================
  // RETRY SESSION RESTORATION
  // ==========================================================

  const retrySession = useCallback(() => {
    return restoreSession();
  }, [restoreSession]);

  // ==========================================================
  // UPDATE AUTHENTICATED PROFILE
  // ==========================================================

  const setUser = useCallback((updatedUser) => {
    setUserState((currentUser) => {
      // A delayed profile response must not restore
      // authentication after logout.
      if (!currentUser) {
        return currentUser;
      }

      const nextUser =
        typeof updatedUser === "function"
          ? updatedUser(currentUser)
          : updatedUser;

      if (!nextUser || typeof nextUser !== "object") {
        return currentUser;
      }

      // Prevent another user's profile from replacing
      // the current user's information.
      if (
        nextUser.id != null &&
        String(nextUser.id) !== String(currentUser.id)
      ) {
        return currentUser;
      }

      // Preserve identity and role for partial profile updates.
      return {
        ...currentUser,
        ...nextUser,
        id: currentUser.id,
        role: currentUser.role,
      };
    });
  }, []);

  // ==========================================================
  // DERIVED AUTHENTICATION STATE
  // ==========================================================

  const isAuthenticated = Boolean(user && accessToken);

  const role = user?.role ?? null;

  const isCustomer = role === "CUSTOMER";
  const isStaff = role === "STAFF";
  const isAdmin = role === "ADMIN";

  // ==========================================================
  // CONTEXT VALUE
  // ==========================================================

  const value = useMemo(
    () => ({
      user,
      accessToken,
      loading,

      isLoading: loading,
      isAuthenticated,
      sessionError,

      role,
      isCustomer,
      isStaff,
      isAdmin,

      login,
      logout,
      refresh,
      setUser,

      refreshSession: refresh,
      retrySession,
    }),
    [
      user,
      accessToken,
      loading,
      isAuthenticated,
      sessionError,
      role,
      isCustomer,
      isStaff,
      isAdmin,
      login,
      logout,
      refresh,
      setUser,
      retrySession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ============================================================
// AUTHENTICATION HOOK
// ============================================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }

  return context;
}
