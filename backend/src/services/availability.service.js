"use strict";

const {
  Users,
  Staff,
  Service,
  SalonHours,
  StaffSchedule,
  Holiday,
  StaffLeave,
  Appointment,
} = require("../models");

const { Op } = require("sequelize");

const ApiError = require("../utils/ApiError");

const {
  SALON_TIMEZONE,
  SLOT_INTERVAL_MINUTES,
} = require("../constants/schedule.constants");

const {
  BLOCKING_APPOINTMENT_STATUSES,
  MAX_ADVANCE_BOOKING_DAYS,
} = require("../constants/appointment.constants");

const {
  isValidDate,
  getDayOfWeek,
  getSalonDate,
  toUTCDateTime,
  addMinutes,
} = require("../utils/time");

const { generateAvailableSlots } = require("../utils/availability");

// Validate availability search date
const ensureAvailabilityDate = (date, now) => {
  if (!isValidDate(date)) {
    throw new ApiError(400, "INVALID_DATE", "Invalid appointment date");
  }

  const today = getSalonDate(now);

  if (date < today) {
    throw new ApiError(
      400,
      "PAST_DATE_NOT_ALLOWED",
      "Cannot search availability for a past date",
    );
  }

  const maxDate = getSalonDate(
    addMinutes(toUTCDateTime(today, "00:00"), MAX_ADVANCE_BOOKING_DAYS * 1440),
  );

  if (date > maxDate) {
    throw new ApiError(
      400,
      "BOOKING_LIMIT_EXCEEDED",
      `Appointments can be booked up to ${MAX_ADVANCE_BOOKING_DAYS} days in advance`,
    );
  }
};

// Find an active service
const findActiveService = async (id) => {
  const service = await Service.findOne({
    where: {
      id,
      isActive: true,
    },
    attributes: ["id", "name", "durationMinutes", "bufferMinutes"],
  });

  if (!service) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  return service;
};

// Find eligible staff for a service
const findEligibleStaff = async (serviceId, staffId) => {
  const where = {
    isActive: true,
  };

  if (staffId !== undefined) {
    where.id = staffId;
  }

  const staff = await Staff.findAll({
    attributes: ["id"],
    where,
    include: [
      {
        model: Users,
        as: "user",
        attributes: ["name"],
        where: {
          isActive: true,
          role: "STAFF",
        },
        required: true,
      },
      {
        model: Service,
        as: "services",
        attributes: ["id"],
        where: {
          id: serviceId,
          isActive: true,
        },
        through: {
          attributes: [],
        },
        required: staffId === undefined,
      },
    ],
    order: [
      [{ model: Users, as: "user" }, "name", "ASC"],
      ["id", "ASC"],
    ],
  });

  if (staffId !== undefined && staff.length === 0) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
  }

  return staff.filter((member) => member.services.length > 0);
};

// Fetch staff schedules for a weekday
const findStaffSchedules = async (staffIds, dayOfWeek) => {
  const schedules = await StaffSchedule.findAll({
    where: {
      staffId: {
        [Op.in]: staffIds,
      },
      dayOfWeek,
    },
    attributes: ["staffId", "startTime", "endTime", "isWorking"],
  });

  return new Map(
    schedules.map((schedule) => [String(schedule.staffId), schedule]),
  );
};

// Group blocked intervals by staff
const groupBlockedIntervals = (records, endField) => {
  const intervalsByStaff = new Map();

  for (const record of records) {
    const key = String(record.staffId);

    if (!intervalsByStaff.has(key)) {
      intervalsByStaff.set(key, []);
    }

    intervalsByStaff.get(key).push({
      startDateTime: record.startDateTime,
      endDateTime: record[endField],
    });
  }

  return intervalsByStaff;
};

// Fetch leaves overlapping the selected date
const findStaffLeaves = async (staffIds, dayStart, dayEnd) => {
  const leaves = await StaffLeave.findAll({
    where: {
      staffId: {
        [Op.in]: staffIds,
      },
      startDateTime: {
        [Op.lt]: dayEnd,
      },
      endDateTime: {
        [Op.gt]: dayStart,
      },
    },
    attributes: ["staffId", "startDateTime", "endDateTime"],
  });

  return groupBlockedIntervals(leaves, "endDateTime");
};

// Fetch appointments overlapping the selected date
const findStaffAppointments = async (staffIds, dayStart, dayEnd) => {
  const appointments = await Appointment.findAll({
    where: {
      staffId: {
        [Op.in]: staffIds,
      },

      status: {
        [Op.in]: BLOCKING_APPOINTMENT_STATUSES,
      },

      startDateTime: {
        [Op.lt]: dayEnd,
      },

      occupiedUntil: {
        [Op.gt]: dayStart,
      },
    },

    attributes: ["staffId", "startDateTime", "occupiedUntil"],
  });

  return groupBlockedIntervals(appointments, "occupiedUntil");
};

// Calculate service availability
const getAvailability = async (payload, now = new Date()) => {
  const { date, serviceId, staffId } = payload;

  ensureAvailabilityDate(date, now);

  const service = await findActiveService(serviceId);

  const dayOfWeek = getDayOfWeek(date);

  const [staffMembers, salonHours, holiday] = await Promise.all([
    findEligibleStaff(service.id, staffId),

    SalonHours.findOne({
      where: { dayOfWeek },
      attributes: ["openTime", "closeTime", "isClosed"],
    }),

    Holiday.findOne({
      where: { date },
      attributes: ["id"],
    }),
  ]);

  const closureReason = holiday
    ? "HOLIDAY"
    : !salonHours || salonHours.isClosed
      ? "SALON_CLOSED"
      : null;

  const result = {
    date,
    timezone: SALON_TIMEZONE,
    slotIntervalMinutes: SLOT_INTERVAL_MINUTES,

    service: {
      id: service.id,
      name: service.name,
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes,
    },

    closureReason,
    staff: [],
  };

  if (staffMembers.length === 0) {
    return result;
  }

  if (closureReason) {
    result.staff = staffMembers.map((member) => ({
      staffId: member.id,
      name: member.user.name,
      slots: [],
    }));

    return result;
  }

  const staffIds = staffMembers.map((member) => member.id);

  const dayStart = toUTCDateTime(date, "00:00");
  const dayEnd = addMinutes(dayStart, 1440);

  const [schedulesByStaff, leavesByStaff, appointmentsByStaff] =
    await Promise.all([
      findStaffSchedules(staffIds, dayOfWeek),

      findStaffLeaves(staffIds, dayStart, dayEnd),

      findStaffAppointments(staffIds, dayStart, dayEnd),
    ]);

  result.staff = staffMembers.map((member) => {
    const key = String(member.id);

    // Exclude leave and booked time.
    const blockedIntervals = [
      ...(leavesByStaff.get(key) || []),
      ...(appointmentsByStaff.get(key) || []),
    ];

    const slots = generateAvailableSlots({
      date,
      salonHours,
      staffSchedule: schedulesByStaff.get(key),
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes,
      blockedIntervals,
      now,
    });

    return {
      staffId: member.id,
      name: member.user.name,
      slots,
    };
  });

  return result;
};

module.exports = {
  getAvailability,
};
