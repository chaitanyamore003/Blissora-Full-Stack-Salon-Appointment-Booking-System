// External imports
const express = require("express");
const morgan = require("morgan");
const cors = require("cors");

// Local imports
const {
  notFoundHandler,
  errorHandler,
} = require("./middlewares/error.middleware");

// Routes
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const serviceRoutes = require("./routes/service.routes");
const adminRoutes = require("./routes/admin.routes");
const staffRoutes = require("./routes/staff.routes");
const salonHoursRoutes = require("./routes/salonHours.routes");
const availabilityRoutes = require("./routes/availability.routes");
const appointmentRoutes = require("./routes/appointment.routes");
const staffAppointmentRoutes = require("./routes/staffAppointment.routes");
const adminAppointmentRoutes = require("./routes/adminAppointment.routes");
const reviewRoutes = require("./routes/review.routes");
const staffReviewRoutes = require("./routes/staffReview.routes");
const adminUserRoutes = require("./routes/adminUser.routes");
const adminCatalogRoutes = require("./routes/adminCatalog.routes");
const adminDashboardRoutes = require("./routes/adminDashboard.routes");

const app = express();

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Configure allowed frontend origins
const allowedOrigins = (
  process.env.FRONTEND_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:5173" : "")
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["Content-Disposition"],
  }),
);

app.use(express.json());

// Public and authentication routes
app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/services", serviceRoutes);

// Admin routes
app.use("/api/v1/admin/users", adminUserRoutes);
app.use("/api/v1/admin/dashboard", adminDashboardRoutes);
app.use("/api/v1/admin/appointments", adminAppointmentRoutes);
app.use("/api/v1/admin", adminCatalogRoutes);
app.use("/api/v1/admin", adminRoutes);

// Staff routes
app.use("/api/v1/staff/reviews", staffReviewRoutes);
app.use("/api/v1/staff/appointments", staffAppointmentRoutes);
app.use("/api/v1/staff", staffRoutes);

// Scheduling and appointment routes
app.use("/api/v1/salon-hours", salonHoursRoutes);
app.use("/api/v1/availability", availabilityRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

// Reviews
app.use("/api/v1/reviews", reviewRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
