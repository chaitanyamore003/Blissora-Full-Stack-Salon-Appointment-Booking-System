"use strict";

const { SALON_TIMEZONE } = require("../constants/schedule.constants");

const EMAIL_CONTENT = {
  confirmation: {
    subject: "Blissora - Appointment Confirmed",
    heading: "You're booked!",
    message: "Your appointment has been successfully confirmed.",
  },

  cancellation: {
    subject: "Blissora - Appointment Cancelled",
    heading: "Appointment cancelled",
    message: "Your appointment has been successfully cancelled.",
  },

  reschedule: {
    subject: "Blissora - Appointment Rescheduled",
    heading: "Your appointment has been rescheduled",
    message: "Your appointment has been moved to a new time.",
  },

  reminder: {
    subject: "Blissora - Appointment Reminder",
    heading: "It's almost time!",
    message: "This is a friendly reminder about your upcoming appointment.",
  },
};

// Escape dynamic HTML content
const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );

// Format appointment datetime in IST
const formatDateTime = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: SALON_TIMEZONE,
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value));

// Build a branded appointment email
const buildAppointmentEmail = (type, appointment, customerName) => {
  const content = EMAIL_CONTENT[type];

  if (!content) {
    throw new Error("Invalid notification type");
  }

  return {
    subject: content.subject,

    html: `
      <div style="
        background:#F8F5F0;
        padding:32px 16px;
        font-family:Arial,sans-serif;
        color:#302B35;
      ">
        <div style="
          max-width:520px;
          margin:auto;
          background:#FFFFFF;
          border-radius:16px;
          overflow:hidden;
        ">
          <div style="
            background:#9B82BC;
            color:#FFFFFF;
            padding:28px;
            text-align:center;
          ">
            <h1 style="
              font-family:Georgia,serif;
              margin:0;
              font-size:32px;
            ">
              Blissora
            </h1>

            <p style="margin-bottom:0;font-size:13px;">
              A little bliss, a lot of beauty.
            </p>
          </div>

          <div style="padding:28px;">
            <h2 style="
              font-family:Georgia,serif;
              font-size:24px;
              margin-top:0;
            ">
              ${content.heading}
            </h2>

            <p>Hello ${escapeHtml(customerName)},</p>

            <p style="line-height:1.6;">
              ${content.message}
            </p>

            <div style="
              background:#F8F5F0;
              padding:20px;
              border-radius:10px;
              line-height:1.8;
            ">
              <p>
                <strong>Booking ID:</strong>
                #${escapeHtml(appointment.id)}
              </p>

              <p>
                <strong>Service:</strong>
                ${escapeHtml(appointment.serviceName)}
              </p>

              <p>
                <strong>Date and time:</strong>
                ${escapeHtml(formatDateTime(appointment.startDateTime))} IST
              </p>

              <p>
                <strong>Duration:</strong>
                ${escapeHtml(appointment.durationMinutes)} minutes
              </p>

              <p>
                <strong>Status:</strong>
                ${escapeHtml(appointment.status)}
              </p>

              ${
                type === "cancellation" && appointment.cancellationReason
                  ? `<p><strong>Reason:</strong>
                    ${escapeHtml(appointment.cancellationReason)}</p>`
                  : ""
              }
            </div>

            <p style="margin-top:24px;">
              Thank you for choosing Blissora.
            </p>

            <p>
              Warm regards,<br/>
              <strong>Team Blissora</strong>
            </p>
          </div>

          <div style="
            background:#F8F5F0;
            padding:18px;
            text-align:center;
            font-size:12px;
          ">
            This is an automated appointment notification.
          </div>
        </div>
      </div>
    `,
  };
};

module.exports = {
  buildAppointmentEmail,
};
