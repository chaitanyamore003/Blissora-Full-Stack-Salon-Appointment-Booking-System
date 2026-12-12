"use strict";

const { z } = require("zod");

const { isValidDate } = require("../utils/time");

// Validate positive integer IDs
const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Invalid ID")
  .transform(Number)
  .pipe(z.number().int().min(1).max(Number.MAX_SAFE_INTEGER));

// Validate availability search parameters
const availabilityQuerySchema = z
  .object({
    date: z.string().refine(isValidDate, {
      message: "Invalid date. Use YYYY-MM-DD",
    }),

    serviceId: idSchema,

    staffId: idSchema.optional(),
  })
  .strict();

module.exports = {
  availabilityQuerySchema,
};
