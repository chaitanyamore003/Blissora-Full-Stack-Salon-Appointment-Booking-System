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
  .refine((value) => Number.isSafeInteger(value) && value > 0, {
    message: "Invalid ID",
  });

const rating = z.number().int().min(1).max(5);

const comment = z.string().trim().max(1000).nullable();

const reviewIdSchema = z
  .object({
    id: positiveId,
  })
  .strict();

const createReviewSchema = z
  .object({
    appointmentId: positiveId,
    rating,
    comment: comment.optional(),
  })
  .strict();

const updateReviewSchema = z
  .object({
    rating: rating.optional(),
    comment: comment.optional(),
  })
  .strict()
  .refine((data) => data.rating !== undefined || data.comment !== undefined, {
    message: "Provide at least one field to update",
  });

const publicReviewsQuerySchema = z
  .object({
    staffId: positiveId.optional(),
    serviceId: positiveId.optional(),

    page: positiveId.refine((value) => value <= 10000).default(1),

    limit: positiveId.refine((value) => value <= 50).default(10),
  })
  .strict();

module.exports = {
  reviewIdSchema,
  createReviewSchema,
  updateReviewSchema,
  publicReviewsQuerySchema
};
