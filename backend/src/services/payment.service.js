"use strict";

const { Op } = require("sequelize");

const { Users, Appointment, Payment } = require("../models");

const ApiError = require("../utils/ApiError");

const { APPOINTMENT_STATUS } = require("../constants/appointment.constants");

const { appointmentHelpers } = require("./appointment.service");

const {
  verifyRazorpaySignature,
  fetchRazorpayPayment,
} = require("./razorpay.service");

const { bookingTransaction, serializeAppointment } = appointmentHelpers;

const PAYMENT_RESERVATION_MINUTES = 15;

// Check whether the payment deadline has passed
const isReservationExpired = (appointment, now = new Date()) => {
  const deadline =
    new Date(appointment.createdAt).getTime() +
    PAYMENT_RESERVATION_MINUTES * 60 * 1000;

  return (
    now.getTime() >= deadline || now >= new Date(appointment.startDateTime)
  );
};

// Prepare the payment verification response
const buildPaymentResult = (appointment, payment, newlyConfirmed) => ({
  appointment: serializeAppointment(appointment),

  payment: {
    ...payment.get({ plain: true }),
    amountPaise: Number(payment.amountPaise),
  },

  newlyConfirmed,
});

// Verify payment and confirm the appointment
const verifyAppointmentPayment = async (customerId, appointmentId, payload) => {
  return bookingTransaction(async (transaction) => {
    const customer = await Users.findByPk(customerId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!customer) {
      throw new ApiError(404, "CUSTOMER_NOT_FOUND", "Customer not found");
    }

    if (!customer.isActive || customer.role !== "CUSTOMER") {
      throw new ApiError(
        403,
        "CUSTOMER_INELIGIBLE",
        "Customer is not eligible",
      );
    }

    const appointment = await Appointment.findOne({
      where: {
        id: appointmentId,
        customerId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!appointment) {
      throw new ApiError(404, "APPOINTMENT_NOT_FOUND", "Appointment not found");
    }

    const payment = await Payment.findOne({
      where: { appointmentId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!payment) {
      throw new ApiError(404, "PAYMENT_NOT_FOUND", "Payment record not found");
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      payload;

    if (razorpay_order_id !== payment.razorpayOrderId) {
      throw new ApiError(
        400,
        "INVALID_PAYMENT_ORDER",
        "Payment order does not match the appointment",
      );
    }

    const validSignature = verifyRazorpaySignature({
      orderId: payment.razorpayOrderId,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!validSignature) {
      throw new ApiError(
        400,
        "INVALID_PAYMENT_SIGNATURE",
        "Payment signature verification failed",
      );
    }
    // Allow a repeat only for the same payment ID.
    if (payment.status === "PAID") {
      if (payment.razorpayPaymentId !== razorpay_payment_id) {
        throw new ApiError(
          409,
          "PAYMENT_ALREADY_COMPLETED",
          "Appointment has already been paid for",
        );
      }

      return buildPaymentResult(appointment, payment, false);
    }

    if (
      appointment.status === APPOINTMENT_STATUS.EXPIRED ||
      payment.status === "EXPIRED" ||
      isReservationExpired(appointment)
    ) {
      throw new ApiError(
        409,
        "PAYMENT_RESERVATION_EXPIRED",
        "Payment reservation has expired",
      );
    }

    if (
      appointment.status !== APPOINTMENT_STATUS.PENDING_PAYMENT ||
      payment.status !== "PENDING"
    ) {
      throw new ApiError(
        409,
        "INVALID_PAYMENT_STATUS",
        "Appointment is not awaiting payment",
      );
    }

    let razorpayPayment;

    try {
      razorpayPayment = await fetchRazorpayPayment(razorpay_payment_id);
    } catch (err) {
      throw new ApiError(
        502,
        "PAYMENT_VERIFICATION_FAILED",
        "Unable to verify payment with Razorpay",
      );
    }

    if (
      razorpayPayment.id !== razorpay_payment_id ||
      razorpayPayment.order_id !== payment.razorpayOrderId ||
      Number(razorpayPayment.amount) !== Number(payment.amountPaise) ||
      razorpayPayment.currency !== payment.currency
    ) {
      throw new ApiError(
        400,
        "PAYMENT_DETAILS_MISMATCH",
        "Payment details do not match the booking",
      );
    }

    if (
      razorpayPayment.status !== "captured" ||
      razorpayPayment.captured !== true ||
      Number(razorpayPayment.amount_refunded || 0) !== 0
    ) {
      throw new ApiError(
        409,
        "PAYMENT_NOT_CAPTURED",
        "Payment has not been successfully captured",
      );
    }

    if (isReservationExpired(appointment)) {
      throw new ApiError(
        409,
        "PAYMENT_RESERVATION_EXPIRED",
        "Payment reservation has expired",
      );
    }

    await payment.update(
      {
        razorpayPaymentId: razorpay_payment_id,
        status: "PAID",
        paidAt: new Date(),
      },
      { transaction },
    );

    await appointment.update(
      {
        status: APPOINTMENT_STATUS.CONFIRMED,
      },
      { transaction },
    );

    return buildPaymentResult(appointment, payment, true);
  });
};

// Expire pending appointments that exceed the payment deadline
const expirePendingAppointments = async () => {
  const now = new Date();

  const cutoff = new Date(
    now.getTime() - PAYMENT_RESERVATION_MINUTES * 60 * 1000,
  );

  const appointments = await Appointment.findAll({
    attributes: ["id"],
    where: {
      status: APPOINTMENT_STATUS.PENDING_PAYMENT,

      [Op.or]: [
        {
          createdAt: {
            [Op.lte]: cutoff,
          },
        },
        {
          startDateTime: {
            [Op.lte]: now,
          },
        },
      ],
    },
  });

  for (const candidate of appointments) {
    try {
      const expired = await bookingTransaction(async (transaction) => {
        const appointment = await Appointment.findByPk(candidate.id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (
          !appointment ||
          appointment.status !== APPOINTMENT_STATUS.PENDING_PAYMENT ||
          !isReservationExpired(appointment)
        ) {
          return false;
        }

        const payment = await Payment.findOne({
          where: {
            appointmentId: appointment.id,
          },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (payment?.status === "PAID") {
          return false;
        }

        if (payment?.status === "PENDING") {
          await payment.update({ status: "EXPIRED" }, { transaction });
        }

        await appointment.update(
          {
            status: APPOINTMENT_STATUS.EXPIRED,
          },
          { transaction },
        );

        return true;
      });

      if (expired) {
        console.log(`Appointment #${candidate.id} expired`);
      }
    } catch (err) {
      console.error(
        `Failed to expire appointment #${candidate.id}:`,
        err.message,
      );
    }
  }
};

module.exports = {
  verifyAppointmentPayment,
  expirePendingAppointments,
};
