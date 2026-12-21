"use strict";

const Razorpay = require("razorpay");
const crypto = require("node:crypto");

// Initialize Razorpay in Test Mode
const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId?.startsWith("rzp_test_") || !keySecret) {
    throw new Error("Valid Razorpay Test Mode credentials are required");
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
};

// Create a payment order
const createRazorpayOrder = async ({ amountPaise, receipt }) => {
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
    throw new Error("Invalid payment amount");
  }

  return getRazorpay().orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt,
    partial_payment: false,
  });
};

// Verify the Razorpay payment signature
const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  if (!/^[a-fA-F0-9]{64}$/.test(signature)) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest();

  const received = Buffer.from(signature, "hex");
  // Compare signatures in constant time.
  return crypto.timingSafeEqual(expected, received);
};

// Fetch payment details from Razorpay
const fetchRazorpayPayment = async (paymentId) => {
  return getRazorpay().payments.fetch(paymentId);
};

module.exports = {
  createRazorpayOrder,
  verifyRazorpaySignature,
  fetchRazorpayPayment,
};
