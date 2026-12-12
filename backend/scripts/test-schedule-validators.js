"use strict";

const assert = require("node:assert/strict");

const v = require("../src/validators/schedule.validator");

const tests = [
  [
    "Valid salon hours",
    v.setSalonHoursSchema,
    { openTime: "09:00", closeTime: "20:00", isClosed: false },
    true,
  ],
  [
    "Reversed salon hours",
    v.setSalonHoursSchema,
    { openTime: "20:00", closeTime: "09:00", isClosed: false },
    false,
  ],
  [
    "Equal opening and closing times",
    v.setSalonHoursSchema,
    { openTime: "09:00", closeTime: "09:00", isClosed: false },
    false,
  ],
  [
    "Valid closed day",
    v.setSalonHoursSchema,
    { openTime: null, closeTime: null, isClosed: true },
    true,
  ],
  [
    "Closed day with timings",
    v.setSalonHoursSchema,
    { openTime: "09:00", closeTime: "20:00", isClosed: true },
    false,
  ],
  [
    "Open day without timings",
    v.setSalonHoursSchema,
    { openTime: null, closeTime: null, isClosed: false },
    false,
  ],
  [
    "Invalid time",
    v.setSalonHoursSchema,
    { openTime: "25:00", closeTime: "20:00", isClosed: false },
    false,
  ],
  [
    "Valid staff schedule",
    v.setStaffScheduleSchema,
    { startTime: "10:00", endTime: "18:00", isWorking: true },
    true,
  ],
  [
    "Valid weekly day off",
    v.setStaffScheduleSchema,
    { startTime: null, endTime: null, isWorking: false },
    true,
  ],
  [
    "Invalid staff schedule",
    v.setStaffScheduleSchema,
    { startTime: "18:00", endTime: "10:00", isWorking: true },
    false,
  ],
  [
    "Valid holiday",
    v.createHolidaySchema,
    { date: "2026-12-25", reason: "Christmas" },
    true,
  ],
  [
    "Invalid holiday date",
    v.createHolidaySchema,
    { date: "2026-02-30" },
    false,
  ],
  [
    "Holiday without reason",
    v.createHolidaySchema,
    { date: "2026-12-25" },
    true,
  ],
  ["Empty holiday update", v.updateHolidaySchema, {}, false],
  ["Remove holiday reason", v.updateHolidaySchema, { reason: null }, true],
  [
    "Valid staff leave",
    v.createStaffLeaveSchema,
    {
      startDateTime: "2026-12-15T13:00:00+05:30",
      endDateTime: "2026-12-15T15:00:00+05:30",
    },
    true,
  ],
  [
    "Invalid leave interval",
    v.createStaffLeaveSchema,
    {
      startDateTime: "2026-12-15T15:00:00Z",
      endDateTime: "2026-12-15T13:00:00Z",
    },
    false,
  ],
  [
    "Missing timezone",
    v.createStaffLeaveSchema,
    {
      startDateTime: "2026-12-15T13:00:00",
      endDateTime: "2026-12-15T15:00:00",
    },
    false,
  ],
  [
    "Partial leave update",
    v.updateStaffLeaveSchema,
    { reason: "Personal leave" },
    true,
  ],
  ["Empty leave update", v.updateStaffLeaveSchema, {}, false],
  ["Valid weekday", v.salonHoursParamsSchema, { dayOfWeek: "7" }, true],
  ["Invalid weekday", v.salonHoursParamsSchema, { dayOfWeek: "8" }, false],
  ["Invalid staff ID", v.idParamsSchema, { id: "-1" }, false],
  [
    "Valid staff leave parameters",
    v.staffLeaveParamsSchema,
    { id: "3", leaveId: "10" },
    true,
  ],
  ["Default pagination", v.listScheduleQuerySchema, {}, true],
  [
    "Invalid pagination limit",
    v.listScheduleQuerySchema,
    { limit: "101" },
    false,
  ],
  [
    "Invalid date range",
    v.listScheduleQuerySchema,
    { from: "2026-12-31", to: "2026-12-01" },
    false,
  ],
  [
    "Unexpected field",
    v.createHolidaySchema,
    { date: "2026-12-25", isActive: true },
    false,
  ],
];

let passed = 0;

for (const [name, schema, input, expected] of tests) {
  const result = schema.safeParse(input);

  assert.equal(result.success, expected, name);

  passed++;
  console.log(`PASS: ${name}`);
}

assert.equal(
  v.setSalonHoursSchema.parse({
    openTime: "09:00",
    closeTime: "20:00",
    isClosed: false,
  }).openTime,
  "09:00:00",
);

assert.equal(
  v.createStaffLeaveSchema
    .parse({
      startDateTime: "2026-12-15T13:00:00+05:30",
      endDateTime: "2026-12-15T15:00:00+05:30",
    })
    .startDateTime.toISOString(),
  "2026-12-15T07:30:00.000Z",
);

assert.deepEqual(v.listScheduleQuerySchema.parse({}), { page: 1, limit: 10 });

console.log("\nAll transformation checks passed");
console.log(`Total schema tests passed: ${passed}/${tests.length}`);
