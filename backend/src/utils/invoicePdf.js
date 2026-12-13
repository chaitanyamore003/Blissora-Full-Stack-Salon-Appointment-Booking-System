"use strict";

const PDFDocument = require("pdfkit");

const { SALON_TIMEZONE } = require("../constants/schedule.constants");

// ============================================================
// BLISSORA INVOICE DESIGN
// ============================================================

const COLORS = {
  pink: "#FF0049",
  pinkSoft: "#FFF0F4",
  black: "#111111",
  charcoal: "#302B35",
  white: "#FFFFFF",
  background: "#FAFAFA",
  muted: "#747474",
  lightMuted: "#999999",
  border: "#EAEAEA",
  green: "#17834B",
  greenSoft: "#EAF8EF",
};

const PAGE = {
  width: 595.28,
  height: 841.89,
  margin: 46,
};

const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;

// ============================================================
// FORMATTING
// ============================================================

const formatDateTime = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: SALON_TIMEZONE,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const formatAmount = (amountPaise) => {
  const amount = Number(amountPaise);

  if (!Number.isFinite(amount)) {
    return "INR 0.00";
  }

  return `INR ${(amount / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const safeText = (value, fallback = "Not available") => {
  if (value == null) return fallback;

  const text = String(value).trim();

  return text || fallback;
};

// ============================================================
// DRAWING HELPERS
// ============================================================

function drawLine(doc, y, color = COLORS.border) {
  doc
    .moveTo(PAGE.margin, y)
    .lineTo(PAGE.width - PAGE.margin, y)
    .lineWidth(1)
    .strokeColor(color)
    .stroke();
}

function drawSectionTitle(doc, title, y) {
  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor(COLORS.muted)
    .text(title.toUpperCase(), PAGE.margin, y, {
      characterSpacing: 1.3,
      lineBreak: false,
    });
}

function drawLabelValue(doc, label, value, x, y, width) {
  doc.font("Helvetica").fontSize(9).fillColor(COLORS.muted).text(label, x, y, {
    width,
  });

  const valueY = y + 17;

  doc.font("Helvetica-Bold").fontSize(10.5).fillColor(COLORS.black);

  const text = safeText(value);

  doc.text(text, x, valueY, {
    width,
    lineGap: 2,
  });

  return (
    valueY +
    doc.heightOfString(text, {
      width,
      lineGap: 2,
    })
  );
}

function drawRoundedBox(doc, x, y, width, height, fill, radius = 12) {
  doc.roundedRect(x, y, width, height, radius).fill(fill);
}

// ============================================================
// INVOICE PDF
// ============================================================

const generateInvoicePdf = ({
  appointment,
  payment,
  customer,
  invoiceNumber,
}) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 0,
      autoFirstPage: true,
      bufferPages: false,

      info: {
        Title: `Blissora Invoice ${invoiceNumber}`,
        Author: "Blissora",
        Subject: "Salon Appointment Payment Invoice",
        Creator: "Blissora Appointment Booking System",
      },
    });

    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    try {
      // ======================================================
      // 1. BRANDED HEADER
      // ======================================================

      const HEADER_HEIGHT = 158;

      doc.rect(0, 0, PAGE.width, HEADER_HEIGHT).fill(COLORS.black);

      // Decorative pink accent
      doc.rect(PAGE.margin, 34, 4, 39).fill(COLORS.pink);

      // Brand wordmark
      doc
        .font("Helvetica-Bold")
        .fontSize(28)
        .fillColor(COLORS.white)
        .text("blissora", PAGE.margin + 16, 35, {
          lineBreak: false,
        });

      // Pink brand dot
      const brandTextWidth = doc.widthOfString("blissora");

      doc
        .circle(PAGE.margin + 16 + brandTextWidth + 5, 59, 3.5)
        .fill(COLORS.pink);

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#BABABA")
        .text("YOUR BEAUTY, YOUR MOMENT", PAGE.margin + 16, 79, {
          characterSpacing: 2,
          lineBreak: false,
        });

      // Invoice heading on right
      doc
        .font("Helvetica-Bold")
        .fontSize(22)
        .fillColor(COLORS.white)
        .text("INVOICE", PAGE.width - PAGE.margin - 165, 40, {
          width: 165,
          align: "right",
          lineBreak: false,
        });

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#BABABA")
        .text("PAYMENT RECEIPT", PAGE.width - PAGE.margin - 165, 73, {
          width: 165,
          align: "right",
          characterSpacing: 1,
          lineBreak: false,
        });

      // Header bottom label
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#D0D0D0")
        .text("Thank you for choosing Blissora.", PAGE.margin, 123, {
          lineBreak: false,
        });

      // ======================================================
      // 2. INVOICE SUMMARY
      // ======================================================

      let y = 185;

      const summaryHeight = 87;

      drawRoundedBox(
        doc,
        PAGE.margin,
        y,
        CONTENT_WIDTH,
        summaryHeight,
        COLORS.background,
      );

      const innerX = PAGE.margin + 18;

      const colWidth = (CONTENT_WIDTH - 54) / 3;

      drawLabelValue(
        doc,
        "Invoice number",
        invoiceNumber,
        innerX,
        y + 20,
        colWidth,
      );

      drawLabelValue(
        doc,
        "Issued on",
        `${formatDateTime(appointment.updatedAt)} IST`,
        innerX + colWidth + 9,
        y + 20,
        colWidth,
      );

      drawLabelValue(
        doc,
        "Booking reference",
        `#${appointment.id}`,
        innerX + (colWidth + 9) * 2,
        y + 20,
        colWidth,
      );

      y += summaryHeight + 34;

      // ======================================================
      // 3. BILLING INFORMATION
      // ======================================================

      drawSectionTitle(doc, "Billed to", y);

      y += 24;

      const customerName = safeText(customer.name);
      const customerEmail = safeText(customer.email);

      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor(COLORS.black)
        .text(customerName, PAGE.margin, y, {
          width: CONTENT_WIDTH,
        });

      y = doc.y + 7;

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(COLORS.muted)
        .text(customerEmail, PAGE.margin, y, {
          width: CONTENT_WIDTH,
        });

      y = doc.y + 28;

      drawLine(doc, y);

      y += 25;

      // ======================================================
      // 4. SERVICE DETAILS
      // ======================================================

      drawSectionTitle(doc, "Appointment details", y);

      y += 23;

      const serviceBoxX = PAGE.margin;
      const serviceBoxWidth = CONTENT_WIDTH;

      const serviceName = safeText(
        appointment.serviceName,
        "Salon appointment",
      );

      const serviceNameWidth = CONTENT_WIDTH - 40;

      doc.font("Helvetica-Bold").fontSize(12);

      const serviceNameHeight = doc.heightOfString(serviceName, {
        width: serviceNameWidth,
        lineGap: 2,
      });

      const serviceBoxHeight = Math.max(116, 98 + serviceNameHeight);

      drawRoundedBox(
        doc,
        serviceBoxX,
        y,
        serviceBoxWidth,
        serviceBoxHeight,
        COLORS.background,
      );

      const serviceInnerX = serviceBoxX + 18;

      // Small accent square
      doc.roundedRect(serviceInnerX, y + 18, 4, 22, 2).fill(COLORS.pink);

      doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor(COLORS.black)
        .text(serviceName, serviceInnerX + 14, y + 18, {
          width: serviceNameWidth - 14,
          lineGap: 2,
        });

      const metaY = y + 33 + serviceNameHeight;

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.muted)
        .text(
          `Duration: ${safeText(appointment.durationMinutes)} minutes`,
          serviceInnerX,
          metaY,
        );

      doc.text(
        `Scheduled: ${formatDateTime(appointment.startDateTime)} IST`,
        serviceInnerX,
        metaY + 19,
        {
          width: CONTENT_WIDTH - 36,
        },
      );

      y += serviceBoxHeight + 19;

      // Appointment status
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.muted)
        .text("Appointment status", PAGE.margin, y + 5);

      // Retain the original invoice's completed-status meaning.
      const appointmentStatus = safeText(appointment.status, "COMPLETED");

      const statusWidth = 111;

      drawRoundedBox(
        doc,
        PAGE.width - PAGE.margin - statusWidth,
        y,
        statusWidth,
        25,
        COLORS.greenSoft,
        7,
      );

      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(COLORS.green)
        .text(
          appointmentStatus.replaceAll("_", " "),
          PAGE.width - PAGE.margin - statusWidth,
          y + 8,
          {
            width: statusWidth,
            align: "center",
            lineBreak: false,
          },
        );

      y += 48;

      drawLine(doc, y);

      y += 26;

      // ======================================================
      // 5. PAYMENT DETAILS
      // ======================================================

      drawSectionTitle(doc, "Payment information", y);

      y += 27;

      const leftColumn = PAGE.margin;
      const rightColumn = PAGE.margin + CONTENT_WIDTH / 2 + 12;
      const paymentColumnWidth = CONTENT_WIDTH / 2 - 24;

      drawLabelValue(
        doc,
        "Payment provider",
        "Razorpay (Test Mode)",
        leftColumn,
        y,
        paymentColumnWidth,
      );

      drawLabelValue(
        doc,
        "Payment status",
        "PAID",
        rightColumn,
        y,
        paymentColumnWidth,
      );

      y += 57;

      const orderBottom = drawLabelValue(
        doc,
        "Razorpay order ID",
        payment.razorpayOrderId,
        leftColumn,
        y,
        paymentColumnWidth,
      );

      const paymentBottom = drawLabelValue(
        doc,
        "Razorpay payment ID",
        payment.razorpayPaymentId,
        rightColumn,
        y,
        paymentColumnWidth,
      );

      y = Math.max(orderBottom, paymentBottom) + 20;

      const paidBottom = drawLabelValue(
        doc,
        "Paid on",
        `${formatDateTime(payment.paidAt)} IST`,
        leftColumn,
        y,
        CONTENT_WIDTH,
      );

      y = paidBottom + 26;

      // ======================================================
      // 6. TOTAL PAID
      // ======================================================

      const totalBoxHeight = 74;

      // Keep the total from colliding with the bottom note.
      if (y > 635) {
        y = 635;
      }

      doc
        .roundedRect(PAGE.margin, y, CONTENT_WIDTH, totalBoxHeight, 12)
        .fill(COLORS.black);

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#D2D2D2")
        .text("TOTAL PAID", PAGE.margin + 21, y + 18, {
          lineBreak: false,
        });

      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor(COLORS.pink)
        .text("PAYMENT SUCCESSFUL", PAGE.margin + 21, y + 37, {
          lineBreak: false,
        });

      doc
        .font("Helvetica-Bold")
        .fontSize(22)
        .fillColor(COLORS.white)
        .text(
          formatAmount(payment.amountPaise),
          PAGE.margin + CONTENT_WIDTH / 2 - 20,
          y + 24,
          {
            width: CONTENT_WIDTH / 2,
            align: "right",
            lineBreak: false,
          },
        );

      // ======================================================
      // 7. FOOTER
      // ======================================================

      const footerY = PAGE.height - 99;

      drawLine(doc, footerY);

      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor(COLORS.black)
        .text("Thank you for choosing Blissora!", PAGE.margin, footerY + 17, {
          width: CONTENT_WIDTH,
          align: "center",
        });

      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor(COLORS.muted)
        .text(
          "Demo invoice - Razorpay Test Mode. No real money collected.",
          PAGE.margin,
          footerY + 38,
          {
            width: CONTENT_WIDTH,
            align: "center",
          },
        );

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.lightMuted)
        .text(
          "Generated by Blissora Salon Appointment Booking System",
          PAGE.margin,
          footerY + 56,
          {
            width: CONTENT_WIDTH,
            align: "center",
          },
        );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateInvoicePdf,
};
