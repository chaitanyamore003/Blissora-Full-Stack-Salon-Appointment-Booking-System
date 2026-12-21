"use strict";

const { UniqueConstraintError, fn, col } = require("sequelize");

const { Users, Appointment, Review, Staff } = require("../models");

const { getCustomerAppointment } = require("./appointment.service");

const ApiError = require("../utils/ApiError");

const { APPOINTMENT_STATUS } = require("../constants/appointment.constants");

// Verify that the customer account is active
const ensureActiveCustomer = async (customerId) => {
  const customer = await Users.findByPk(customerId, {
    attributes: ["id", "role", "isActive"],
  });

  if (!customer) {
    throw new ApiError(404, "CUSTOMER_NOT_FOUND", "Customer not found");
  }

  if (!customer.isActive || customer.role !== "CUSTOMER") {
    throw new ApiError(403, "CUSTOMER_INELIGIBLE", "Customer is not eligible");
  }
};

// Include appointment details belonging to the customer
const ownedAppointmentInclude = (customerId) => ({
  model: Appointment,
  as: "appointment",
  where: { customerId },
  required: true,
  attributes: ["id", "serviceId", "staffId", "serviceName", "startDateTime"],
});

// Find a review belonging to the customer
const findOwnedReview = async (customerId, reviewId) => {
  const review = await Review.findOne({
    where: { id: reviewId },
    include: [ownedAppointmentInclude(customerId)],
  });

  if (!review) {
    throw new ApiError(404, "REVIEW_NOT_FOUND", "Review not found");
  }

  return review;
};

// Create a review for a completed appointment
const createReview = async (customerId, payload) => {
  await ensureActiveCustomer(customerId);

  const { appointmentId, rating, comment } = payload;

  const appointment = await Appointment.findOne({
    where: {
      id: appointmentId,
      customerId,
    },
  });

  if (!appointment) {
    throw new ApiError(404, "APPOINTMENT_NOT_FOUND", "Appointment not found");
  }

  if (appointment.status !== APPOINTMENT_STATUS.COMPLETED) {
    throw new ApiError(
      409,
      "APPOINTMENT_NOT_COMPLETED",
      "Only completed appointments can be reviewed",
    );
  }

  try {
    return await Review.create({
      appointmentId: appointment.id,
      rating,
      comment: comment || null,
      staffReply: null,
      repliedAt: null,
    });
  } catch (err) {
    // The database prevents duplicate reviews.
    if (err instanceof UniqueConstraintError) {
      throw new ApiError(
        409,
        "REVIEW_ALREADY_EXISTS",
        "This appointment has already been reviewed",
      );
    }

    throw err;
  }
};

// List all reviews created by the customer
const listCustomerReviews = async (customerId) => {
  await ensureActiveCustomer(customerId);

  const reviews = await Review.findAll({
    include: [ownedAppointmentInclude(customerId)],
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });

  return { reviews };
};

// Update a customer's review
const updateReview = async (customerId, reviewId, payload) => {
  await ensureActiveCustomer(customerId);

  const review = await findOwnedReview(customerId, reviewId);

  const updates = {};

  if (payload.rating !== undefined) {
    updates.rating = payload.rating;
  }

  if (payload.comment !== undefined) {
    updates.comment = payload.comment || null;
  }

  await review.update(updates);

  return review;
};

// Delete a customer's review
const deleteReview = async (customerId, reviewId) => {
  await ensureActiveCustomer(customerId);

  const review = await findOwnedReview(customerId, reviewId);

  await review.destroy();

  return {
    id: review.id,
    message: "Review deleted successfully",
  };
};

// List public reviews with filters, ratings and pagination
const listPublicReviews = async (query) => {
  const { staffId, serviceId, page, limit } = query;

  const where = {
    status: APPOINTMENT_STATUS.COMPLETED,
  };

  if (staffId !== undefined) {
    where.staffId = staffId;
  }

  if (serviceId !== undefined) {
    where.serviceId = serviceId;
  }

  const [summary] = await Review.findAll({
    attributes: [
      [fn("AVG", col("Review.rating")), "averageRating"],
      [fn("COUNT", col("Review.id")), "totalReviews"],
    ],

    include: [
      {
        model: Appointment,
        as: "appointment",
        attributes: [],
        where,
        required: true,
      },
    ],

    raw: true,
  });

  const reviews = await Review.findAll({
    attributes: ["id", "rating", "comment", "createdAt"],

    include: [
      {
        model: Appointment,
        as: "appointment",
        where,
        required: true,

        attributes: ["serviceName", "serviceId", "staffId"],

        include: [
          {
            model: Users,
            as: "customer",
            attributes: ["name"],
          },
          {
            model: Staff,
            as: "staff",
            attributes: ["id"],

            include: [
              {
                model: Users,
                as: "user",
                attributes: ["name"],
              },
            ],
          },
        ],
      },
    ],

    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],

    limit,
    offset: (page - 1) * limit,
  });

  const totalReviews = Number(summary.totalReviews);

  return {
    averageRating: totalReviews
      ? Number(Number(summary.averageRating).toFixed(2))
      : null,

    totalReviews,

    reviews: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      customerName: review.appointment.customer?.name,
      serviceName: review.appointment.serviceName,
      serviceId: review.appointment.serviceId,
      staffId: review.appointment.staffId,
      staffName: review.appointment.staff?.user?.name,
      createdAt: review.createdAt,
    })),

    pagination: {
      page,
      limit,
      total: totalReviews,
      totalPages: Math.ceil(totalReviews / limit),
    },
  };
};

// Get the review associated with an owned appointment
const getAppointmentReview = async (customerId, appointmentId) => {
  await getCustomerAppointment(customerId, appointmentId);

  const review = await Review.findOne({
    where: { appointmentId },
  });

  return { review };
};

// List reviews received by the logged-in staff member
const listStaffReviews = async (userId) => {
  const user = await Users.findByPk(userId);

  if (!user || !user.isActive || user.role !== "STAFF") {
    throw new ApiError(403, "STAFF_INELIGIBLE", "Staff member is not eligible");
  }

  const staff = await Staff.findOne({
    where: {
      userId,
      isActive: true,
    },
  });

  if (!staff) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff profile not found");
  }

  const reviews = await Review.findAll({
    attributes: [
      "id",
      "appointmentId",
      "rating",
      "comment",
      "createdAt",
      "updatedAt",
    ],

    include: [
      {
        model: Appointment,
        as: "appointment",
        where: { staffId: staff.id },
        required: true,

        attributes: ["id", "serviceName", "serviceId", "startDateTime"],

        include: [
          {
            model: Users,
            as: "customer",
            attributes: ["name"],
          },
        ],
      },
    ],

    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });

  return { reviews };
};

module.exports = {
  createReview,
  listCustomerReviews,
  updateReview,
  deleteReview,
  listPublicReviews,
  getAppointmentReview,
  listStaffReviews,
};
