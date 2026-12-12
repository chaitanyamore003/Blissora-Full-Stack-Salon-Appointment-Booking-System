export const SALON_TIMEZONE = "Asia/Kolkata";
export const MAX_ADVANCE_BOOKING_DAYS = 60;
export const PAYMENT_EXPIRY_MINUTES = 15;

const datePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: SALON_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: SALON_TIMEZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: SALON_TIMEZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

// Safely parse dates and timestamps.
function parseDate(value) {
  if (
    !(value instanceof Date) &&
    typeof value !== "string" &&
    typeof value !== "number"
  ) {
    return null;
  }

  if (typeof value === "string" && !value.trim()) {
    return null;
  }

  const date = new Date(value);

  return Number.isFinite(date.getTime()) ? date : null;
}

// Support numeric values returned as strings by Sequelize.
function parseNumber(value) {
  if (typeof value !== "number" && typeof value !== "string") {
    return null;
  }

  if (typeof value === "string" && !value.trim()) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

// Validate a calendar date in YYYY-MM-DD format.
export function isValidDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = parseDate(`${value}T00:00:00Z`);

  return Boolean(date && date.toISOString().slice(0, 10) === value);
}

// Return a calendar date according to the salon timezone.
export function getSalonDate(value = new Date()) {
  const date = parseDate(value);

  if (!date) return "";

  const parts = Object.fromEntries(
    datePartsFormatter
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

// Add calendar days without depending on browser timezone.
export function addBookingDays(dateString, days) {
  if (!isValidDateString(dateString) || !Number.isSafeInteger(days)) {
    return "";
  }

  const date = new Date(`${dateString}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() + days);

  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : "";
}

// Return the allowed booking date range.
export function getBookingDateRange(now = new Date()) {
  const minDate = getSalonDate(now);

  return {
    minDate,
    maxDate: addBookingDays(minDate, MAX_ADVANCE_BOOKING_DAYS),
  };
}

// Check whether a date falls within the booking window.
export function isBookingDateAllowed(dateString, now = new Date()) {
  if (!isValidDateString(dateString)) return false;

  const { minDate, maxDate } = getBookingDateRange(now);

  return (
    Boolean(minDate && maxDate) &&
    dateString >= minDate &&
    dateString <= maxDate
  );
}

// Format a calendar date or appointment timestamp.
export function formatBookingDate(value) {
  const calendarDate =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

  if (calendarDate && !isValidDateString(value)) {
    return "—";
  }

  const date = calendarDate
    ? parseDate(`${value}T00:00:00+05:30`)
    : parseDate(value);

  return date ? dateFormatter.format(date) : "—";
}

// Format an appointment time in IST.
export function formatSlotTime(value) {
  const date = parseDate(value);

  return date ? timeFormatter.format(date).toUpperCase() : "—";
}

// Format the appointment start and end times.
export function formatSlotRange(startDateTime, endDateTime) {
  const start = parseDate(startDateTime);
  const end = parseDate(endDateTime);

  if (!start || !end || end <= start) {
    return "—";
  }

  return `${formatSlotTime(start)} – ${formatSlotTime(end)}`;
}

// Format a complete appointment date and time.
export function formatAppointmentDateTime(value) {
  const date = parseDate(value);

  if (!date) return "—";

  return `${formatBookingDate(date)}, ${formatSlotTime(date)}`;
}

// Format INR amounts, including Sequelize decimal strings.
export function formatPrice(value) {
  const amount = parseNumber(value);

  return amount !== null && amount >= 0
    ? currencyFormatter.format(amount)
    : "—";
}

// Format treatment duration.
export function formatDuration(value) {
  const minutes = parseNumber(value);

  if (!Number.isSafeInteger(minutes) || minutes < 0) {
    return "—";
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) return `${remaining} min`;

  return remaining ? `${hours} hr ${remaining} min` : `${hours} hr`;
}

// A pending reservation expires after 15 minutes,
// or at the appointment start time, whichever comes first.
export function getReservationExpiry(appointment) {
  const createdAt = parseDate(appointment?.createdAt);
  const startsAt = parseDate(appointment?.startDateTime);

  if (!createdAt || !startsAt) {
    return null;
  }

  return Math.min(
    createdAt.getTime() + PAYMENT_EXPIRY_MINUTES * 60 * 1000,
    startsAt.getTime(),
  );
}

// Client-side expiry estimate.
// The backend remains the final authority.
export function isReservationExpired(appointment, now = Date.now()) {
  if (!appointment) return false;

  if (appointment.status === "EXPIRED") {
    return true;
  }

  if (appointment.status !== "PENDING_PAYMENT") {
    return false;
  }

  if (appointment.payment?.status === "EXPIRED") {
    return true;
  }

  const currentTime = parseDate(now);

  if (!currentTime) return false;

  const expiry = getReservationExpiry(appointment);
  const startsAt = parseDate(appointment.startDateTime);

  return (
    (expiry !== null && currentTime.getTime() >= expiry) ||
    (startsAt !== null && currentTime.getTime() >= startsAt.getTime())
  );
}

// Format remaining reservation time as MM:SS.
export function formatCountdown(expiry, now = Date.now()) {
  const currentTime = parseDate(now);

  if (!Number.isFinite(expiry) || !currentTime) {
    return "—";
  }

  const seconds = Math.max(
    0,
    Math.ceil((expiry - currentTime.getTime()) / 1000),
  );

  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(
    2,
    "0",
  )}`;
}
