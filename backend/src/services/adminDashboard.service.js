"use strict";

const { Op, fn, col } = require("sequelize");

const {
  Users,
  Staff,
  Service,
  Appointment,
  Payment,
  Review,
} = require("../models");

const { APPOINTMENT_STATUSES } = require("../constants/appointment.constants");

const { SALON_TIMEZONE } = require("../constants/schedule.constants");

const { getSalonDate, toUTCDateTime, addMinutes } = require("../utils/time");

// Calculate admin dashboard statistics
const getAdminDashboard = async () => {
  const today = getSalonDate();

  const todayStart = toUTCDateTime(today, "00:00:00");
  const tomorrowStart = addMinutes(todayStart, 1440);

  const [
    totalCustomers,
    totalStaff,
    totalServices,
    appointmentCounts,
    todayAppointments,
    totalRevenuePaise,
    reviewSummary,
    recentAppointments,
  ] = await Promise.all([
    Users.unscoped().count({
      where: { role: "CUSTOMER" },
    }),

    Staff.unscoped().count(),

    Service.unscoped().count(),

    Appointment.findAll({
      attributes: ["status", [fn("COUNT", col("id")), "count"]],
      group: ["status"],
      raw: true,
    }),

    Appointment.count({
      where: {
        startDateTime: {
          [Op.gte]: todayStart,
          [Op.lt]: tomorrowStart,
        },
      },
    }),

    Payment.sum("amountPaise", {
      where: { status: "PAID" },
    }),

    Review.findOne({
      attributes: [
        [fn("AVG", col("rating")), "averageRating"],
        [fn("COUNT", col("id")), "totalReviews"],
      ],
      raw: true,
    }),

    Appointment.findAll({
      attributes: [
        "id",
        "serviceName",
        "price",
        "status",
        "startDateTime",
        "createdAt",
      ],

      include: [
        {
          model: Users.unscoped(),
          as: "customer",
          attributes: ["name"],
          required: false,
        },
        {
          model: Staff.unscoped(),
          as: "staff",
          attributes: ["id"],
          required: false,

          include: [
            {
              model: Users.unscoped(),
              as: "user",
              attributes: ["name"],
              required: false,
            },
          ],
        },
      ],

      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],

      limit: 5,
    }),
  ]);

  const appointmentsByStatus = Object.fromEntries(
    APPOINTMENT_STATUSES.map((status) => [status, 0]),
  );

  for (const row of appointmentCounts) {
    appointmentsByStatus[row.status] = Number(row.count);
  }

  const totalAppointments = Object.values(appointmentsByStatus).reduce(
    (total, count) => total + count,
    0,
  );

  const totalReviews = Number(reviewSummary?.totalReviews || 0);

  return {
    date: today,
    timezone: SALON_TIMEZONE,
    currency: "INR",
    paymentMode: "TEST",

    summary: {
      totalCustomers,
      totalStaff,
      totalServices,
      totalAppointments,
      todayAppointments,

      totalRevenue: Number(totalRevenuePaise || 0) / 100,

      totalReviews,

      averageRating: totalReviews
        ? Number(Number(reviewSummary.averageRating).toFixed(2))
        : null,
    },

    appointmentsByStatus,

    recentAppointments: recentAppointments.map((appointment) => ({
      id: appointment.id,
      customerName: appointment.customer?.name ?? null,
      staffName: appointment.staff?.user?.name ?? null,
      serviceName: appointment.serviceName,
      price: Number(appointment.price),
      status: appointment.status,
      startDateTime: appointment.startDateTime,
      createdAt: appointment.createdAt,
    })),
  };
};

module.exports = {
  getAdminDashboard,
};
