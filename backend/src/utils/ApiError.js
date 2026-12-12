class ApiError extends Error {
  constructor(statusCode, errorCode, message = "Internal Server Error") {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errorCode = errorCode;

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
