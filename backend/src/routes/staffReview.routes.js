"use strict";

const express = require("express");

const requireAuth = require("../middlewares/auth.middleware");

const requireRole = require("../middlewares/role.middleware");

const {
  listStaffReviewsController,
} = require("../controllers/review.controller");

const router = express.Router();

router.use(requireAuth);
router.use(requireRole("STAFF"));

router.get("/", listStaffReviewsController);

module.exports = router;
