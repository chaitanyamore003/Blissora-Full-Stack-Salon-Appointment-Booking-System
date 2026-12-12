"use strict";

const express = require("express");

const scheduleController = require("../controllers/schedule.controller");

const router = express.Router();

// Get salon operating hours
router.get("/", scheduleController.getSalonHoursController);

module.exports = router;
