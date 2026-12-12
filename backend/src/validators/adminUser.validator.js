"use strict";

const { z } = require("zod");

const positiveId = z
  .union([
    z.number(),
    z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number),
  ])
  .refine((value) => Number.isSafeInteger(value) && value > 0);

const adminUserIdSchema = z
  .object({
    id: positiveId,
  })
  .strict();

const listAdminUsersQuerySchema = z
  .object({
    role: z.enum(["CUSTOMER", "STAFF", "ADMIN"]).optional(),

    isActive: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),

    search: z.string().trim().min(1).max(100).optional(),

    page: positiveId.refine((value) => value <= 10000).default(1),

    limit: positiveId.refine((value) => value <= 50).default(10),
  })
  .strict();

const updateUserStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

module.exports = {
  adminUserIdSchema,
  listAdminUsersQuerySchema,
  updateUserStatusSchema,
};
