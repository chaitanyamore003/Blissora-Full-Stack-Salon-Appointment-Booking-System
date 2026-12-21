const authService = require("../services/auth.service");

// Register a new user
const registerUser = async (req, res, next) => {
  try {
    const user = await authService.registerUser(req.body);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

// Authenticate user and generate access and refresh tokens
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await authService.loginUser({ email, password });

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// Generate new tokens using the existing refresh token
const refreshTokenRotate = async (req, res, next) => {
  try {
    const result = await authService.refreshTokenRotate(req.body.refreshToken);

    res.status(200).json({
      success: true,
      message: "Refresh token rotated successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// Revoke the refresh token and log out the user
const logoutUser = async (req, res, next) => {
  try {
    const result = await authService.logoutUser(req.body.refreshToken);

    res.status(200).json({
      success: true,
      message: "User logged out successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// Send a password reset email if the account exists
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    await authService.forgotPassword({ email });

    // Always return the same generic response, whether or not the
    // email belongs to an existing account. This prevents account
    // enumeration. The frontend is already written to handle this
    // (see ForgotPasswordPage's success copy).
    res.status(200).json({
      success: true,
      message:
        "If an account with that email exists, a password reset link has been sent",
      data: null,
    });
  } catch (err) {
    next(err);
  }
};

// Reset the password using a valid reset token
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    const result = await authService.resetPassword({ token, password });

    res.status(200).json({
      success: true,
      message: "Password reset successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerUser,
  loginUser,
  refreshTokenRotate,
  logoutUser,
  forgotPassword,
  resetPassword,
};
