"use strict";

const { z } = require("zod");

const adminCatalogQuerySchema = z
  .object({
    search: z.string().trim().min(1).max(100).optional(),

    isActive: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),

    page: z.coerce.number().int().min(1).max(10000).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

module.exports = {
  adminCatalogQuerySchema,
};
