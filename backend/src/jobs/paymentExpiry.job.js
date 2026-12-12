"use strict";

const cron = require("node-cron");

const { expirePendingAppointments } = require("../services/payment.service");

// Start the pending payment expiry job
const startPaymentExpiryJob = () => {
  return cron.schedule(
    "* * * * *",
    async () => {
      try {
        await expirePendingAppointments();
      } catch (err) {
        console.error("Payment expiry job failed:", err.message);
      }
    },
    {
      timezone: "Asia/Kolkata",
      noOverlap: true,
    },
  );
};

module.exports = {
  startPaymentExpiryJob,
};
