"use strict";

const {
  Staff,
  SalonHours,
  StaffSchedule,
  Holiday,
  StaffLeave,
} = require("../models");

const { Op, Transaction, UniqueConstraintError } = require("sequelize");

const ApiError = require("../utils/ApiError");

const { toUTCDateTime, addMinutes } = require("../utils/time");

const sequelize = Staff.sequelize;

const SALON_HOURS_ATTRIBUTES = [
  "dayOfWeek",
  "openTime",
  "closeTime",
  "isClosed",
];

const STAFF_SCHEDULE_ATTRIBUTES = [
  "dayOfWeek",
  "startTime",
  "endTime",
  "isWorking",
];

// Start a managed transaction
const scheduleTransaction = (callback) =>
  sequelize.transaction(
    {
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    },
    callback,
  );

// Find an existing staff member
const findStaff = async (id, transaction) => {
  const staff = await Staff.findByPk(id, {
    attributes: ["id"],
    ...(transaction && {
      transaction,
      lock: transaction.LOCK.UPDATE,
    }),
  });

  if (!staff) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
  }

  return staff;
};

// Build a complete weekly schedule
const buildWeek = (records, defaults) => {
  const byDay = new Map(
    records.map((record) => [
      Number(record.dayOfWeek),
      record.get({ plain: true }),
    ]),
  );

  return Array.from({ length: 7 }, (_, index) => {
    const dayOfWeek = index + 1;

    return (
      byDay.get(dayOfWeek) || {
        dayOfWeek,
        ...defaults,
      }
    );
  });
};

// Build pagination metadata
const buildPagination = (count, page, limit) => ({
  total: count,
  page,
  limit,
  totalPages: Math.ceil(count / limit),
});

// Handle duplicate holiday dates
const handleHolidayConflict = (err) => {
  if (err instanceof UniqueConstraintError) {
    throw new ApiError(
      409,
      "HOLIDAY_ALREADY_EXISTS",
      "A holiday already exists for this date",
    );
  }

  throw err;
};

// Find a holiday by ID
const findHoliday = async (id, transaction) => {
  const holiday = await Holiday.findByPk(id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!holiday) {
    throw new ApiError(404, "HOLIDAY_NOT_FOUND", "Holiday not found");
  }

  return holiday;
};

// Find a leave belonging to staff
const findStaffLeave = async (staffId, leaveId, transaction) => {
  const leave = await StaffLeave.findOne({
    where: {
      id: leaveId,
      staffId,
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!leave) {
    throw new ApiError(404, "STAFF_LEAVE_NOT_FOUND", "Staff leave not found");
  }

  return leave;
};

// Validate the final leave interval
const ensureValidLeaveInterval = (start, end) => {
  if (!(start < end)) {
    throw new ApiError(
      400,
      "INVALID_LEAVE_INTERVAL",
      "End datetime must be after start datetime",
    );
  }
};

// Get weekly salon operating hours
const getSalonHours = async () => {
  const hours = await SalonHours.findAll({
    attributes: SALON_HOURS_ATTRIBUTES,
    order: [["dayOfWeek", "ASC"]],
  });

  return buildWeek(hours, {
    openTime: null,
    closeTime: null,
    isClosed: true,
  });
};

// Create or update salon hours
const setSalonHours = async (dayOfWeek, payload) =>
  scheduleTransaction(async (transaction) => {
    await SalonHours.upsert(
      {
        dayOfWeek,
        ...payload,
      },
      { transaction },
    );

    const hours = await SalonHours.findOne({
      attributes: SALON_HOURS_ATTRIBUTES,
      where: { dayOfWeek },
      transaction,
    });

    return hours.get({ plain: true });
  });

// Get weekly staff schedules
const getStaffSchedules = async (id) => {
  const staff = await findStaff(id);

  const schedules = await StaffSchedule.findAll({
    attributes: STAFF_SCHEDULE_ATTRIBUTES,
    where: { staffId: staff.id },
    order: [["dayOfWeek", "ASC"]],
  });

  return {
    staffId: staff.id,
    schedules: buildWeek(schedules, {
      startTime: null,
      endTime: null,
      isWorking: false,
    }),
  };
};

// Create or update a staff schedule
const setStaffSchedule = async (id, dayOfWeek, payload) =>
  scheduleTransaction(async (transaction) => {
    const staff = await findStaff(id, transaction);

    await StaffSchedule.upsert(
      {
        staffId: staff.id,
        dayOfWeek,
        ...payload,
      },
      { transaction },
    );

    const schedule = await StaffSchedule.findOne({
      attributes: STAFF_SCHEDULE_ATTRIBUTES,
      where: {
        staffId: staff.id,
        dayOfWeek,
      },
      transaction,
    });

    return {
      staffId: staff.id,
      ...schedule.get({ plain: true }),
    };
  });

// List holidays with date filters
const listHolidays = async (payload) => {
  const { page, limit, from, to } = payload;

  const where = {};

  if (from || to) {
    where.date = {};

    if (from) {
      where.date[Op.gte] = from;
    }

    if (to) {
      where.date[Op.lte] = to;
    }
  }

  const { count, rows } = await Holiday.findAndCountAll({
    where,
    limit,
    offset: (page - 1) * limit,
    order: [
      ["date", "ASC"],
      ["id", "ASC"],
    ],
  });

  return {
    holidays: rows,
    pagination: buildPagination(count, page, limit),
  };
};

// Create a salon holiday
const createHoliday = async (payload) => {
  try {
    return await Holiday.create(payload);
  } catch (err) {
    handleHolidayConflict(err);
  }
};

// Update an existing holiday
const updateHoliday = async (id, payload) => {
  try {
    return await scheduleTransaction(async (transaction) => {
      const holiday = await findHoliday(id, transaction);

      await holiday.update(payload, { transaction });

      return holiday;
    });
  } catch (err) {
    handleHolidayConflict(err);
  }
};

// Delete a salon holiday
const deleteHoliday = async (id) =>
  scheduleTransaction(async (transaction) => {
    const holiday = await findHoliday(id, transaction);

    await holiday.destroy({ transaction });

    return {
      id: holiday.id,
      deleted: true,
    };
  });

// List staff leaves with date filters
const listStaffLeaves = async (id, payload) => {
  const staff = await findStaff(id);

  const { page, limit, from, to } = payload;

  const where = {
    staffId: staff.id,
  };

  if (from && from !== "1000-01-01") {
    where.endDateTime = {
      [Op.gt]: toUTCDateTime(from, "00:00"),
    };
  }

  if (to) {
    const endExclusive = addMinutes(toUTCDateTime(to, "23:59"), 1);

    where.startDateTime = {
      [Op.lt]: endExclusive,
    };
  }

  const { count, rows } = await StaffLeave.findAndCountAll({
    where,
    limit,
    offset: (page - 1) * limit,
    order: [
      ["startDateTime", "ASC"],
      ["id", "ASC"],
    ],
  });

  return {
    staffId: staff.id,
    leaves: rows,
    pagination: buildPagination(count, page, limit),
  };
};

// Create a staff leave
const createStaffLeave = async (id, payload) =>
  scheduleTransaction(async (transaction) => {
    const staff = await findStaff(id, transaction);

    ensureValidLeaveInterval(payload.startDateTime, payload.endDateTime);

    return await StaffLeave.create(
      {
        staffId: staff.id,
        ...payload,
      },
      { transaction },
    );
  });

// Update an existing staff leave
const updateStaffLeave = async (id, leaveId, payload) =>
  scheduleTransaction(async (transaction) => {
    const staff = await findStaff(id, transaction);

    const leave = await findStaffLeave(staff.id, leaveId, transaction);

    const start = payload.startDateTime ?? leave.startDateTime;

    const end = payload.endDateTime ?? leave.endDateTime;

    ensureValidLeaveInterval(start, end);

    await leave.update(payload, { transaction });

    return leave;
  });

// Delete an existing staff leave
const deleteStaffLeave = async (id, leaveId) =>
  scheduleTransaction(async (transaction) => {
    const staff = await findStaff(id, transaction);

    const leave = await findStaffLeave(staff.id, leaveId, transaction);

    await leave.destroy({ transaction });

    return {
      id: leave.id,
      staffId: staff.id,
      deleted: true,
    };
  });

module.exports = {
  getSalonHours,
  setSalonHours,
  getStaffSchedules,
  setStaffSchedule,
  listHolidays,
  createHoliday,
  updateHoliday,
  deleteHoliday,
  listStaffLeaves,
  createStaffLeave,
  updateStaffLeave,
  deleteStaffLeave,
};
