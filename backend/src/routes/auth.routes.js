const express = require("express");

// Import authentication controllers and validation middleware
const authController = require("../controllers/auth.controller");
const { validateBody } = require("../middlewares/validate.middleware");

// Import Zod validation schemas
const {
  refreshTokenSchema,
  registerSchema,
  loginSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} = require("../validators/auth.validator");

const router = express.Router();

// Register a new user after validating registration data
router.post(
  "/register",
  validateBody(registerSchema),
  authController.registerUser,
);

// Authenticate user and generate access and refresh tokens
router.post("/login", validateBody(loginSchema), authController.loginUser);

router.post(
  "/forgot-password",
  validateBody(forgotPasswordSchema),
  authController.forgotPassword,
);

router.post(
  "/reset-password",
  validateBody(resetPasswordSchema),
  authController.resetPassword,
);

// Verify the refresh token and generate new tokens
router.post(
  "/refresh",
  validateBody(refreshTokenSchema),
  authController.refreshTokenRotate,
);

// Revoke the refresh token and log out the user
router.post("/logout", validateBody(logoutSchema), authController.logoutUser);

module.exports = router;
