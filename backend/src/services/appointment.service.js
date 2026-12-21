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
  Payment,
} = require("../models");

const { createRazorpayOrder } = require("./razorpay.service");
const { Op, Transaction, QueryTypes } = require("sequelize");

const ApiError = require("../utils/ApiError");

const {
  APPOINTMENT_STATUS,
  BLOCKING_APPOINTMENT_STATUSES,
  MAX_ADVANCE_BOOKING_DAYS,
  CANCELLATION_NOTICE_MINUTES,
  RESCHEDULING_NOTICE_MINUTES,
} = require("../constants/appointment.constants");

const { SLOT_INTERVAL_MINUTES } = require("../constants/schedule.constants");

const {
  getSalonDate,
  getDayOfWeek,
  toUTCDateTime,
  addMinutes,
} = require("../utils/time");

const { generateAvailableSlots } = require("../utils/availability");

const sequelize = Appointment.sequelize;

const appointmentReadIncludes = [
  {
    model: Staff,
    as: "staff",
    attributes: ["id"],
    include: [
      {
        model: Users,
        as: "user",
        attributes: ["name"],
      },
    ],
  },
  {
    model: Payment,
    as: "payment",
    attributes: [
      "id",
      "razorpayOrderId",
      "amountPaise",
      "currency",
      "status",
      "paidAt",
    ],
    required: false,
  },
];

// Start a managed booking transaction
const bookingTransaction = async (callback) => {
  try {
    return await sequelize.transaction(
      {
        isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
      },
      async (transaction) => {
        // Require pessimistic transactions so booking locks work.
        const [config] = await sequelize.query(
          "SELECT @@session.tidb_txn_mode AS mode",
          {
            type: QueryTypes.SELECT,
            transaction,
          },
        );

        if (config?.mode !== "pessimistic") {
          throw new ApiError(
            503,
            "BOOKING_TEMPORARILY_UNAVAILABLE",
            "Booking transaction configuration is unavailable",
          );
        }

        return await callback(transaction);
      },
    );
  } catch (err) {
    const errno = Number(err.original?.errno ?? err.parent?.errno);

    // Turn lock timeouts and deadlocks into a retryable conflict.
    if ([1205, 1213].includes(errno)) {
      throw new ApiError(
        409,
        "BOOKING_CONFLICT_RETRY",
        "Concurrent booking conflict. Please try again",
      );
    }

    throw err;
  }
};

// Validate appointment date and booking policies
const ensureBookingDate = (startDateTime, now = new Date()) => {
  if (
    !(startDateTime instanceof Date) ||
    !Number.isFinite(startDateTime.getTime())
  ) {
    throw new ApiError(
      400,
      "INVALID_APPOINTMENT_DATE",
      "Invalid appointment datetime",
    );
  }

  if (startDateTime <= now) {
    throw new ApiError(
      400,
      "PAST_APPOINTMENT_NOT_ALLOWED",
      "Appointment must start in the future",
    );
  }

  const date = getSalonDate(startDateTime);
  const today = getSalonDate(now);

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

  const dayStart = toUTCDateTime(date, "00:00");

  const intervalMs = SLOT_INTERVAL_MINUTES * 60 * 1000;

  if ((startDateTime.getTime() - dayStart.getTime()) % intervalMs !== 0) {
    throw new ApiError(
      400,
      "INVALID_SLOT_INTERVAL",
      `Appointment must start on a ${SLOT_INTERVAL_MINUTES}-minute interval`,
    );
  }

  return date;
};

// Validate customer eligibility
const ensureActiveCustomer = (customer) => {
  if (!customer) {
    throw new ApiError(404, "CUSTOMER_NOT_FOUND", "Customer not found");
  }

  if (!customer.isActive || customer.role !== "CUSTOMER") {
    throw new ApiError(
      403,
      "CUSTOMER_INELIGIBLE",
      "Only active customers can manage appointments",
    );
  }

  return customer;
};

// Find and optionally lock a customer
const findActiveCustomer = async (customerId, transaction) => {
  const customer = await Users.findByPk(customerId, {
    attributes: ["id", "role", "isActive"],
    ...(transaction && {
      transaction,
      lock: transaction.LOCK.UPDATE,
    }),
  });

  return ensureActiveCustomer(customer);
};

// Lock and validate customer and staff
const lockBookingParticipants = async (customerId, staffId, transaction) => {
  const reference = await Staff.findByPk(staffId, {
    attributes: ["id", "userId"],
    transaction,
  });

  if (!reference) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
  }

  const userIds = [
    ...new Set([String(customerId), String(reference.userId)]),
  ].sort();

  const users = new Map();

  for (const userId of userIds) {
    const user = await Users.findByPk(userId, {
      attributes: ["id", "role", "isActive"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    users.set(userId, user);
  }

  const customer = ensureActiveCustomer(users.get(String(customerId)));

  const staffUser = users.get(String(reference.userId));

  const staff = await Staff.findByPk(staffId, {
    attributes: ["id", "userId", "isActive"],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (
    !staff ||
    !staff.isActive ||
    !staffUser ||
    !staffUser.isActive ||
    staffUser.role !== "STAFF" ||
    String(staff.userId) !== String(reference.userId)
  ) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
  }

  return { customer, staff };
};

// Lock and validate the selected service
const lockBookingService = async (serviceId, staff, transaction) => {
  const service = await Service.findByPk(serviceId, {
    attributes: [
      "id",
      "name",
      "price",
      "durationMinutes",
      "bufferMinutes",
      "isActive",
    ],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!service || !service.isActive) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  const assignedServices = await staff.getServices({
    attributes: ["id"],
    where: {
      id: service.id,
      isActive: true,
    },
    joinTableAttributes: [],
    transaction,
  });

  if (assignedServices.length === 0) {
    throw new ApiError(
      409,
      "SERVICE_NOT_ASSIGNED",
      "Staff member does not offer this service",
    );
  }

  return service;
};

// Revalidate the requested appointment slot
const findAvailableSlot = async ({
  date,
  staffId,
  startDateTime,
  durationMinutes,
  bufferMinutes,
  transaction,
}) => {
  const dayOfWeek = getDayOfWeek(date);

  const dayStart = toUTCDateTime(date, "00:00");
  const dayEnd = addMinutes(dayStart, 1440);

  const salonHours = await SalonHours.findOne({
    where: { dayOfWeek },
    attributes: ["openTime", "closeTime", "isClosed"],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  const holiday = await Holiday.findOne({
    where: { date },
    attributes: ["id"],
    transaction,
  });

  if (holiday) {
    throw new ApiError(
      409,
      "SALON_HOLIDAY",
      "Salon is closed on the selected date",
    );
  }

  if (!salonHours || salonHours.isClosed) {
    throw new ApiError(
      409,
      "SALON_CLOSED",
      "Salon is closed on the selected day",
    );
  }

  const staffSchedule = await StaffSchedule.findOne({
    where: {
      staffId,
      dayOfWeek,
    },
    attributes: ["startTime", "endTime", "isWorking"],
    transaction,
  });

  const leaves = await StaffLeave.findAll({
    where: {
      staffId,
      startDateTime: {
        [Op.lt]: dayEnd,
      },
      endDateTime: {
        [Op.gt]: dayStart,
      },
    },
    attributes: ["startDateTime", "endDateTime"],
    transaction,
  });

  const blockedIntervals = leaves.map((leave) => ({
    startDateTime: leave.startDateTime,
    endDateTime: leave.endDateTime,
  }));

  const slots = generateAvailableSlots({
    date,
    salonHours,
    staffSchedule,
    durationMinutes,
    bufferMinutes,
    blockedIntervals,
    now: new Date(),
  });

  const requestedStart = startDateTime.toISOString();

  const slot = slots.find((item) => item.startDateTime === requestedStart);

  if (!slot) {
    throw new ApiError(
      409,
      "SLOT_UNAVAILABLE",
      "The requested appointment slot is unavailable",
    );
  }

  return {
    startDateTime: new Date(slot.startDateTime),
    endDateTime: new Date(slot.endDateTime),
    occupiedUntil: new Date(slot.occupiedUntil),
  };
};

// Prevent overlapping staff and customer appointments
const ensureNoAppointmentConflict = async ({
  customerId,
  staffId,
  startDateTime,
  endDateTime,
  occupiedUntil,
  excludeAppointmentId,
  transaction,
}) => {
  const commonWhere = {
    status: {
      [Op.in]: BLOCKING_APPOINTMENT_STATUSES,
    },
  };

  if (excludeAppointmentId !== undefined) {
    commonWhere.id = {
      [Op.ne]: excludeAppointmentId,
    };
  }

  const staffConflict = await Appointment.findOne({
    where: {
      ...commonWhere,
      staffId,
      startDateTime: {
        [Op.lt]: occupiedUntil,
      },
      occupiedUntil: {
        [Op.gt]: startDateTime,
      },
    },
    attributes: ["id"],
    transaction,
  });

  if (staffConflict) {
    throw new ApiError(
      409,
      "SLOT_UNAVAILABLE",
      "The requested appointment slot is already occupied",
    );
  }

  const customerConflict = await Appointment.findOne({
    where: {
      ...commonWhere,
      customerId,
      startDateTime: {
        [Op.lt]: endDateTime,
      },
      endDateTime: {
        [Op.gt]: startDateTime,
      },
    },
    attributes: ["id"],
    transaction,
  });

  if (customerConflict) {
    throw new ApiError(
      409,
      "CUSTOMER_APPOINTMENT_CONFLICT",
      "Customer already has an overlapping appointment",
    );
  }
};

// Format appointment response
const serializeAppointment = (appointment) => ({
  ...appointment.get({ plain: true }),
  price: Number(appointment.price),
});

// Reserve an appointment and create its payment order
const createAppointment = async (customerId, payload) => {
  const { staffId, serviceId, startDateTime, notes = null } = payload;

  const date = ensureBookingDate(startDateTime);

  return bookingTransaction(async (transaction) => {
    const { customer, staff } = await lockBookingParticipants(
      customerId,
      staffId,
      transaction,
    );

    const service = await lockBookingService(serviceId, staff, transaction);

    const slot = await findAvailableSlot({
      date,
      staffId: staff.id,
      startDateTime,
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes,
      transaction,
    });

    await ensureNoAppointmentConflict({
      customerId: customer.id,
      staffId: staff.id,
      ...slot,
      transaction,
    });

    ensureBookingDate(startDateTime);

    const amountPaise = Math.round(Number(service.price) * 100);

    if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
      throw new ApiError(
        400,
        "INVALID_PAYMENT_AMOUNT",
        "Service price must be at least ₹1",
      );
    }

    const appointment = await Appointment.create(
      {
        customerId: customer.id,
        staffId: staff.id,
        serviceId: service.id,
        serviceName: service.name,
        price: service.price,
        durationMinutes: service.durationMinutes,
        bufferMinutes: service.bufferMinutes,

        ...slot,

        status: APPOINTMENT_STATUS.PENDING_PAYMENT,

        notes,
        cancellationReason: null,
        cancelledAt: null,
        rescheduledAt: null,
        reminderSent: false,
      },
      { transaction },
    );

    let order;

    try {
      order = await createRazorpayOrder({
        amountPaise,
        receipt: `blissora-${appointment.id}`,
      });
    } catch (err) {
      console.error(
        "Razorpay order creation failed:",
        err.statusCode || err.message,
      );

      throw new ApiError(
        502,
        "PAYMENT_ORDER_FAILED",
        "Unable to create payment order. Please try again",
      );
    }

    if (
      !order.id ||
      Number(order.amount) !== amountPaise ||
      order.currency !== "INR" ||
      order.status !== "created"
    ) {
      throw new ApiError(
        502,
        "INVALID_PAYMENT_ORDER",
        "Invalid payment order received",
      );
    }

    ensureBookingDate(startDateTime);

    const payment = await Payment.create(
      {
        appointmentId: appointment.id,
        razorpayOrderId: order.id,
        razorpayPaymentId: null,
        amountPaise,
        currency: "INR",
        status: "PENDING",
        paidAt: null,
      },
      { transaction },
    );

    return {
      ...serializeAppointment(appointment),

      payment: {
        id: payment.id,
        razorpayOrderId: payment.razorpayOrderId,
        amountPaise: Number(payment.amountPaise),
        currency: payment.currency,
        status: payment.status,
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    };
  });
};

// Build appointment listing filters
const buildAppointmentFilters = (query) => {
  const { status, from, to } = query;

  const where = {};

  if (status) {
    where.status = status;
  }

  if (from || to) {
    const dateFilter = {};

    if (from && from !== "1000-01-01") {
      dateFilter[Op.gte] = toUTCDateTime(from, "00:00");
    }

    if (to) {
      dateFilter[Op.lt] = addMinutes(toUTCDateTime(to, "23:59"), 1);
    }

    if (Reflect.ownKeys(dateFilter).length > 0) {
      where.startDateTime = dateFilter;
    }
  }

  return where;
};

// Fetch paginated appointments
const listAppointments = async (
  where,
  query,
  include = appointmentReadIncludes,
) => {
  const { page = 1, limit = 10, sort = "-startDateTime" } = query;

  const direction = sort === "startDateTime" ? "ASC" : "DESC";

  const { count, rows } = await Appointment.findAndCountAll({
    where,
    include,
    limit,
    offset: (page - 1) * limit,
    order: [
      ["startDateTime", direction],
      ["id", direction],
    ],
  });

  return {
    appointments: rows.map(serializeAppointment),

    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

// Find an appointment owned by the customer
const findOwnedAppointment = async (
  customerId,
  appointmentId,
  transaction,
  lock = false,
) => {
  const appointment = await Appointment.findOne({
    where: {
      id: appointmentId,
      customerId,
    },

    ...(transaction
      ? {
          transaction,
          ...(lock && {
            lock: transaction.LOCK.UPDATE,
          }),
        }
      : {
          include: appointmentReadIncludes,
        }),
  });

  if (!appointment) {
    throw new ApiError(404, "APPOINTMENT_NOT_FOUND", "Appointment not found");
  }

  return appointment;
};

// Enforce customer appointment modification policies
const ensureCustomerChangeAllowed = (
  appointment,
  noticeMinutes,
  errorCode,
  action,
  now = new Date(),
) => {
  if (appointment.status !== APPOINTMENT_STATUS.CONFIRMED) {
    throw new ApiError(
      409,
      "INVALID_APPOINTMENT_STATUS",
      "Only confirmed appointments can be modified",
    );
  }

  const remainingMs = appointment.startDateTime.getTime() - now.getTime();

  if (remainingMs <= 0 || remainingMs < noticeMinutes * 60 * 1000) {
    throw new ApiError(
      409,
      errorCode,
      `Appointments must be ${action} at least ${noticeMinutes} minutes before the scheduled start`,
    );
  }
};

// Get customer appointment history
const listCustomerAppointments = async (customerId, query = {}) => {
  await findActiveCustomer(customerId);

  const where = {
    ...buildAppointmentFilters(query),
    customerId,
  };

  return listAppointments(where, query);
};

// Get customer appointment details
const getCustomerAppointment = async (customerId, appointmentId) => {
  await findActiveCustomer(customerId);

  const appointment = await findOwnedAppointment(customerId, appointmentId);

  return serializeAppointment(appointment);
};

// Cancel a customer appointment
const cancelAppointment = async (customerId, appointmentId, payload = {}) => {
  return bookingTransaction(async (transaction) => {
    await findActiveCustomer(customerId, transaction);

    const reference = await findOwnedAppointment(
      customerId,
      appointmentId,
      transaction,
    );

    const staff = await Staff.findByPk(reference.staffId, {
      attributes: ["id"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!staff) {
      throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
    }

    const appointment = await findOwnedAppointment(
      customerId,
      appointmentId,
      transaction,
      true,
    );

    const now = new Date();

    ensureCustomerChangeAllowed(
      appointment,
      CANCELLATION_NOTICE_MINUTES,
      "CANCELLATION_DEADLINE_PASSED",
      "cancelled",
      now,
    );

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

// Reschedule a customer appointment
const rescheduleAppointment = async (customerId, appointmentId, payload) => {
  const { startDateTime } = payload;

  const date = ensureBookingDate(startDateTime);

  return bookingTransaction(async (transaction) => {
    const reference = await findOwnedAppointment(
      customerId,
      appointmentId,
      transaction,
    );

    const { customer, staff } = await lockBookingParticipants(
      customerId,
      reference.staffId,
      transaction,
    );

    await lockBookingService(reference.serviceId, staff, transaction);

    const appointment = await findOwnedAppointment(
      customer.id,
      appointmentId,
      transaction,
      true,
    );

    ensureCustomerChangeAllowed(
      appointment,
      RESCHEDULING_NOTICE_MINUTES,
      "RESCHEDULING_DEADLINE_PASSED",
      "rescheduled",
    );

    if (appointment.startDateTime.getTime() === startDateTime.getTime()) {
      throw new ApiError(
        400,
        "APPOINTMENT_TIME_UNCHANGED",
        "Select a different appointment time",
      );
    }

    const slot = await findAvailableSlot({
      date,
      staffId: staff.id,
      startDateTime,
      durationMinutes: appointment.durationMinutes,
      bufferMinutes: appointment.bufferMinutes,
      transaction,
    });

    await ensureNoAppointmentConflict({
      customerId: customer.id,
      staffId: staff.id,
      ...slot,
      excludeAppointmentId: appointment.id,
      transaction,
    });

    const now = new Date();

    ensureBookingDate(slot.startDateTime, now);

    ensureCustomerChangeAllowed(
      appointment,
      RESCHEDULING_NOTICE_MINUTES,
      "RESCHEDULING_DEADLINE_PASSED",
      "rescheduled",
      now,
    );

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

module.exports = {
  createAppointment,
  listCustomerAppointments,
  getCustomerAppointment,
  cancelAppointment,
  rescheduleAppointment,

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
};
