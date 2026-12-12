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

module.exports = {
  registerUser,
  loginUser,
  refreshTokenRotate,
  logoutUser,
};
