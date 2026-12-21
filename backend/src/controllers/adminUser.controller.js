"use strict";

const adminUserService = require("../services/adminUser.service");

// List registered users.
const listAdminUsersController = async (req, res, next) => {
  try {
    const result = await adminUserService.listAdminUsers(
      req.user.id,
      req.validatedQuery,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Get user details.
const getAdminUserController = async (req, res, next) => {
  try {
    const result = await adminUserService.getAdminUser(
      req.user.id,
      req.validatedParams.id,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Update user account status.
const updateAdminUserStatusController = async (req, res, next) => {
  try {
    const result = await adminUserService.updateAdminUserStatus(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listAdminUsersController,
  getAdminUserController,
  updateAdminUserStatusController,
};
