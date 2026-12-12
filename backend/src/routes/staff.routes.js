"use strict";

const express = require("express");

const {
  staffIdSchema,
  listStaffQuerySchema,
} = require("../validators/staff.validator");

const {
  validateQuery,
  validateParams,
} = require("../middlewares/validate.middleware");

const staffController = require("../controllers/staff.controller");

const router = express.Router();

router.get(
  "/",
  validateQuery(listStaffQuerySchema),
  staffController.listStaffController,
);

router.get(
  "/:id",
  validateParams(staffIdSchema),
  staffController.getStaffByIdController,
);

router.get(
  "/:id/services",
  validateParams(staffIdSchema),
  staffController.getStaffServicesController,
);

module.exports = router;
