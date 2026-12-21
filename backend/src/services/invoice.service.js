"use strict";

const { Users, Appointment, Payment } = require("../models");

const ApiError = require("../utils/ApiError");

const { APPOINTMENT_STATUS } = require("../constants/appointment.constants");

const { getCustomerAppointment } = require("./appointment.service");

const { generateInvoicePdf } = require("../utils/invoicePdf");

const { sendEmail } = require("./email.service");

// Retrieve details for an eligible invoice
const getInvoiceDetails = async (appointmentId) => {
  const appointment = await Appointment.findByPk(appointmentId, {
    include: [
      {
        model: Users,
        as: "customer",
        attributes: ["name", "email"],
      },
      {
        model: Payment,
        as: "payment",
      },
    ],
  });

  if (!appointment) {
    throw new ApiError(404, "APPOINTMENT_NOT_FOUND", "Appointment not found");
  }
  // Only completed and paid appointments have invoices.
  if (
    appointment.status !== APPOINTMENT_STATUS.COMPLETED ||
    appointment.payment?.status !== "PAID"
  ) {
    return null;
  }

  return {
    appointment,
    customer: appointment.customer,
    payment: appointment.payment,
    invoiceNumber: `BL-INV-${appointment.id}`,
  };
};

// Generate an invoice for the appointment owner
const getCustomerInvoice = async (customerId, appointmentId) => {
  await getCustomerAppointment(customerId, appointmentId);

  const details = await getInvoiceDetails(appointmentId);

  if (!details) {
    throw new ApiError(
      409,
      "INVOICE_NOT_AVAILABLE",
      "Invoices are only available for completed and paid appointments",
    );
  }

  return {
    filename: `${details.invoiceNumber}.pdf`,
    pdf: await generateInvoicePdf(details),
  };
};

// Generate and email an invoice after completion
const sendCompletedAppointmentInvoice = async (appointmentId) => {
  const details = await getInvoiceDetails(appointmentId);

  if (!details) {
    return;
  }

  const pdf = await generateInvoicePdf(details);

  return sendEmail({
    to: details.customer.email,

    subject: "Blissora - Your Appointment Invoice",

    html: `
      <h1 style="color:#6D4C91;">Blissora</h1>

      <p>Thank you for choosing Blissora!</p>

      <p>Your appointment has been completed successfully.</p>

      <p>Please find your invoice attached to this email.</p>

      <p>Warm regards,<br/>Team Blissora</p>
    `,

    attachments: [
      {
        name: `${details.invoiceNumber}.pdf`,
        content: pdf.toString("base64"),
      },
    ],
  });
};

module.exports = {
  getCustomerInvoice,
  sendCompletedAppointmentInvoice,
};
