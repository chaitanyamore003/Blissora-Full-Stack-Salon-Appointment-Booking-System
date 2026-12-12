const ApiError = require("../utils/ApiError");

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    // 1. req.user must exist (requireAuth ran first)
    if (!req.user) {
      return next(new ApiError(401, "UNAUTHORIZED", "Authentication required"));
    }

    // 2. Check role against the whitelist
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          "FORBIDDEN",
          `Access denied. Required role: ${allowedRoles.join(" or ")}`,
        ),
      );
    }

    // 3. Authorized
    return next();
  };
};

module.exports = requireRole;
