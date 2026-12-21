require("dotenv").config();
const app = require("./app");
const db = require("./config/database");

// cron jobs
const { startPaymentExpiryJob } = require("./jobs/paymentExpiry.job");
const {
  startAppointmentReminderJob,
} = require("./jobs/appointmentReminder.job");

const PORT = process.env.PORT || 5000;
// Connect the database, then start the server and jobs.
const startServer = async () => {
  try {
    await db.authenticate();
    console.log("Database connected successfully!");
    app.listen(PORT, () => {
      console.log(
        `Server is running on port ${PORT} and http://localhost:${PORT}`,
      );
    });
    startAppointmentReminderJob();

    console.log("Appointment reminder job started");
    startPaymentExpiryJob();

    console.log("Payment expiry job started");
  } catch (error) {
    console.error("Error connecting to database:", error.message);
    process.exit(1);
  }
};

startServer();
