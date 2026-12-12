"use strict";

const { Users, Staff, Appointment } = require("../models");

const ApiError = require("../utils/ApiError");

const { APPOINTMENT_STATUS } = require("../constants/appointment.constants");

const {
  appointmentHelpers: {
    bookingTransaction,
    buildAppointmentFilters,
    listAppointments,
    serializeAppointment,
    ensureBookingDate,
    lockBookingParticipants,
    lockBookingService,
    findAvailableSlot,
    ensureNoAppointmentConflict,
  },
} = require("./appointment.service");

const {
  staffAppointmentHelpers: { ensureStatusChangeAllowed },
} = require("./staffAppointment.service");

const adminAppointmentIncludes = [
  {
    model: Users,
    as: "customer",
    attributes: ["id", "name"],
  },
  {
    model: Staff,
    as: "staff",
    attributes: ["id"],
    include: [
      {
        model: Users,
        as: "user",
        attributes: ["id", "name"],
      },
    ],
  },
];

// Validate the authenticated administrator
const findActiveAdmin = async (userId, transaction) => {
  const admin = await Users.findByPk(userId, {
    attributes: ["id", "role", "isActive"],

    ...(transaction && {
      transaction,
      lock: transaction.LOCK.UPDATE,
    }),
  });

  if (!admin || !admin.isActive || admin.role !== "ADMIN") {
    throw new ApiError(
      403,
      "ADMIN_REQUIRED",
      "Only active administrators can manage all appointments",
    );
  }

  return admin;
};

// Find an appointment by ID
const findAdminAppointment = async (
  appointmentId,
  transaction,
  lock = false,
) => {
  const appointment = await Appointment.findByPk(
    appointmentId,
    transaction
      ? {
          transaction,
          ...(lock && {
            lock: transaction.LOCK.UPDATE,
          }),
        }
      : {
          include: adminAppointmentIncludes,
        },
  );

  if (!appointment) {
    throw new ApiError(404, "APPOINTMENT_NOT_FOUND", "Appointment not found");
  }

  return appointment;
};

// Lock appointment participants and booking record
const lockAdminAppointment = async (
  appointmentId,
  transaction,
  forReschedule = false,
) => {
  const reference = await findAdminAppointment(appointmentId, transaction);

  if (forReschedule) {
    const { staff } = await lockBookingParticipants(
      reference.customerId,
      reference.staffId,
      transaction,
    );

    await lockBookingService(reference.serviceId, staff, transaction);
  } else {
    const customer = await Users.findByPk(reference.customerId, {
      attributes: ["id"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    const staff = await Staff.findByPk(reference.staffId, {
      attributes: ["id"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!customer || !staff) {
      throw new ApiError(
        409,
        "APPOINTMENT_REFERENCE_INVALID",
        "Appointment participant records are unavailable",
      );
    }
  }

  return findAdminAppointment(appointmentId, transaction, true);
};

// Validate upcoming confirmed appointments
const ensureUpcomingConfirmed = (appointment, now = new Date()) => {
  if (appointment.status !== APPOINTMENT_STATUS.CONFIRMED) {
    throw new ApiError(
      409,
      "INVALID_APPOINTMENT_STATUS",
      "Only confirmed appointments can be modified",
    );
  }

  if (appointment.startDateTime <= now) {
    throw new ApiError(
      409,
      "APPOINTMENT_ALREADY_STARTED",
      "Appointments that have already started cannot be modified",
    );
  }
};

// List all appointments with admin filters
const listAdminAppointments = async (adminId, query = {}) => {
  await findActiveAdmin(adminId);

  const where = buildAppointmentFilters(query);

  const { customerId, staffId, serviceId } = query;

  if (customerId !== undefined) {
    where.customerId = customerId;
  }

  if (staffId !== undefined) {
    where.staffId = staffId;
  }

  if (serviceId !== undefined) {
    where.serviceId = serviceId;
  }

  return listAppointments(where, query, adminAppointmentIncludes);
};

// Get any appointment details
const getAdminAppointment = async (adminId, appointmentId) => {
  await findActiveAdmin(adminId);

  const appointment = await findAdminAppointment(appointmentId);

  return serializeAppointment(appointment);
};

// Cancel an upcoming appointment
const cancelAdminAppointment = async (adminId, appointmentId, payload = {}) => {
  return bookingTransaction(async (transaction) => {
    await findActiveAdmin(adminId, transaction);

    const appointment = await lockAdminAppointment(appointmentId, transaction);

    const now = new Date();

    ensureUpcomingConfirmed(appointment, now);

    await appointment.update(
      {
        status: APPOINTMENT_STATUS.CANCELLED,
        cancellationReason: payload.cancellationReason ?? null,
        cancelledAt: now,
      },
      { transaction },
    );

    return serializeAppointment(appointment);
  });
};

// Reschedule an upcoming appointment
const rescheduleAdminAppointment = async (adminId, appointmentId, payload) => {
  const { startDateTime } = payload;

  return bookingTransaction(async (transaction) => {
    await findActiveAdmin(adminId, transaction);

    const date = ensureBookingDate(startDateTime);

    const appointment = await lockAdminAppointment(
      appointmentId,
      transaction,
      true,
    );

    ensureUpcomingConfirmed(appointment);

    if (appointment.startDateTime.getTime() === startDateTime.getTime()) {
      throw new ApiError(
        400,
        "APPOINTMENT_TIME_UNCHANGED",
        "Select a different appointment time",
      );
    }

    const slot = await findAvailableSlot({
      date,
      staffId: appointment.staffId,
      startDateTime,
      durationMinutes: appointment.durationMinutes,
      bufferMinutes: appointment.bufferMinutes,
      transaction,
    });

    await ensureNoAppointmentConflict({
      customerId: appointment.customerId,
      staffId: appointment.staffId,
      ...slot,
      excludeAppointmentId: appointment.id,
      transaction,
    });

    const now = new Date();

    ensureBookingDate(slot.startDateTime, now);

    ensureUpcomingConfirmed(appointment, now);

    await appointment.update(
      {
        ...slot,
        rescheduledAt: now,
        reminderSent: false,
      },
      { transaction },
    );

    return serializeAppointment(appointment);
  });
};

// Finalize an appointment status
const updateAdminAppointmentStatus = async (
  adminId,
  appointmentId,
  payload,
) => {
  const { status } = payload;

  return bookingTransaction(async (transaction) => {
    await findActiveAdmin(adminId, transaction);

    const appointment = await lockAdminAppointment(appointmentId, transaction);

    ensureStatusChangeAllowed(appointment, status);

    await appointment.update({ status }, { transaction });

    return serializeAppointment(appointment);
  });
};

module.exports = {
  listAdminAppointments,
  getAdminAppointment,
  cancelAdminAppointment,
  rescheduleAdminAppointment,
  updateAdminAppointmentStatus,
};
