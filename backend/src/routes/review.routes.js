"use strict";

const express = require("express");

const requireAuth = require("../middlewares/auth.middleware");

const requireRole = require("../middlewares/role.middleware");

const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../middlewares/validate.middleware");

const {
  reviewIdSchema,
  createReviewSchema,
  updateReviewSchema,
  publicReviewsQuerySchema,
} = require("../validators/review.validator");

const {
  createReviewController,
  listCustomerReviewsController,
  updateReviewController,
  deleteReviewController,
  listPublicReviewsController,
} = require("../controllers/review.controller");

const router = express.Router();

// Public review endpoint
router.get(
  "/",
  validateQuery(publicReviewsQuerySchema),
  listPublicReviewsController,
);

router.use(requireAuth);
router.use(requireRole("CUSTOMER"));

router.post("/", validateBody(createReviewSchema), createReviewController);

router.get("/me", listCustomerReviewsController);

router.patch(
  "/:id",
  validateParams(reviewIdSchema),
  validateBody(updateReviewSchema),
  updateReviewController,
);

router.delete("/:id", validateParams(reviewIdSchema), deleteReviewController);

module.exports = router;
