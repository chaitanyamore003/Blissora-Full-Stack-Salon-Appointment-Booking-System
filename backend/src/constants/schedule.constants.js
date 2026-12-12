"use strict";

const SALON_TIMEZONE = "Asia/Kolkata";

const SALON_UTC_OFFSET = "+05:30";

const SLOT_INTERVAL_MINUTES = 15;

const DAYS_OF_WEEK = Object.freeze({
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
});

module.exports = {
  SALON_TIMEZONE,
  SALON_UTC_OFFSET,
  SLOT_INTERVAL_MINUTES,
  DAYS_OF_WEEK,
};
