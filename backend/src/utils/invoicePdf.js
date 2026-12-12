"use strict";

const PDFDocument = require("pdfkit");

const { SALON_TIMEZONE } = require("../constants/schedule.constants");

// Format dates in salon timezone
const formatDateTime = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: SALON_TIMEZONE,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

// Format payment amount
const formatAmount = (amountPaise) =>
  `INR ${(Number(amountPaise) / 100).toFixed(2)}`;

// Generate an invoice PDF in memory
const generateInvoicePdf = ({
  appointment,
  payment,
  customer,
  invoiceNumber,
}) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,

      info: {
        Title: `Blissora Invoice ${invoiceNumber}`,
        Author: "Blissora",
      },
    });

    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    doc.fillColor("#6D4C91").font("Times-Bold").fontSize(34).text("Blissora");

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#777777")
      .text("A little bliss, a lot of beauty.");

    doc.moveDown(2);

    doc
      .font("Helvetica-Bold")
      .fontSize(22)
      .fillColor("#302B35")
      .text("INVOICE");

    doc.moveDown(0.5);

    doc
      .font("Helvetica")
      .fontSize(11)
      .text(`Invoice Number: ${invoiceNumber}`)
      .text(`Issued On: ${formatDateTime(appointment.updatedAt)} IST`)
      .text(`Booking ID: #${appointment.id}`);

    doc.moveDown(1.5);

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor("#6D4C91")
      .text("BILLED TO");

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#302B35")
      .text(customer.name)
      .text(customer.email);

    doc.moveDown(1.5);

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor("#6D4C91")
      .text("SERVICE DETAILS");

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#302B35")
      .text(`Service: ${appointment.serviceName}`)
      .text(`Duration: ${appointment.durationMinutes} minutes`)
      .text(`Appointment: ${formatDateTime(appointment.startDateTime)} IST`)
      .text("Appointment Status: COMPLETED");

    doc.moveDown(1.5);

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor("#6D4C91")
      .text("PAYMENT DETAILS");

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#302B35")
      .text("Payment Provider: Razorpay (Test Mode)")
      .text(`Order ID: ${payment.razorpayOrderId}`)
      .text(`Payment ID: ${payment.razorpayPaymentId}`)
      .text(`Paid On: ${formatDateTime(payment.paidAt)} IST`)
      .text("Payment Status: PAID");

    doc.moveDown(1.5);

    doc
      .font("Helvetica-Bold")
      .fontSize(20)
      .fillColor("#6D4C91")
      .text(`Total Paid: ${formatAmount(payment.amountPaise)}`, {
        align: "right",
      });

    doc.moveDown(2);

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#302B35")
      .text("Thank you for choosing Blissora!", {
        align: "center",
      });

    doc.moveDown(0.5);

    doc
      .fontSize(9)
      .fillColor("#888888")
      .text("Demo invoice - Razorpay Test Mode. No real money collected.", {
        align: "center",
      });

    doc.end();
  });
};

module.exports = {
  generateInvoicePdf,
};
