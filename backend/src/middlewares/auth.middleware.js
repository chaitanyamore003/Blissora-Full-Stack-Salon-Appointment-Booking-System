const ApiError = require("../utils/ApiError");
const { verifyAccessToken } = require("../utils/token");
const { Users } = require("../models");

// Authenticate the token and verify active account status
const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(new ApiError(401, "UNAUTHORIZED", "Authentication required"));
  }

  const parts = authHeader.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return next(
      new ApiError(
        401,
        "UNAUTHORIZED",
        "Invalid authorization format. Expected: Bearer <token>",
      ),
    );
  }

  const token = parts[1];

  let decoded;

  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(
        new ApiError(
          401,
          "TOKEN_EXPIRED",
          "Your session has expired. Please log in again.",
        ),
      );
    }

    return next(
      new ApiError(401, "INVALID_TOKEN", "Invalid authentication token"),
    );
  }

  try {
    const user = await Users.findByPk(decoded.id, {
      attributes: ["id", "role", "isActive"],
    });

    if (!user || !user.isActive) {
      return next(new ApiError(403, "ACCOUNT_INACTIVE", "Account is inactive"));
    }

    req.user = {
      ...decoded,
      role: user.role,
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = requireAuth;
