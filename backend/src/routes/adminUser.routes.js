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
  adminUserIdSchema,
  listAdminUsersQuerySchema,
  updateUserStatusSchema,
} = require("../validators/adminUser.validator");

const {
  listAdminUsersController,
  getAdminUserController,
  updateAdminUserStatusController,
} = require("../controllers/adminUser.controller");

const router = express.Router();

router.use(requireAuth);
router.use(requireRole("ADMIN"));

router.get(
  "/",
  validateQuery(listAdminUsersQuerySchema),
  listAdminUsersController,
);

router.get("/:id", validateParams(adminUserIdSchema), getAdminUserController);

router.patch(
  "/:id/status",
  validateParams(adminUserIdSchema),
  validateBody(updateUserStatusSchema),
  updateAdminUserStatusController,
);

module.exports = router;
