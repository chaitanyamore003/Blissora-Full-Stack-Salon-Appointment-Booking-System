"use strict";

const express = require("express");

const requireAuth = require("../middlewares/auth.middleware");

const requireRole = require("../middlewares/role.middleware");

const { validateQuery } = require("../middlewares/validate.middleware");

const {
  adminCatalogQuerySchema,
} = require("../validators/adminCatalog.validator");

const {
  listAdminServicesController,
  listAdminStaffController,
} = require("../controllers/adminCatalog.controller");

const router = express.Router();

router.get(
  "/services",
  requireAuth,
  requireRole("ADMIN"),
  validateQuery(adminCatalogQuerySchema),
  listAdminServicesController,
);

router.get(
  "/staff",
  requireAuth,
  requireRole("ADMIN"),
  validateQuery(adminCatalogQuerySchema),
  listAdminStaffController,
);

module.exports = router;
