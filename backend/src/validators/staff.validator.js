"use strict";

const { z } = require("zod");

// Reusable positive integer ID validation

const idSchema = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);

// Accept numeric IDs and numeric string IDs in JSON bodies

const bodyIdSchema = z.union([
  idSchema,
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(idSchema),
]);

// Reusable staff field schemas

const bioSchema = z
  .string()
  .trim()
  .min(1, "Bio cannot be empty")
  .max(2000, "Bio cannot exceed 2000 characters")
  .nullable();

const experienceYearsSchema = z
  .number()
  .int()
  .min(0, "Experience cannot be negative")
  .max(80, "Experience cannot exceed 80 years");

// ========================================
// PUBLIC STAFF VALIDATORS
// ========================================

const staffIdSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .min(1, "Invalid staff ID")
    .max(Number.MAX_SAFE_INTEGER),
});

const listStaffQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  sort: z.enum(["name", "-name", "experience", "-experience"]).catch("name"),
});

// ========================================
// ADMIN STAFF VALIDATORS
// ========================================

// POST /admin/staff

const createStaffSchema = z
  .object({
    userId: bodyIdSchema,

    bio: bioSchema.optional(),

    experienceYears: experienceYearsSchema.default(0),
  })
  .strict();

// PATCH /admin/staff/:id

const updateStaffSchema = z
  .object({
    bio: bioSchema.optional(),

    experienceYears: experienceYearsSchema.optional(),

    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "At least one field must be provided",
  });

// PUT /admin/staff/:id/services

const assignStaffServicesSchema = z
  .object({
    serviceIds: z
      .array(bodyIdSchema)
      .max(100, "Cannot assign more than 100 services")
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Duplicate service IDs are not allowed",
      }),
  })
  .strict();

module.exports = {
  staffIdSchema,
  listStaffQuerySchema,
  createStaffSchema,
  updateStaffSchema,
  assignStaffServicesSchema,
};
