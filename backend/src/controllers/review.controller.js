"use strict";

const reviewService = require("../services/review.service");

// Handle service responses and errors
const handle =
  (action, statusCode = 200) =>
  async (req, res, next) => {
    try {
      const result = await action(req);

      return res.status(statusCode).json({
        success: true,
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  };

// Create a customer review
const createReviewController = handle(
  (req) => reviewService.createReview(req.user.id, req.body),
  201,
);

// List customer's reviews
const listCustomerReviewsController = handle((req) =>
  reviewService.listCustomerReviews(req.user.id),
);

// Update a customer review
const updateReviewController = handle((req) =>
  reviewService.updateReview(req.user.id, req.validatedParams.id, req.body),
);

// Delete a customer review
const deleteReviewController = handle((req) =>
  reviewService.deleteReview(req.user.id, req.validatedParams.id),
);

// List public reviews
const listPublicReviewsController = handle((req) =>
  reviewService.listPublicReviews(req.validatedQuery),
);

// Get a review for a customer's appointment
const getAppointmentReviewController = handle((req) =>
  reviewService.getAppointmentReview(req.user.id, req.validatedParams.id),
);

// List reviews received by the staff member
const listStaffReviewsController = handle((req) =>
  reviewService.listStaffReviews(req.user.id),
);

module.exports = {
  createReviewController,
  listCustomerReviewsController,
  updateReviewController,
  deleteReviewController,
  getAppointmentReviewController,
  listStaffReviewsController,
  listPublicReviewsController,
};
