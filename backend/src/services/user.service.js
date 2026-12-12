"use strict";

// External imports
const bcrypt = require("bcrypt");

// Local imports
const ApiError = require("../utils/ApiError");

// Models
const { Users, RefreshToken } = require("../models");

/**
 * User service — assumes all input has been validated and normalized
 * by src/validators/user.validator.js before reaching these functions.
 */

/**
 * Fetches the current user's profile.
 * @param {number} userId - The user's ID.
 */
const getCurrentUser = async (userId) => {
  // Find the user in the database
  const user = await Users.findByPk(userId);

  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  }

  // Return safe user details
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
};

/**
 * Updates the user's profile.
 * @param {number} userId - The user's ID.
 * @param {Object} payload - Validated profile data.
 */
const updateUser = async (userId, payload) => {
  // Find the user in the database
  const user = await Users.findByPk(userId);

  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  }

  // Update only the fields provided in the request
  if (payload.name !== undefined) user.name = payload.name;
  if (payload.phone !== undefined) user.phone = payload.phone;

  await user.save();

  // Return updated user details
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
};

/**
 * Changes the user's password.
 * @param {number} userId - The user's ID.
 * @param {Object} payload - Validated password data.
 */
const changePassword = async (userId, { currentPassword, newPassword }) => {
  // Find the user in the database
  const user = await Users.findByPk(userId);

  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  }

  // Verify the current password
  const isPasswordValid = await bcrypt.compare(currentPassword, user.password);

  if (!isPasswordValid) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Current password is incorrect",
    );
  }

  // Hash the new password before saving it
  const newPasswordHash = await bcrypt.hash(newPassword, 10);

  user.password = newPasswordHash;

  await user.save();

  // Revoke all active refresh tokens to log out other sessions
  await RefreshToken.update(
    {
      revokedAt: new Date(),
    },
    {
      where: {
        userId,
        revokedAt: null,
      },
    },
  );

  return {
    message: "Password changed. All other sessions have been logged out.",
  };
};

module.exports = {
  getCurrentUser,
  updateUser,
  changePassword,
};
