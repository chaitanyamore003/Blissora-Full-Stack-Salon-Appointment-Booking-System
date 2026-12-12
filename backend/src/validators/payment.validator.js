"use strict";

const { z } = require("zod");

const verifyPaymentSchema = z
  .object({
    razorpay_order_id: z
      .string()
      .max(100)
      .regex(/^order_[a-zA-Z0-9]+$/),

    razorpay_payment_id: z
      .string()
      .max(100)
      .regex(/^pay_[a-zA-Z0-9]+$/),

    razorpay_signature: z.string().regex(/^[a-fA-F0-9]{64}$/),
  })
  .strict();

module.exports = {
  verifyPaymentSchema,
};
