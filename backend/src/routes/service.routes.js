"use strict";

const express = require("express");

// Import service controllers
const serviceController = require("../controllers/service.controller");

// Import validation middleware and schema
const {
  validateQuery,
  validateParams,
} = require("../middlewares/validate.middleware");
const {
  listServicesQuerySchema,
  serviceIdSchema,
} = require("../validators/service.validator");

const router = express.Router();

// PUBLIC ROUTES — No authentication required

// GET /services
// Fetch services with filtering, sorting and pagination
router.get(
  "/",
  validateQuery(listServicesQuerySchema),
  serviceController.listServicesController,
);

// GET /services/categories
// Fetch all unique active service categories
// IMPORTANT: Keep this before /:id
router.get("/categories", serviceController.listCategoriesController);

// GET /services/:id
// Fetch a particular service by ID
router.get(
  "/:id",
  validateParams(serviceIdSchema),
  serviceController.getServiceByIdController,
);

module.exports = router;
