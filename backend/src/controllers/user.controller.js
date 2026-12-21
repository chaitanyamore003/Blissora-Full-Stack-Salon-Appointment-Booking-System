const userService = require("../services/user.service");

// Get the signed-in user's profile.
const getMe = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await userService.getCurrentUser(userId);

    res.status(200).json({
      success: true,
      message: "user details fetched successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// Update the signed-in user's profile.
const updateMe = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await userService.updateUser(userId, req.body);

    res.status(200).json({
      success: true,
      message: "user details updated successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// Change the signed-in user's password.
const changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await userService.changePassword(userId, req.body);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMe,
  updateMe,
  changePassword,
};
