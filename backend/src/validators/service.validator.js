"use strict";

const { z } = require("zod");

// Validate service ID from URL parameters
const serviceIdSchema = z.object({
  id: z.coerce.number().int().min(1, "Invalid service ID"),
});

// Validate service listing query parameters
const listServicesQuerySchema = z.object({
  category: z.string().trim().optional(),

  sort: z
    .enum(["price", "-price", "duration", "-duration", "name", "-name"])
    .catch("default"),

  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

// Validate new service creation payload
const createServiceSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  description: z.string().trim().optional(),
  price: z.coerce
    .number()
    .positive("Price must be positive")
    .max(9999999.99, "Price too large"),
  durationMinutes: z.coerce
    .number()
    .int("Duration must be an integer")
    .min(1, "Duration must be at least 1 minute"),
  bufferMinutes: z.coerce.number().int().min(0).optional(),
  category: z.string().trim().min(1, "Category is required"),
  imageUrl: z.string().url("Invalid image URL").optional().nullable(),
});

// Validate partial service update payload
const updateServiceSchema = z
  .object({
    name: z.string().trim().min(2, "...").optional(),
    description: z.string().trim().optional(),
    price: z.coerce.number().positive().max(9999999.99).optional(),
    durationMinutes: z.coerce.number().int().min(1).optional(),
    bufferMinutes: z.coerce.number().int().min(0).optional(),
    category: z.string().trim().min(1).optional(),
    imageUrl: z.string().url().optional().nullable(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required to update",
  );

// Validate service active/inactive status
const toggleStatusSchema = z.object({
  isActive: z.boolean(),
});

module.exports = {
  serviceIdSchema,
  listServicesQuerySchema,
  createServiceSchema,
  updateServiceSchema,
  toggleStatusSchema,
};
