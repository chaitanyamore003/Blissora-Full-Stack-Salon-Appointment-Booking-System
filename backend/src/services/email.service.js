"use strict";

// Send an email using Brevo
const sendEmail = async ({ to, subject, html, attachments = [] }) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",

    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },

    body: JSON.stringify({
      sender: {
        name: process.env.EMAIL_FROM_NAME,
        email: process.env.EMAIL_FROM_ADDRESS,
      },

      to: [{ email: to }],
      subject,
      htmlContent: html,

      ...(attachments.length > 0 ? { attachment: attachments } : {}),
    }),
    // Stop waiting after 15 seconds.
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to send email");
  }

  return data;
};

module.exports = {
  sendEmail,
};
