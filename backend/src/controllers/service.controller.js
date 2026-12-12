"use strict";

// Import service layer functions
const {
  getServiceById,
  listCategories,
  listServices,
  createService,
  updateService,
  deactivateService,
  setServiceStatus,
} = require("../services/service.service");



/**
 * GET /services
 * Fetch services with filtering, sorting and pagination.
 */
const listServicesController = async (req, res, next) => {
  try {
    // Pass validated query parameters to service layer
    const result = await listServices(req.validatedQuery);

    return res.status(200).json({
      success: true,
      message: "Services fetched successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /services/:id
 * Fetch a single active service by ID.
 */
const getServiceByIdController = async (req, res, next) => {
  try {
    // controller
    const id = req.validatedParams.id; // already a number, already validated

    // Fetch service from service layer
    const result = await getServiceById(id);

    return res.status(200).json({
      success: true,
      message: "Service fetched successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /services/categories
 * Fetch all unique active service categories.
 */
const listCategoriesController = async (req, res, next) => {
  try {
    const result = await listCategories();

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /services
 * Create a new service.
 */
const createServiceController = async (req, res, next) => {
  try {
    // Pass validated request body to service layer
    const result = await createService(req.body);

    return res.status(201).json({
      success: true,
      message: "Service created successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /services/:id
 * Update an existing service.
 */
const updateServiceController = async (req, res, next) => {
  try {
    const id = req.validatedParams.id; // already a number, already validated

    // Pass ID and validated payload to service layer
    const result = await updateService(id, req.body);

    return res.status(200).json({
      success: true,
      message: "Service updated successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /services/:id/deactivate
 * Deactivate an existing service.
 */
const deactivateServiceController = async (req, res, next) => {
  try {
    // controller
    const id = req.validatedParams.id; // already a number, already validated

    // Deactivate service through service layer
    const result = await deactivateService(id);

    return res.status(200).json({
      success: true,
      message: "Service deactivated successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /services/:id/status
 * Change the active/inactive status of a service.
 */
const setServiceStatusController = async (req, res, next) => {
  try {
    // controller
    const id = req.validatedParams.id; // already a number, already validated

    // Pass service ID and validated status to service layer
    const result = await setServiceStatus(id, req.body.isActive);

    return res.status(200).json({
      success: true,
      message: "Service status changed successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// Export all service controllers
module.exports = {
  listServicesController,
  getServiceByIdController,
  listCategoriesController,
  createServiceController,
  updateServiceController,
  deactivateServiceController,
  setServiceStatusController,
};
