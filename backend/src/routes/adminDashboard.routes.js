"use strict";

const express = require("express");

const requireAuth = require("../middlewares/auth.middleware");

const requireRole = require("../middlewares/role.middleware");

const {
  getAdminDashboardController,
} = require("../controllers/adminDashboard.controller");

const router = express.Router();

router.get("/", requireAuth, requireRole("ADMIN"), getAdminDashboardController);

module.exports = router;
