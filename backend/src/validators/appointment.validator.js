"use strict";

const { z } = require("zod");

const {
  APPOINTMENT_STATUS,
  APPOINTMENT_STATUSES,
  MAX_NOTES_LENGTH,
  MAX_CANCELLATION_REASON_LENGTH,
} = require("../constants/appointment.constants");

const { isValidDate, isValidDateTime } = require("../utils/time");

// Validate numeric IDs
const idSchema = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);

// Validate string IDs
const stringIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Invalid ID")
  .transform(Number)
  .pipe(idSchema);

// Validate request body IDs
const bodyIdSchema = z.union([idSchema, stringIdSchema]);

// Validate calendar dates
const dateSchema = z.string().refine(isValidDate, {
  message: "Invalid date. Use YYYY-MM-DD",
});

// Validate and convert datetimes
const dateTimeSchema = z
  .string()
  .refine(isValidDateTime, {
    message: "Invalid datetime. Include timezone offset or Z",
  })
  .transform((value) => new Date(value));

// Validate appointment notes
const notesSchema = z
  .string()
  .trim()
  .min(1, "Notes cannot be empty")
  .max(MAX_NOTES_LENGTH)
  .nullable();

// Validate cancellation reason
const cancellationReasonSchema = z
  .string()
  .trim()
  .min(1, "Cancellation reason cannot be empty")
  .max(MAX_CANCELLATION_REASON_LENGTH)
  .nullable();

// Validate appointment ID parameters
const appointmentIdSchema = z
  .object({
    id: stringIdSchema,
  })
  .strict();

// Validate appointment booking
const createAppointmentSchema = z
  .object({
    staffId: bodyIdSchema,
    serviceId: bodyIdSchema,
    startDateTime: dateTimeSchema,
    notes: notesSchema.optional(),
  })
  .strict();

// Validate appointment cancellation
const cancelAppointmentSchema = z
  .object({
    cancellationReason: cancellationReasonSchema.optional(),
  })
  .strict();

// Validate appointment rescheduling
const rescheduleAppointmentSchema = z
  .object({
    startDateTime: dateTimeSchema,
  })
  .strict();

// Validate staff and admin status updates
const updateAppointmentStatusSchema = z
  .object({
    status: z.enum([APPOINTMENT_STATUS.COMPLETED, APPOINTMENT_STATUS.NO_SHOW]),
  })
  .strict();

// Define common appointment filters
const appointmentQueryFields = {
  page: stringIdSchema
    .pipe(z.number().max(100000))
    .optional()
    .transform((value) => value ?? 1),

  limit: stringIdSchema
    .pipe(z.number().max(100))
    .optional()
    .transform((value) => value ?? 10),

  status: z.enum(APPOINTMENT_STATUSES).optional(),

  from: dateSchema.optional(),

  to: dateSchema.optional(),

  sort: z.enum(["startDateTime", "-startDateTime"]).default("-startDateTime"),
};

// Validate date range order
const validDateRange = ({ from, to }) => !from || !to || from <= to;

// Validate customer and staff appointment queries
const listAppointmentsQuerySchema = z
  .object(appointmentQueryFields)
  .strict()
  .refine(validDateRange, {
    path: ["to"],
    message: "To date cannot be before from date",
  });

// Validate admin appointment queries
const listAdminAppointmentsQuerySchema = z
  .object({
    ...appointmentQueryFields,
    customerId: stringIdSchema.optional(),
    staffId: stringIdSchema.optional(),
    serviceId: stringIdSchema.optional(),
  })
  .strict()
  .refine(validDateRange, {
    path: ["to"],
    message: "To date cannot be before from date",
  });

module.exports = {
  appointmentIdSchema,
  createAppointmentSchema,
  cancelAppointmentSchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
  listAppointmentsQuerySchema,
  listAdminAppointmentsQuerySchema,
};
