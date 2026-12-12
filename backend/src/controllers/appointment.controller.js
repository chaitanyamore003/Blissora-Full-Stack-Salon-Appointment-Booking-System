"use strict";

const appointmentService = require("../services/appointment.service");

const staffAppointmentService = require("../services/staffAppointment.service");

const adminAppointmentService = require("../services/adminAppointment.service");

const {
  sendAppointmentNotification,
} = require("../services/notification.service");

const {
  getCustomerInvoice,
  sendCompletedAppointmentInvoice,
} = require("../services/invoice.service");

const { verifyAppointmentPayment } = require("../services/payment.service");

// Wrap service calls in a standard HTTP response
const handle =
  (action, statusCode = 200, notificationType = null) =>
  async (req, res, next) => {
    try {
      const result = await action(req);

      if (notificationType) {
        try {
          if (notificationType === "invoice") {
            if (result.status === "COMPLETED") {
              await sendCompletedAppointmentInvoice(result.id);
            }
          } else {
            await sendAppointmentNotification(result, notificationType);
          }
        } catch (err) {
          console.error("Appointment notification failed:", err.message);
        }
      }

      return res.status(statusCode).json({
        success: true,
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  };
// Handle appointment listing requests
const list = (service) =>
  handle((req) => service(req.user.id, req.validatedQuery));

// Handle individual appointment requests
const details = (service) =>
  handle((req) => service(req.user.id, req.validatedParams.id));

// Handle appointment modification requests
const modify = (service, notificationType = null) =>
  handle(
    (req) => service(req.user.id, req.validatedParams.id, req.body),
    200,
    notificationType,
  );

// Create an appointment awaiting payment
const createAppointmentController = handle(
  (req) => appointmentService.createAppointment(req.user.id, req.body),
  201,
);

// Verify payment and send appointment confirmation
const verifyAppointmentPaymentController = handle(async (req) => {
  const { appointment, payment, newlyConfirmed } =
    await verifyAppointmentPayment(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );

  if (newlyConfirmed) {
    try {
      await sendAppointmentNotification(appointment, "confirmation");
    } catch (err) {
      console.error("Appointment confirmation email failed:", err.message);
    }
  }

  return {
    ...appointment,
    payment,
  };
});

// Download the customer's appointment invoice
const downloadAppointmentInvoiceController = async (req, res, next) => {
  try {
    const { filename, pdf } = await getCustomerInvoice(
      req.user.id,
      req.validatedParams.id,
    );

    res.setHeader("Cache-Control", "private, no-store");

    res.attachment(filename);

    return res.send(pdf);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createAppointmentController,

  listCustomerAppointmentsController: list(
    appointmentService.listCustomerAppointments,
  ),

  getCustomerAppointmentController: details(
    appointmentService.getCustomerAppointment,
  ),

  cancelAppointmentController: modify(
    appointmentService.cancelAppointment,
    "cancellation",
  ),

  rescheduleAppointmentController: modify(
    appointmentService.rescheduleAppointment,
    "reschedule",
  ),

  listStaffAppointmentsController: list(
    staffAppointmentService.listStaffAppointments,
  ),

  getStaffAppointmentController: details(
    staffAppointmentService.getStaffAppointment,
  ),

  updateStaffAppointmentStatusController: modify(
    staffAppointmentService.updateStaffAppointmentStatus,
    "invoice",
  ),

  listAdminAppointmentsController: list(
    adminAppointmentService.listAdminAppointments,
  ),

  getAdminAppointmentController: details(
    adminAppointmentService.getAdminAppointment,
  ),

  cancelAdminAppointmentController: modify(
    adminAppointmentService.cancelAdminAppointment,
    "cancellation",
  ),

  rescheduleAdminAppointmentController: modify(
    adminAppointmentService.rescheduleAdminAppointment,
    "reschedule",
  ),

  updateAdminAppointmentStatusController: modify(
    adminAppointmentService.updateAdminAppointmentStatus,
    "invoice",
  ),
  verifyAppointmentPaymentController,
  downloadAppointmentInvoiceController,
};
