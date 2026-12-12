//external imports
const express = require("express");
const morgan = require("morgan");
const cors = require("cors");

//local imports
const {
  notFoundHandler,
  errorHandler,
} = require("./middlewares/error.middleware");

//routes
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const serviceRoutes = require("./routes/service.routes");
const adminRoutes = require("./routes/admin.routes");
const staffRoutes = require("./routes/staff.routes");
const salonHoursRoutes = require("./routes/salonHours.routes");
const availabiliyRoutes = require("./routes/availability.routes");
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

app.use(cors());

app.use(express.json());

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/services", serviceRoutes);
app.use("/api/v1/admin/users", adminUserRoutes);
app.use("/api/v1/admin/dashboard", adminDashboardRoutes);
app.use("/api/v1/admin", adminCatalogRoutes);
app.use("/api/v1/admin", adminRoutes);

// Specific staff sub-resources FIRST
app.use("/api/v1/staff/reviews", staffReviewRoutes);
app.use("/api/v1/staff/appointments", staffAppointmentRoutes);

// Then the generic staff router
app.use("/api/v1/staff", staffRoutes);

app.use("/api/v1/salon-hours", salonHoursRoutes);
app.use("/api/v1/availability", availabiliyRoutes);
app.use("/api/v1/appointments", appointmentRoutes);
app.use("/api/v1/reviews", reviewRoutes);

app.use("/api/v1/admin/appointments", adminAppointmentRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
