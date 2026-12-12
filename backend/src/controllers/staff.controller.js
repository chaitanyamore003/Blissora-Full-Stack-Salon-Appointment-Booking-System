"use strict";

const staffService = require("../services/staff.service");

// List public staff
const listStaffController = async (req, res, next) => {
  try {
    const result = await staffService.listStaff(req.validatedQuery);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Get public staff details
const getStaffByIdController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await staffService.getStaffById(id);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Get services offered by staff
const getStaffServicesController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await staffService.getStaffServices(id);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Create staff profile
const createStaffController = async (req, res, next) => {
  try {
    const result = await staffService.createStaff(req.body);

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Update staff profile
const updateStaffController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await staffService.updateStaff(id, req.body);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Soft delete staff profile
const deleteStaffController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await staffService.deleteStaff(id);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Replace staff service assignments
const assignStaffServicesController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await staffService.assignStaffServices(id, req.body);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listStaffController,
  getStaffByIdController,
  getStaffServicesController,
  createStaffController,
  updateStaffController,
  deleteStaffController,
  assignStaffServicesController,
};
