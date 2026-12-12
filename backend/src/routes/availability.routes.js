"use strict";

const express = require("express");

const availabilityController = require("../controllers/availability.controller");

const {
  availabilityQuerySchema,
} = require("../validators/availability.validator");

const { validateQuery } = require("../middlewares/validate.middleware");

const router = express.Router();

// Search available appointment slots
router.get(
  "/",
  validateQuery(availabilityQuerySchema),
  availabilityController.getAvailabilityController,
);

module.exports = router;
