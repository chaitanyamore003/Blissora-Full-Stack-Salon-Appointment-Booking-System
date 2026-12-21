"use strict";

const { Users, Staff, Appointment } = require("../models");

const ApiError = require("../utils/ApiError");

const {
  APPOINTMENT_STATUS,
  APPOINTMENT_STATUS_TRANSITIONS,
} = require("../constants/appointment.constants");

const {
  appointmentHelpers: {
    bookingTransaction,
    buildAppointmentFilters,
    listAppointments,
    serializeAppointment,
  },
} = require("./appointment.service");

const staffAppointmentIncludes = [
  {
    model: Users,
    as: "customer",
    attributes: ["id", "name"],
  },
];

// Find and validate the authenticated staff member
const findActiveStaff = async (userId, transaction) => {
  const lockOptions = transaction
    ? {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }
    : {};

  const user = await Users.findByPk(userId, {
    attributes: ["id", "role", "isActive"],
    ...lockOptions,
  });

  if (!user || !user.isActive || user.role !== "STAFF") {
    throw new ApiError(
      403,
      "STAFF_INELIGIBLE",
      "Only active staff members can manage appointments",
    );
  }

  const staff = await Staff.findOne({
    where: {
      userId: user.id,
      isActive: true,
    },
    attributes: ["id", "userId"],
    ...lockOptions,
  });

  if (!staff) {
    throw new ApiError(
      404,
      "STAFF_NOT_FOUND",
      "Active staff profile not found",
    );
  }

  return staff;
};

// Find an appointment assigned to the staff member
const findAssignedAppointment = async (staffId, appointmentId, transaction) => {
  const appointment = await Appointment.findOne({
    where: {
      id: appointmentId,
      staffId,
    },
    // Lock updates; include customer details for reads.
    ...(transaction
      ? {
          transaction,
          lock: transaction.LOCK.UPDATE,
        }
      : {
          include: staffAppointmentIncludes,
        }),
  });

  if (!appointment) {
    throw new ApiError(404, "APPOINTMENT_NOT_FOUND", "Appointment not found");
  }

  return appointment;
};

// Validate appointment status transition
const ensureStatusChangeAllowed = (
  appointment,
  nextStatus,
  now = new Date(),
) => {
  const allowedStatuses = [
    APPOINTMENT_STATUS.COMPLETED,
    APPOINTMENT_STATUS.NO_SHOW,
  ];

  if (!allowedStatuses.includes(nextStatus)) {
    throw new ApiError(
      400,
      "INVALID_STATUS_UPDATE",
      "Appointments can only be marked as completed or no-show",
    );
  }

  const allowedTransitions =
    APPOINTMENT_STATUS_TRANSITIONS[appointment.status] || [];

  if (!allowedTransitions.includes(nextStatus)) {
    throw new ApiError(
      409,
      "INVALID_APPOINTMENT_STATUS",
      "Appointment status cannot be changed",
    );
  }

  if (now < appointment.endDateTime) {
    throw new ApiError(
      409,
      "APPOINTMENT_NOT_ENDED",
      "Appointment cannot be finalized before its scheduled ending time",
    );
  }
};

// List appointments assigned to the staff member
const listStaffAppointments = async (userId, query = {}) => {
  const staff = await findActiveStaff(userId);

  const where = {
    ...buildAppointmentFilters(query),
    staffId: staff.id,
  };

  return listAppointments(where, query, staffAppointmentIncludes);
};

// Get an assigned appointment
const getStaffAppointment = async (userId, appointmentId) => {
  const staff = await findActiveStaff(userId);

  const appointment = await findAssignedAppointment(staff.id, appointmentId);

  return serializeAppointment(appointment);
};

// Update an assigned appointment status
const updateStaffAppointmentStatus = async (userId, appointmentId, payload) => {
  const { status } = payload;

  return bookingTransaction(async (transaction) => {
    const staff = await findActiveStaff(userId, transaction);

    const appointment = await findAssignedAppointment(
      staff.id,
      appointmentId,
      transaction,
    );

    ensureStatusChangeAllowed(appointment, status);

    await appointment.update({ status }, { transaction });

    return serializeAppointment(appointment);
  });
};

module.exports = {
  listStaffAppointments,
  getStaffAppointment,
  updateStaffAppointmentStatus,

  staffAppointmentHelpers: {
    ensureStatusChangeAllowed,
  },
};
