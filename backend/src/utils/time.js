"use strict";

const {
  SALON_TIMEZONE,
  SALON_UTC_OFFSET,
} = require("../constants/schedule.constants");

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

const DATETIME_PATTERN =
  /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.0{1,3})?(?:Z|[+-](?:0\d|1[0-3]):[0-5]\d|[+-]14:00)$/;

// Validate a calendar date
const isValidDate = (value) => {
  if (
    typeof value !== "string" ||
    value.length !== 10 ||
    !DATE_PATTERN.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() >= 1000 &&
    date.toISOString().slice(0, 10) === value
  );
};

// Validate a time string
const isValidTime = (value) => {
  return (
    typeof value === "string" &&
    value === value.trim() &&
    TIME_PATTERN.test(value)
  );
};

// Normalize time to HH:mm:ss
const normalizeTime = (value) => {
  if (!isValidTime(value)) {
    throw new RangeError("Invalid time format");
  }

  return value.length === 5 ? `${value}:00` : value;
};

// Convert time into seconds
const timeToSeconds = (value) => {
  const [hours, minutes, seconds] = normalizeTime(value).split(":").map(Number);

  return hours * 3600 + minutes * 60 + seconds;
};

// Validate datetime with timezone
const isValidDateTime = (value) => {
  if (typeof value !== "string" || value !== value.trim()) {
    return false;
  }

  const match = DATETIME_PATTERN.exec(value);

  if (!match || !isValidDate(match[1])) {
    return false;
  }

  const date = new Date(value);

  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() >= 1000 &&
    date.getUTCFullYear() <= 9999
  );
};

// Get ISO weekday number
const getDayOfWeek = (date) => {
  if (!isValidDate(date)) {
    throw new RangeError("Invalid date");
  }

  const day = new Date(`${date}T00:00:00Z`).getUTCDay();

  return day === 0 ? 7 : day;
};

// Get current salon-local date
const getSalonDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: SALON_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// Convert salon-local date and time to UTC
const toUTCDateTime = (date, time) => {
  if (!isValidDate(date)) {
    throw new RangeError("Invalid date");
  }

  const value = `${date}T${normalizeTime(time)}${SALON_UTC_OFFSET}`;

  if (!isValidDateTime(value)) {
    throw new RangeError("Invalid datetime");
  }

  return new Date(value);
};

// Add minutes to a datetime
const addMinutes = (date, minutes) => {
  return new Date(date.getTime() + minutes * 60 * 1000);
};

// Check whether two intervals overlap
const intervalsOverlap = (startA, endA, startB, endB) => {
  return startA < endA && startB < endB && startA < endB && endA > startB;
};

module.exports = {
  isValidDate,
  isValidTime,
  normalizeTime,
  timeToSeconds,
  isValidDateTime,
  getDayOfWeek,
  getSalonDate,
  toUTCDateTime,
  addMinutes,
  intervalsOverlap,
};
