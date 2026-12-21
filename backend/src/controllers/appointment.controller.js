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

// Service errors go to Express; notification failures are logged.
// Create an appointment for the signed-in customer.
const createAppointmentController = async (req, res, next) => {
  try {
    const result = await appointmentService.createAppointment(
      req.user.id,
      req.body,
    );
    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// List appointments for the signed-in customer.
const listCustomerAppointmentsController = async (req, res, next) => {
  try {
    const result = await appointmentService.listCustomerAppointments(
      req.user.id,
      req.validatedQuery,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Get one appointment for the signed-in customer.
const getCustomerAppointmentController = async (req, res, next) => {
  try {
    const result = await appointmentService.getCustomerAppointment(
      req.user.id,
      req.validatedParams.id,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Cancel the customer's appointment and try to send a notice.
const cancelAppointmentController = async (req, res, next) => {
  try {
    const result = await appointmentService.cancelAppointment(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    try {
      await sendAppointmentNotification(result, "cancellation");
    } catch (err) {
      console.error("Appointment notification failed:", err.message);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Reschedule the customer's appointment and try to send an update.
const rescheduleAppointmentController = async (req, res, next) => {
  try {
    const result = await appointmentService.rescheduleAppointment(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    try {
      await sendAppointmentNotification(result, "reschedule");
    } catch (err) {
      console.error("Appointment notification failed:", err.message);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// List appointments for the signed-in staff member.
const listStaffAppointmentsController = async (req, res, next) => {
  try {
    const result = await staffAppointmentService.listStaffAppointments(
      req.user.id,
      req.validatedQuery,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Get one appointment for the staff member.
const getStaffAppointmentController = async (req, res, next) => {
  try {
    const result = await staffAppointmentService.getStaffAppointment(
      req.user.id,
      req.validatedParams.id,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Let staff update the status and send an invoice when completed.
const updateStaffAppointmentStatusController = async (req, res, next) => {
  try {
    const result = await staffAppointmentService.updateStaffAppointmentStatus(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    try {
      if (result.status === "COMPLETED") {
        await sendCompletedAppointmentInvoice(result.id);
      }
    } catch (err) {
      console.error("Appointment notification failed:", err.message);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// List appointments for the admin using the validated filters.
const listAdminAppointmentsController = async (req, res, next) => {
  try {
    const result = await adminAppointmentService.listAdminAppointments(
      req.user.id,
      req.validatedQuery,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Get one appointment for the admin.
const getAdminAppointmentController = async (req, res, next) => {
  try {
    const result = await adminAppointmentService.getAdminAppointment(
      req.user.id,
      req.validatedParams.id,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Cancel an appointment as admin and notify the customer.
const cancelAdminAppointmentController = async (req, res, next) => {
  try {
    const result = await adminAppointmentService.cancelAdminAppointment(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    try {
      await sendAppointmentNotification(result, "cancellation");
    } catch (err) {
      console.error("Appointment notification failed:", err.message);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Reschedule an appointment as admin and notify the customer.
const rescheduleAdminAppointmentController = async (req, res, next) => {
  try {
    const result = await adminAppointmentService.rescheduleAdminAppointment(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    try {
      await sendAppointmentNotification(result, "reschedule");
    } catch (err) {
      console.error("Appointment notification failed:", err.message);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Update the status as admin and send an invoice when completed.
const updateAdminAppointmentStatusController = async (req, res, next) => {
  try {
    const result = await adminAppointmentService.updateAdminAppointmentStatus(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    try {
      if (result.status === "COMPLETED") {
        await sendCompletedAppointmentInvoice(result.id);
      }
    } catch (err) {
      console.error("Appointment notification failed:", err.message);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Verify payment; email confirmation only for a newly confirmed appointment.
const verifyAppointmentPaymentController = async (req, res, next) => {
  try {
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
    return res
      .status(200)
      .json({ success: true, data: { ...appointment, payment } });
  } catch (err) {
    return next(err);
  }
};

// Download the customer's invoice as a private PDF attachment.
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
  listCustomerAppointmentsController,
  getCustomerAppointmentController,
  cancelAppointmentController,
  rescheduleAppointmentController,
  listStaffAppointmentsController,
  getStaffAppointmentController,
  updateStaffAppointmentStatusController,
  listAdminAppointmentsController,
  getAdminAppointmentController,
  cancelAdminAppointmentController,
  rescheduleAdminAppointmentController,
  updateAdminAppointmentStatusController,
  verifyAppointmentPaymentController,
  downloadAppointmentInvoiceController,
};
