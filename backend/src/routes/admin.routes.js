"use strict";

const express = require("express");

// Import authentication and authorization middleware
const requireAuth = require("../middlewares/auth.middleware");
const requireRole = require("../middlewares/role.middleware");

// Import validation middleware
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../middlewares/validate.middleware");

// Import controllers
const serviceController = require("../controllers/service.controller");
const staffController = require("../controllers/staff.controller");
const scheduleController = require("../controllers/schedule.controller");

// Import validation schemas
const {
  serviceIdSchema,
  createServiceSchema,
  updateServiceSchema,
  toggleStatusSchema,
} = require("../validators/service.validator");
const {
  createStaffSchema,
  updateStaffSchema,
  staffIdSchema,
  assignStaffServicesSchema,
} = require("../validators/staff.validator");
const {
  idParamsSchema: scheduleIdParamsSchema,
  salonHoursParamsSchema,
  staffScheduleParamsSchema,
  staffLeaveParamsSchema,
  setSalonHoursSchema,
  setStaffScheduleSchema,
  createHolidaySchema,
  updateHolidaySchema,
  createStaffLeaveSchema,
  updateStaffLeaveSchema,
  listScheduleQuerySchema,
} = require("../validators/schedule.validator");

const router = express.Router();

// All routes below require authentication and ADMIN role
router.use(requireAuth);
router.use(requireRole("ADMIN"));

// Create a new service
router.post(
  "/services",
  validateBody(createServiceSchema),
  serviceController.createServiceController,
);

// Update an existing service
router.patch(
  "/services/:id",
  validateParams(serviceIdSchema),
  validateBody(updateServiceSchema),
  serviceController.updateServiceController,
);

// Deactivate a service
router.delete(
  "/services/:id",
  validateParams(serviceIdSchema),
  serviceController.deactivateServiceController,
);

// Activate or deactivate a service
router.patch(
  "/services/:id/status",
  validateParams(serviceIdSchema),
  validateBody(toggleStatusSchema),
  serviceController.setServiceStatusController,
);

// Create staff
router.post(
  "/staff",
  validateBody(createStaffSchema),
  staffController.createStaffController,
);

// Update staff
router.patch(
  "/staff/:id",
  validateParams(staffIdSchema),
  validateBody(updateStaffSchema),
  staffController.updateStaffController,
);

// Soft delete staff
router.delete(
  "/staff/:id",
  validateParams(staffIdSchema),
  staffController.deleteStaffController,
);

// Assign staff services
router.put(
  "/staff/:id/services",
  validateParams(staffIdSchema),
  validateBody(assignStaffServicesSchema),
  staffController.assignStaffServicesController,
);

// Get weekly staff schedules
router.get(
  "/staff/:id/schedules",
  validateParams(scheduleIdParamsSchema),
  scheduleController.getStaffSchedulesController,
);

// Set staff working hours
router.put(
  "/staff/:id/schedules/:dayOfWeek",
  validateParams(staffScheduleParamsSchema),
  validateBody(setStaffScheduleSchema),
  scheduleController.setStaffScheduleController,
);

// List staff leaves
router.get(
  "/staff/:id/leaves",
  validateParams(scheduleIdParamsSchema),
  validateQuery(listScheduleQuerySchema),
  scheduleController.listStaffLeavesController,
);

// Create a staff leave
router.post(
  "/staff/:id/leaves",
  validateParams(scheduleIdParamsSchema),
  validateBody(createStaffLeaveSchema),
  scheduleController.createStaffLeaveController,
);

// Update a staff leave
router.patch(
  "/staff/:id/leaves/:leaveId",
  validateParams(staffLeaveParamsSchema),
  validateBody(updateStaffLeaveSchema),
  scheduleController.updateStaffLeaveController,
);

// Delete a staff leave
router.delete(
  "/staff/:id/leaves/:leaveId",
  validateParams(staffLeaveParamsSchema),
  scheduleController.deleteStaffLeaveController,
);

// Get salon operating hours
router.get("/salon-hours", scheduleController.getSalonHoursController);

// Set salon operating hours
router.put(
  "/salon-hours/:dayOfWeek",
  validateParams(salonHoursParamsSchema),
  validateBody(setSalonHoursSchema),
  scheduleController.setSalonHoursController,
);

// List salon holidays
router.get(
  "/holidays",
  validateQuery(listScheduleQuerySchema),
  scheduleController.listHolidaysController,
);

// Create a salon holiday
router.post(
  "/holidays",
  validateBody(createHolidaySchema),
  scheduleController.createHolidayController,
);

// Update a salon holiday
router.patch(
  "/holidays/:id",
  validateParams(scheduleIdParamsSchema),
  validateBody(updateHolidaySchema),
  scheduleController.updateHolidayController,
);

// Delete a salon holiday
router.delete(
  "/holidays/:id",
  validateParams(scheduleIdParamsSchema),
  scheduleController.deleteHolidayController,
);

module.exports = router;
