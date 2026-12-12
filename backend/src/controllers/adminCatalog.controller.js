"use strict";

const adminCatalogService = require("../services/adminCatalog.service");

// Get all services for admin management
const listAdminServicesController = async (req, res, next) => {
  try {
    const result = await adminCatalogService.listAdminServices(
      req.validatedQuery,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Get all staff members for admin management
const listAdminStaffController = async (req, res, next) => {
  try {
    const result = await adminCatalogService.listAdminStaff(req.validatedQuery);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listAdminServicesController,
  listAdminStaffController,
};
