"use strict";

const adminUserService = require("../services/adminUser.service");

// Handle service responses and errors
const handle = (action) => async (req, res, next) => {
  try {
    const result = await action(req);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// List registered users
const listAdminUsersController = handle((req) =>
  adminUserService.listAdminUsers(req.user.id, req.validatedQuery),
);

// Get user details
const getAdminUserController = handle((req) =>
  adminUserService.getAdminUser(req.user.id, req.validatedParams.id),
);

// Update user account status
const updateAdminUserStatusController = handle((req) =>
  adminUserService.updateAdminUserStatus(
    req.user.id,
    req.validatedParams.id,
    req.body,
  ),
);

module.exports = {
  listAdminUsersController,
  getAdminUserController,
  updateAdminUserStatusController,
};
