"use strict";

const { z } = require("zod");

const {
  isValidDate,
  isValidTime,
  normalizeTime,
  timeToSeconds,
  isValidDateTime,
} = require("../utils/time");

// Validate positive integer IDs
const idParamSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Invalid ID")
  .transform(Number)
  .pipe(z.number().int().min(1).max(Number.MAX_SAFE_INTEGER));

// Validate weekday parameters
const dayOfWeekSchema = z
  .string()
  .regex(/^[1-7]$/, "Day of week must be between 1 and 7")
  .transform(Number);

// Validate and normalize time
const timeSchema = z
  .string()
  .refine(isValidTime, {
    message: "Invalid time. Use HH:mm or HH:mm:ss",
  })
  .transform(normalizeTime);

// Validate calendar dates
const dateSchema = z.string().refine(isValidDate, {
  message: "Invalid date. Use YYYY-MM-DD",
});

// Validate and convert datetimes
const dateTimeSchema = z
  .string()
  .refine(isValidDateTime, {
    message: "Invalid datetime. Include a timezone offset or Z",
  })
  .transform((value) => new Date(value));

// Validate optional reasons
const reasonSchema = z
  .string()
  .trim()
  .min(1, "Reason cannot be empty")
  .max(255, "Reason cannot exceed 255 characters")
  .nullable();

// Validate working hours
const validWorkingHours = (isWorking, start, end) => {
  if (!isWorking) {
    return start === null && end === null;
  }

  return (
    isValidTime(start) &&
    isValidTime(end) &&
    timeToSeconds(start) < timeToSeconds(end)
  );
};

// Reject empty update payloads
const hasUpdates = (payload) => {
  return Object.keys(payload).length > 0;
};

// Validate common ID parameters
const idParamsSchema = z
  .object({
    id: idParamSchema,
  })
  .strict();

// Validate salon hours parameters
const salonHoursParamsSchema = z
  .object({
    dayOfWeek: dayOfWeekSchema,
  })
  .strict();

// Validate staff schedule parameters
const staffScheduleParamsSchema = z
  .object({
    id: idParamSchema,
    dayOfWeek: dayOfWeekSchema,
  })
  .strict();

// Validate staff leave parameters
const staffLeaveParamsSchema = z
  .object({
    id: idParamSchema,
    leaveId: idParamSchema,
  })
  .strict();

// Validate salon operating hours
const setSalonHoursSchema = z
  .object({
    openTime: timeSchema.nullable(),
    closeTime: timeSchema.nullable(),
    isClosed: z.boolean(),
  })
  .strict()
  .refine(
    ({ openTime, closeTime, isClosed }) =>
      validWorkingHours(!isClosed, openTime, closeTime),
    {
      message:
        "Open days require valid opening and closing times. Closed days require null times",
    },
  );

// Validate staff working hours
const setStaffScheduleSchema = z
  .object({
    startTime: timeSchema.nullable(),
    endTime: timeSchema.nullable(),
    isWorking: z.boolean(),
  })
  .strict()
  .refine(
    ({ startTime, endTime, isWorking }) =>
      validWorkingHours(isWorking, startTime, endTime),
    {
      message:
        "Working days require valid start and end times. Non-working days require null times",
    },
  );

// Validate holiday creation
const createHolidaySchema = z
  .object({
    date: dateSchema,
    reason: reasonSchema.default(null),
  })
  .strict();

// Validate holiday updates
const updateHolidaySchema = z
  .object({
    date: dateSchema.optional(),
    reason: reasonSchema.optional(),
  })
  .strict()
  .refine(hasUpdates, {
    message: "At least one field must be provided",
  });

// Validate staff leave creation
const createStaffLeaveSchema = z
  .object({
    startDateTime: dateTimeSchema,
    endDateTime: dateTimeSchema,
    reason: reasonSchema.default(null),
  })
  .strict()
  .refine(({ startDateTime, endDateTime }) => startDateTime < endDateTime, {
    path: ["endDateTime"],
    message: "End datetime must be after start datetime",
  });

// Validate staff leave updates
const updateStaffLeaveSchema = z
  .object({
    startDateTime: dateTimeSchema.optional(),
    endDateTime: dateTimeSchema.optional(),
    reason: reasonSchema.optional(),
  })
  .strict()
  .refine(hasUpdates, {
    message: "At least one field must be provided",
  })
  .refine(
    ({ startDateTime, endDateTime }) =>
      startDateTime === undefined ||
      endDateTime === undefined ||
      startDateTime < endDateTime,
    {
      path: ["endDateTime"],
      message: "End datetime must be after start datetime",
    },
  );

// Validate scheduling list queries
const listScheduleQuerySchema = z
  .object({
    page: idParamSchema
      .pipe(z.number().max(100000))
      .optional()
      .transform((value) => value ?? 1),

    limit: idParamSchema
      .pipe(z.number().max(100))
      .optional()
      .transform((value) => value ?? 10),

    from: dateSchema.optional(),
    to: dateSchema.optional(),
  })
  .strict()
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ["to"],
    message: "To date cannot be before from date",
  });

module.exports = {
  idParamsSchema,
  salonHoursParamsSchema,
  staffScheduleParamsSchema,
  staffLeaveParamsSchema,
  setSalonHoursSchema,
  setStaffScheduleSchema,
  createHolidaySchema,
  updateHolidaySchema,
  createStaffLeaveSchema,
  updateStaffLeaveSchema,
  listScheduleQuerySchema,
};
