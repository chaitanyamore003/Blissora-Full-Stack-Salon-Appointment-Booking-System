"use strict";

const express = require("express");

const requireAuth = require("../middlewares/auth.middleware");
const requireRole = require("../middlewares/role.middleware");

const {
  validateBody,
  validateQuery,
  validateParams,
} = require("../middlewares/validate.middleware");

const {
  appointmentIdSchema,
  listAppointmentsQuerySchema,
  updateAppointmentStatusSchema,
} = require("../validators/appointment.validator");

const controller = require("../controllers/appointment.controller");

const router = express.Router();

// Staff-only access
router.use(requireAuth);
router.use(requireRole("STAFF"));

// List assigned appointments
router.get(
  "/",
  validateQuery(listAppointmentsQuerySchema),
  controller.listStaffAppointmentsController,
);

// Get assigned appointment details
router.get(
  "/:id",
  validateParams(appointmentIdSchema),
  controller.getStaffAppointmentController,
);

// Mark appointment as completed or no-show
router.patch(
  "/:id/status",
  validateParams(appointmentIdSchema),
  validateBody(updateAppointmentStatusSchema),
  controller.updateStaffAppointmentStatusController,
);

module.exports = router;
