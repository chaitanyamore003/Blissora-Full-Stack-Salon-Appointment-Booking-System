"use strict";

const express = require("express");

const requireAuth = require("../middlewares/auth.middleware");

const requireRole = require("../middlewares/role.middleware");
const { verifyPaymentSchema } = require("../validators/payment.validator");

const {
  validateBody,
  validateQuery,
  validateParams,
} = require("../middlewares/validate.middleware");

const {
  appointmentIdSchema,
  createAppointmentSchema,
  cancelAppointmentSchema,
  rescheduleAppointmentSchema,
  listAppointmentsQuerySchema,
} = require("../validators/appointment.validator");

const controller = require("../controllers/appointment.controller");
const {
  getAppointmentReviewController,
} = require("../controllers/review.controller");

const router = express.Router();

router.use(requireAuth);
router.use(requireRole("CUSTOMER"));

// Create appointment
router.post(
  "/",
  validateBody(createAppointmentSchema),
  controller.createAppointmentController,
);

// List customer appointments
router.get(
  "/",
  validateQuery(listAppointmentsQuerySchema),
  controller.listCustomerAppointmentsController,
);

// Get appointment details
router.get(
  "/:id",
  validateParams(appointmentIdSchema),
  controller.getCustomerAppointmentController,
);

// Cancel appointment
router.patch(
  "/:id/cancel",
  validateParams(appointmentIdSchema),
  validateBody(cancelAppointmentSchema),
  controller.cancelAppointmentController,
);

// Reschedule appointment
router.patch(
  "/:id/reschedule",
  validateParams(appointmentIdSchema),
  validateBody(rescheduleAppointmentSchema),
  controller.rescheduleAppointmentController,
);

router.post(
  "/:id/payment/verify",
  validateParams(appointmentIdSchema),
  validateBody(verifyPaymentSchema),
  controller.verifyAppointmentPaymentController,
);

router.get(
  "/:id/invoice",
  validateParams(appointmentIdSchema),
  controller.downloadAppointmentInvoiceController,
);

router.get(
  "/:id/review",
  validateParams(appointmentIdSchema),
  getAppointmentReviewController,
);

module.exports = router;
