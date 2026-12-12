"use strict";

const availabilityService = require("../services/availability.service");

// Get available appointment slots
const getAvailabilityController = async (req, res, next) => {
  try {
    const result = await availabilityService.getAvailability(
      req.validatedQuery,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAvailabilityController,
};
