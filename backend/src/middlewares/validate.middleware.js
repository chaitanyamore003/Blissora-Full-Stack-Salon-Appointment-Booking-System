"use strict";

const ApiError = require("../utils/ApiError");

// Reusable validation logic
const validateData = (schema, data) => {
  const result = schema.safeParse(data);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => {
        const prefix = issue.path.length ? `${issue.path.join(".")}: ` : "";

        return `${prefix}${issue.message}`;
      })
      .join("; ");

    throw new ApiError(400, "VALIDATION_ERROR", message);
  }

  return result.data;
};

// Validate request body
const validateBody = (schema) => {
  return (req, res, next) => {
    try {
      req.body = validateData(schema, req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
};

// Validate query parameters
const validateQuery = (schema) => {
  return (req, res, next) => {
    try {
      req.validatedQuery = validateData(schema, req.query);
      next();
    } catch (error) {
      next(error);
    }
  };
};

// Validate URL parameters
const validateParams = (schema) => {
  return (req, res, next) => {
    try {
      req.validatedParams = validateData(schema, req.params);
      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  validateBody,
  validateQuery,
  validateParams,
};
