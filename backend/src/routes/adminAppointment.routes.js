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
  listAdminAppointmentsQuerySchema,
  cancelAppointmentSchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
} = require("../validators/appointment.validator");

const controller = require("../controllers/appointment.controller");

const router = express.Router();

router.use(requireAuth);
router.use(requireRole("ADMIN"));

// List all appointments
router.get(
  "/",
  validateQuery(listAdminAppointmentsQuerySchema),
  controller.listAdminAppointmentsController,
);

// Get any appointment
router.get(
  "/:id",
  validateParams(appointmentIdSchema),
  controller.getAdminAppointmentController,
);

// Cancel appointment
router.patch(
  "/:id/cancel",
  validateParams(appointmentIdSchema),
  validateBody(cancelAppointmentSchema),
  controller.cancelAdminAppointmentController,
);

// Reschedule appointment
router.patch(
  "/:id/reschedule",
  validateParams(appointmentIdSchema),
  validateBody(rescheduleAppointmentSchema),
  controller.rescheduleAdminAppointmentController,
);

// Finalize appointment status
router.patch(
  "/:id/status",
  validateParams(appointmentIdSchema),
  validateBody(updateAppointmentStatusSchema),
  controller.updateAdminAppointmentStatusController,
);

module.exports = router;
