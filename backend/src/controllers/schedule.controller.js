"use strict";

const scheduleService = require("../services/schedule.service");

// Get salon operating hours
const getSalonHoursController = async (req, res, next) => {
  try {
    const result = await scheduleService.getSalonHours();

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Set salon operating hours
const setSalonHoursController = async (req, res, next) => {
  try {
    const { dayOfWeek } = req.validatedParams;

    const result = await scheduleService.setSalonHours(dayOfWeek, req.body);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Get weekly staff schedules
const getStaffSchedulesController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await scheduleService.getStaffSchedules(id);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Set staff working hours
const setStaffScheduleController = async (req, res, next) => {
  try {
    const { id, dayOfWeek } = req.validatedParams;

    const result = await scheduleService.setStaffSchedule(
      id,
      dayOfWeek,
      req.body,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// List salon holidays
const listHolidaysController = async (req, res, next) => {
  try {
    const result = await scheduleService.listHolidays(req.validatedQuery);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Create a salon holiday
const createHolidayController = async (req, res, next) => {
  try {
    const result = await scheduleService.createHoliday(req.body);

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Update a salon holiday
const updateHolidayController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await scheduleService.updateHoliday(id, req.body);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Delete a salon holiday
const deleteHolidayController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await scheduleService.deleteHoliday(id);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// List staff leaves
const listStaffLeavesController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await scheduleService.listStaffLeaves(
      id,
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

// Create a staff leave
const createStaffLeaveController = async (req, res, next) => {
  try {
    const { id } = req.validatedParams;

    const result = await scheduleService.createStaffLeave(id, req.body);

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Update a staff leave
const updateStaffLeaveController = async (req, res, next) => {
  try {
    const { id, leaveId } = req.validatedParams;

    const result = await scheduleService.updateStaffLeave(
      id,
      leaveId,
      req.body,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

// Delete a staff leave
const deleteStaffLeaveController = async (req, res, next) => {
  try {
    const { id, leaveId } = req.validatedParams;

    const result = await scheduleService.deleteStaffLeave(id, leaveId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getSalonHoursController,
  setSalonHoursController,
  getStaffSchedulesController,
  setStaffScheduleController,
  listHolidaysController,
  createHolidayController,
  updateHolidayController,
  deleteHolidayController,
  listStaffLeavesController,
  createStaffLeaveController,
  updateStaffLeaveController,
  deleteStaffLeaveController,
};
