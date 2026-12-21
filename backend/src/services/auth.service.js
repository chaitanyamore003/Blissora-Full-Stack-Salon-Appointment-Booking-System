"use strict";

// External imports
const bcrypt = require("bcrypt");
const crypto = require("crypto");

// Local imports
const ApiError = require("../utils/ApiError");

const {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} = require("../utils/token");

const {
  buildPasswordResetEmail,
  buildPasswordResetSuccessEmail,
} = require("../utils/emailTemplates");

const { sendEmail } = require("../services/email.service");

// Models
const { Users, RefreshToken } = require("../models");

/**
 * Auth service — assumes all input has been validated and normalized
 * by src/validators/auth.validator.js before reaching these functions.
 */

// Password reset token lifetime (minutes).
const RESET_TOKEN_EXPIRY_MINUTES = Number(
  process.env.RESET_TOKEN_EXPIRY_MINUTES || 30,
);

const DEFAULT_FRONTEND_URL = "http://localhost:5173";

/**
 * Returns a clean origin (scheme + host) for building frontend links.
 *
 * Defensive against malformed env values such as accidentally
 * concatenated URLs:
 *   "https://blissora-salon-appointment.vercel.app.http://localhost:5173"
 * or comma/space-separated lists.
 */
const getFrontendBaseUrl = () => {
  const raw = (
    process.env.FRONTEND_URL ||
    process.env.APP_URL ||
    DEFAULT_FRONTEND_URL
  )
    .trim()
    .replace(/^["']|["']$/g, ""); // strip accidental surrounding quotes

  // Split on whitespace, commas, or a dot immediately before a second
  // http(s):// — handles the exact paste accident we saw in the email.
  const candidates = raw
    .split(/[\s,]+|\.(?=https?:\/\/)/)
    .map((value) => value.trim().replace(/\.+$/, "").replace(/\/+$/, ""))
    .filter(Boolean);

  for (const candidate of candidates) {
    try {
      const parsed = new URL(candidate);

      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Try the next candidate.
    }
  }

  return DEFAULT_FRONTEND_URL;
};

/**
 * Hashes a raw password reset token for safe storage.
 * @param {string} rawToken
 */
const hashResetToken = (rawToken) =>
  crypto.createHash("sha256").update(rawToken).digest("hex");

/**
 * Builds the password reset URL that will be emailed to the user.
 * @param {string} rawToken
 */
const buildResetUrl = (rawToken) =>
  `${getFrontendBaseUrl()}/reset-password?token=${encodeURIComponent(
    rawToken,
  )}`;

/**
 * Builds the login URL used in the post-reset confirmation email.
 */
const buildLoginUrl = () => `${getFrontendBaseUrl()}/login`;

/**
 * Registers a new user.
 * @param {Object} payload - Validated registration data.
 */
const registerUser = async (payload) => {
  const { name, email, phone, password } = payload;

  const existingUser = await Users.findOne({ where: { email } });

  if (existingUser) {
    throw new ApiError(
      409,
      "USER_EXISTS",
      "A user with this email already exists.",
    );
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  let user;

  try {
    user = await Users.create({
      name,
      email,
      phone,
      password: hashedPassword,
    });
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      throw new ApiError(
        409,
        "USER_EXISTS",
        "A user with this email already exists.",
      );
    }

    throw err;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
  };
};

/**
 * Logs in a user and generates authentication tokens.
 * @param {Object} payload - Validated login data.
 */
const loginUser = async ({ email, password }) => {
  const user = await Users.findOne({ where: { email } });

  if (!user) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password.",
    );
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      "ACCOUNT_DISABLED",
      "Your account has been disabled",
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password.",
    );
  }

  const accessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
  });

  const rawRefreshToken = generateRefreshToken();

  const refreshTokenHash = hashRefreshToken(rawRefreshToken);

  const refreshExpiresAt = new Date(
    Date.now() +
      Number(process.env.JWT_REFRESH_EXPIRY_DAYS || 7) * 24 * 60 * 60 * 1000,
  );

  await RefreshToken.create({
    userId: user.id,
    tokenHash: refreshTokenHash,
    expiresAt: refreshExpiresAt,
  });

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

/**
 * Validates and rotates a refresh token.
 * @param {string} rawRefreshToken - The refresh token provided by the client.
 */
const refreshTokenRotate = async (rawRefreshToken) => {
  const refreshTokenHash = hashRefreshToken(rawRefreshToken);

  const existingToken = await RefreshToken.findOne({
    where: {
      tokenHash: refreshTokenHash,
      revokedAt: null,
    },
  });

  if (!existingToken) {
    throw new ApiError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Refresh token is invalid or has been revoked",
    );
  }

  if (existingToken.expiresAt < new Date()) {
    throw new ApiError(
      401,
      "REFRESH_TOKEN_EXPIRED",
      "Refresh token has expired. Please log in again",
    );
  }

  const user = await Users.findByPk(existingToken.userId);

  if (!user) {
    throw new ApiError(
      404,
      "USER_NOT_FOUND",
      "User associated with the refresh token not found",
    );
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      "ACCOUNT_DISABLED",
      "Your account has been disabled",
    );
  }

  existingToken.revokedAt = new Date();
  await existingToken.save();

  const newRawRefreshToken = generateRefreshToken();

  const newRefreshTokenHash = hashRefreshToken(newRawRefreshToken);

  const newRefreshExpiresAt = new Date(
    Date.now() +
      Number(process.env.JWT_REFRESH_EXPIRY_DAYS || 7) * 24 * 60 * 60 * 1000,
  );

  await RefreshToken.create({
    userId: user.id,
    tokenHash: newRefreshTokenHash,
    expiresAt: newRefreshExpiresAt,
  });

  const newAccessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    accessToken: newAccessToken,
    refreshToken: newRawRefreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

/**
 * Logs out a user by revoking their refresh token.
 * @param {string} rawRefreshToken - The refresh token provided by the client.
 */
const logoutUser = async (rawRefreshToken) => {
  if (!rawRefreshToken) {
    return {
      logout: true,
      message: "No refresh token provided. User is already logged out.",
    };
  }

  const refreshTokenHash = hashRefreshToken(rawRefreshToken);

  const existingToken = await RefreshToken.findOne({
    where: {
      tokenHash: refreshTokenHash,
      revokedAt: null,
    },
  });

  if (!existingToken) {
    return {
      logout: true,
      message:
        "Refresh token is invalid or already revoked. User is logged out.",
    };
  }

  existingToken.revokedAt = new Date();
  await existingToken.save();

  return { logout: true };
};

/**
 * Sends a password reset email if the account exists.
 *
 * Deliberately does NOT throw when the email is unregistered or the
 * account is disabled — the controller always returns a generic 200
 * so an attacker cannot enumerate accounts.
 *
 * @param {Object} payload - Validated forgot-password data.
 */
const forgotPassword = async ({ email }) => {
  const user = await Users.findOne({ where: { email } });

  // Unknown email — silently succeed.
  if (!user) {
    return { sent: true };
  }

  // Disabled accounts must not be able to reset and reactivate.
  if (!user.isActive) {
    return { sent: true };
  }

  // High-entropy, URL-safe raw token.
  const rawResetToken = crypto.randomBytes(32).toString("hex");

  // Persist only the hash — raw token exists in memory just long
  // enough to be emailed.
  user.resetTokenHash = hashResetToken(rawResetToken);

  user.resetTokenExpiresAt = new Date(
    Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000,
  );

  await user.save();

  const resetUrl = buildResetUrl(rawResetToken);

  // Send the email. If delivery fails we log it but still return
  // success — the response must not differ based on whether the
  // mailbox accepted it.
  try {
    const { subject, html } = buildPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
      expiresInMinutes: RESET_TOKEN_EXPIRY_MINUTES,
    });

    await sendEmail({
      to: user.email,
      subject,
      html,
    });
  } catch (err) {
    console.error(
      `[auth] Failed to send password reset email to ${user.email}:`,
      err,
    );
  }

  return { sent: true };
};

/**
 * Resets a user's password using a valid reset token.
 *
 * On success:
 *  - password is re-hashed,
 *  - reset token is cleared (single-use),
 *  - all existing refresh tokens are revoked (forces re-login everywhere),
 *  - a confirmation email is sent (best-effort).
 *
 * @param {Object} payload - Validated reset-password data.
 */
const resetPassword = async ({ token, password }) => {
  const tokenHash = hashResetToken(token);

  // Look up without filtering on expiry so we can return a distinct
  // TOKEN_EXPIRED code, which the frontend maps to the same
  // "invalid link" screen.
  const user = await Users.findOne({
    where: { resetTokenHash: tokenHash },
  });

  if (!user) {
    throw new ApiError(
      400,
      "INVALID_TOKEN",
      "This password reset link is invalid. Please request a new one.",
    );
  }

  if (!user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    throw new ApiError(
      400,
      "TOKEN_EXPIRED",
      "This password reset link has expired. Please request a new one.",
    );
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      "ACCOUNT_DISABLED",
      "Your account has been disabled",
    );
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const changedAt = new Date();

  // Update password and clear the reset token atomically.
  user.password = hashedPassword;
  user.resetTokenHash = null;
  user.resetTokenExpiresAt = null;

  await user.save();

  // Revoke every active refresh token — a password change is a
  // strong signal the old session may be compromised.
  await RefreshToken.update(
    { revokedAt: new Date() },
    {
      where: {
        userId: user.id,
        revokedAt: null,
      },
    },
  );

  // Confirmation email — best-effort. The password is already changed
  // at this point, so an SMTP failure must not make the reset itself
  // appear to have failed.
  try {
    const { subject, html } = buildPasswordResetSuccessEmail({
      name: user.name,
      changedAt,
      loginUrl: buildLoginUrl(),
    });

    await sendEmail({
      to: user.email,
      subject,
      html,
    });
  } catch (err) {
    console.error(
      `[auth] Failed to send password reset confirmation to ${user.email}:`,
      err,
    );
  }

  return {
    id: user.id,
    email: user.email,
  };
};

module.exports = {
  registerUser,
  loginUser,
  refreshTokenRotate,
  logoutUser,
  forgotPassword,
  resetPassword,
};
