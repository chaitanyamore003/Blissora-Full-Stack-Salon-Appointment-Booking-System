"use strict";

// External imports
const bcrypt = require("bcrypt");

// Local imports
const ApiError = require("../utils/ApiError");

const {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} = require("../utils/token");

// Models
const { Users, RefreshToken } = require("../models");

/**
 * Auth service — assumes all input has been validated and normalized
 * by src/validators/auth.validator.js before reaching these functions.
 */

/**
 * Registers a new user.
 * @param {Object} payload - Validated registration data.
 */
const registerUser = async (payload) => {
  const { name, email, phone, password } = payload;

  // Check if the user already exists
  const existingUser = await Users.findOne({
    where: { email },
  });

  if (existingUser) {
    throw new ApiError(
      409,
      "USER_EXISTS",
      "A user with this email already exists.",
    );
  }

  // Hash the password before storing it
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create the user
  let user;

  try {
    user = await Users.create({
      name,
      email,
      phone,
      password: hashedPassword,
    });
  } catch (err) {
    // Handle duplicate email errors caused by concurrent requests
    if (err.name === "SequelizeUniqueConstraintError") {
      throw new ApiError(
        409,
        "USER_EXISTS",
        "A user with this email already exists.",
      );
    }

    throw err;
  }

  // Return only safe user details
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
  // Find the user in the database
  const user = await Users.findOne({
    where: { email },
  });

  if (!user) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password.",
    );
  }

  // Prevent disabled users from logging in
  if (!user.isActive) {
    throw new ApiError(
      403,
      "ACCOUNT_DISABLED",
      "Your account has been disabled",
    );
  }

  // Verify the submitted password against the stored hash
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password.",
    );
  }

  // Generate an access token
  const accessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
  });

  // Generate a random refresh token
  const rawRefreshToken = generateRefreshToken();

  // Store only the SHA-256 hash of the refresh token
  const refreshTokenHash = hashRefreshToken(rawRefreshToken);

  // Calculate refresh token expiry date
  const refreshExpiresAt = new Date(
    Date.now() +
      Number(process.env.JWT_REFRESH_EXPIRY_DAYS || 7) * 24 * 60 * 60 * 1000,
  );

  // Save the hashed refresh token in the database
  await RefreshToken.create({
    userId: user.id,
    tokenHash: refreshTokenHash,
    expiresAt: refreshExpiresAt,
  });

  // Return the raw refresh token only to the client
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
  // Hash the received token to find its database record
  const refreshTokenHash = hashRefreshToken(rawRefreshToken);

  // Find a token that has not been revoked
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

  // Check whether the refresh token has expired
  if (existingToken.expiresAt < new Date()) {
    throw new ApiError(
      401,
      "REFRESH_TOKEN_EXPIRED",
      "Refresh token has expired. Please log in again",
    );
  }

  // Find the user associated with the refresh token
  const user = await Users.findByPk(existingToken.userId);

  if (!user) {
    throw new ApiError(
      404,
      "USER_NOT_FOUND",
      "User associated with the refresh token not found",
    );
  }

  // Prevent disabled users from refreshing their session
  if (!user.isActive) {
    throw new ApiError(
      403,
      "ACCOUNT_DISABLED",
      "Your account has been disabled",
    );
  }

  // Revoke the old refresh token
  existingToken.revokedAt = new Date();
  await existingToken.save();

  // Generate a replacement refresh token
  const newRawRefreshToken = generateRefreshToken();

  // Store only the hash of the new refresh token
  const newRefreshTokenHash = hashRefreshToken(newRawRefreshToken);

  // Calculate the new refresh token expiry date
  const newRefreshExpiresAt = new Date(
    Date.now() +
      Number(process.env.JWT_REFRESH_EXPIRY_DAYS || 7) * 24 * 60 * 60 * 1000,
  );

  // Save the new refresh token in the database
  await RefreshToken.create({
    userId: user.id,
    tokenHash: newRefreshTokenHash,
    expiresAt: newRefreshExpiresAt,
  });

  // Generate a new access token
  const newAccessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
  });

  // Return the new tokens and user details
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
  // If no refresh token is provided, the user is already logged out
  if (!rawRefreshToken) {
    return {
      logout: true,
      message: "No refresh token provided. User is already logged out.",
    };
  }

  // Hash the received token to find its database record
  const refreshTokenHash = hashRefreshToken(rawRefreshToken);

  // Find an active refresh token
  const existingToken = await RefreshToken.findOne({
    where: {
      tokenHash: refreshTokenHash,
      revokedAt: null,
    },
  });

  // Treat invalid or already revoked tokens as logged out
  if (!existingToken) {
    return {
      logout: true,
      message:
        "Refresh token is invalid or already revoked. User is logged out.",
    };
  }

  // Revoke the refresh token
  existingToken.revokedAt = new Date();
  await existingToken.save();

  return {
    logout: true,
  };
};

module.exports = {
  registerUser,
  loginUser,
  refreshTokenRotate,
  logoutUser,
};
