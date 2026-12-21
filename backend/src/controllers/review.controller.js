"use strict";

const reviewService = require("../services/review.service");

// Create a customer review
const createReviewController = async (req, res, next) => {
  try {
    const result = await reviewService.createReview(req.user.id, req.body);
    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// List customer's reviews
const listCustomerReviewsController = async (req, res, next) => {
  try {
    const result = await reviewService.listCustomerReviews(req.user.id);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Update a customer review
const updateReviewController = async (req, res, next) => {
  try {
    const result = await reviewService.updateReview(
      req.user.id,
      req.validatedParams.id,
      req.body,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Delete a customer review
const deleteReviewController = async (req, res, next) => {
  try {
    const result = await reviewService.deleteReview(
      req.user.id,
      req.validatedParams.id,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// List public reviews
const listPublicReviewsController = async (req, res, next) => {
  try {
    const result = await reviewService.listPublicReviews(req.validatedQuery);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// Get a review for a customer's appointment
const getAppointmentReviewController = async (req, res, next) => {
  try {
    const result = await reviewService.getAppointmentReview(
      req.user.id,
      req.validatedParams.id,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

// List reviews received by the staff member
const listStaffReviewsController = async (req, res, next) => {
  try {
    const result = await reviewService.listStaffReviews(req.user.id);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createReviewController,
  listCustomerReviewsController,
  updateReviewController,
  deleteReviewController,
  getAppointmentReviewController,
  listStaffReviewsController,
  listPublicReviewsController,
};
