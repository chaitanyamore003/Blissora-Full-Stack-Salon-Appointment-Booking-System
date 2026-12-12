"use strict";

const { Users } = require("../models");

const { sendEmail } = require("./email.service");

const { buildAppointmentEmail } = require("../utils/emailTemplates");

// Send appointment notification to the customer
const sendAppointmentNotification = async (appointment, type) => {
  const customer = await Users.findByPk(appointment.customerId, {
    attributes: ["name", "email"],
  });

  if (!customer || !customer.email) {
    throw new Error("Customer email not found");
  }

  const { subject, html } = buildAppointmentEmail(
    type,
    appointment,
    customer.name,
  );

  return sendEmail({
    to: customer.email,
    subject,
    html,
  });
};

module.exports = {
  sendAppointmentNotification,
};
