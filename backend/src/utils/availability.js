"use strict";

const { SLOT_INTERVAL_MINUTES } = require("../constants/schedule.constants");

const {
  isValidTime,
  timeToSeconds,
  toUTCDateTime,
  intervalsOverlap,
} = require("./time");

// Generate available appointment slots
const generateAvailableSlots = ({
  date,
  salonHours,
  staffSchedule,
  durationMinutes,
  bufferMinutes = 0,
  blockedIntervals = [],
  now = new Date(),
}) => {
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes <= 0 ||
    !Number.isInteger(bufferMinutes) ||
    bufferMinutes < 0
  ) {
    throw new RangeError("Invalid service duration or buffer");
  }

  const nowTime = now.getTime();

  if (!Number.isFinite(nowTime)) {
    throw new RangeError("Invalid current datetime");
  }

  if (
    !salonHours ||
    salonHours.isClosed ||
    !staffSchedule ||
    !staffSchedule.isWorking
  ) {
    return [];
  }

  const { openTime, closeTime } = salonHours;

  const { startTime, endTime } = staffSchedule;

  if (![openTime, closeTime, startTime, endTime].every(isValidTime)) {
    return [];
  }

  const dayStart = toUTCDateTime(date, "00:00").getTime();
  // Use the overlap of salon and staff hours.
  const workingStart =
    dayStart +
    Math.max(timeToSeconds(openTime), timeToSeconds(startTime)) * 1000;

  const workingEnd =
    dayStart +
    Math.min(timeToSeconds(closeTime), timeToSeconds(endTime)) * 1000;

  if (workingStart >= workingEnd) {
    return [];
  }

  const durationMs = durationMinutes * 60 * 1000;
  const bufferMs = bufferMinutes * 60 * 1000;
  const intervalMs = SLOT_INTERVAL_MINUTES * 60 * 1000;
  // Round up to the next slot boundary.
  const firstSlot =
    dayStart + Math.ceil((workingStart - dayStart) / intervalMs) * intervalMs;

  const blocked = blockedIntervals.map(({ startDateTime, endDateTime }) => {
    const start = startDateTime.getTime();
    const end = endDateTime.getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
      throw new RangeError("Invalid blocked interval");
    }

    return { start, end };
  });

  const slots = [];

  for (
    let start = firstSlot;
    start + durationMs + bufferMs <= workingEnd;
    start += intervalMs
  ) {
    if (start <= nowTime) {
      continue;
    }

    const end = start + durationMs;
    const occupiedUntil = end + bufferMs;
    // The buffer must also be free.
    const hasConflict = blocked.some((interval) =>
      intervalsOverlap(start, occupiedUntil, interval.start, interval.end),
    );

    if (hasConflict) {
      continue;
    }

    slots.push({
      startDateTime: new Date(start).toISOString(),
      endDateTime: new Date(end).toISOString(),
      occupiedUntil: new Date(occupiedUntil).toISOString(),
    });
  }

  return slots;
};

module.exports = {
  generateAvailableSlots,
};
