"use strict";

const { getAdminDashboard } = require("../services/adminDashboard.service");

// Return dashboard statistics
const getAdminDashboardController = async (req, res, next) => {
  try {
    const result = await getAdminDashboard();

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAdminDashboardController,
};
