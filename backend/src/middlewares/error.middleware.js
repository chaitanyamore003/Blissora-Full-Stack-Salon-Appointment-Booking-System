const ApiError = require("../utils/ApiError");
// Handle unknown routes.
const notFoundHandler = (req, res, next) => {
  return next(
    new ApiError(
      404,
      "ROUTE_NOT_FOUND",
      `Server cannot resolve the method ${req.method} at ${req.originalUrl}`,
    ),
  );
};
// Format errors for the client.
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const errorCode = err.errorCode || "INTERNAL_SERVER_ERROR";
  const message = err.message || "Internal Server Error";

  if (process.env.NODE_ENV === "development") {
    console.error(err);
  }

  return res.status(statusCode).json({
    success: false,
    errorCode,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
