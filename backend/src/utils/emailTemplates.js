"use strict";

const { SALON_TIMEZONE } = require("../constants/schedule.constants");

// ============================================================
// BLISSORA EMAIL DESIGN
// ============================================================

const COLORS = {
  brand: "#FF0049",
  brandSoft: "#FFF0F4",
  black: "#111111",
  white: "#FFFFFF",
  background: "#F6F6F6",
  text: "#242424",
  muted: "#737373",
  border: "#EAEAEA",
  green: "#17834B",
  greenSoft: "#EAF8EF",
  amber: "#986300",
  amberSoft: "#FFF5DE",
  red: "#B42336",
  redSoft: "#FFF0F2",
};

const EMAIL_CONTENT = {
  confirmation: {
    subject: "Blissora - Appointment Confirmed",
    eyebrow: "BOOKING CONFIRMED",
    heading: "You're booked!",
    message:
      "Your appointment has been successfully confirmed. We look forward to welcoming you to Blissora.",
    statusLabel: "Confirmed",
    statusColor: COLORS.green,
    statusBackground: COLORS.greenSoft,
    accent: COLORS.green,
  },

  cancellation: {
    subject: "Blissora - Appointment Cancelled",
    eyebrow: "BOOKING CANCELLED",
    heading: "Appointment cancelled",
    message:
      "Your appointment has been successfully cancelled. We hope to see you again soon.",
    statusLabel: "Cancelled",
    statusColor: COLORS.red,
    statusBackground: COLORS.redSoft,
    accent: COLORS.red,
  },

  reschedule: {
    subject: "Blissora - Appointment Rescheduled",
    eyebrow: "BOOKING UPDATED",
    heading: "A new time for you.",
    message:
      "Your appointment has been successfully rescheduled. Here are your updated booking details.",
    statusLabel: "Rescheduled",
    statusColor: COLORS.brand,
    statusBackground: COLORS.brandSoft,
    accent: COLORS.brand,
  },

  reminder: {
    subject: "Blissora - Appointment Reminder",
    eyebrow: "APPOINTMENT REMINDER",
    heading: "It's almost time!",
    message:
      "A little reminder that your appointment is coming up. We look forward to seeing you.",
    statusLabel: "Upcoming",
    statusColor: COLORS.amber,
    statusBackground: COLORS.amberSoft,
    accent: COLORS.amber,
  },

  passwordReset: {
    subject: "Blissora - Reset Your Password",
    eyebrow: "PASSWORD RESET",
    heading: "Let's get you back in.",
    message:
      "We received a request to reset your Blissora password. Click the button below to choose a new one.",
    statusLabel: "Reset requested",
    statusColor: COLORS.amber,
    statusBackground: COLORS.amberSoft,
    accent: COLORS.amber,
  },

  passwordResetSuccess: {
    subject: "Blissora - Password Reset Successful",
    eyebrow: "PASSWORD UPDATED",
    heading: "Your password is changed.",
    message:
      "Your Blissora password has been updated successfully. You can now sign in with your new password.",
    statusLabel: "Password updated",
    statusColor: COLORS.green,
    statusBackground: COLORS.greenSoft,
    accent: COLORS.green,
  },
};

// ============================================================
// HELPERS
// ============================================================

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

const safeText = (value, fallback = "Not available") => {
  if (value == null) return fallback;

  const text = String(value).trim();

  return text || fallback;
};

const formatDateTime = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: SALON_TIMEZONE,
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
};

const formatDuration = (value) => {
  const minutes = Number(value);

  if (!Number.isSafeInteger(minutes) || minutes <= 0) {
    return "Not available";
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) return `${remaining} minutes`;

  return remaining ? `${hours} hr ${remaining} min` : `${hours} hr`;
};

// ============================================================
// EMAIL COMPONENTS
// ============================================================

function detailRow(label, value, last = false) {
  return `
    <tr>
      <td
        style="
          padding:15px 0;
          border-bottom:${last ? "none" : `1px solid ${COLORS.border}`};
          vertical-align:top;
          width:37%;
          font-family:Arial,Helvetica,sans-serif;
          font-size:13px;
          line-height:20px;
          color:${COLORS.muted};
        "
      >
        ${escapeHtml(label)}
      </td>

      <td
        style="
          padding:15px 0;
          border-bottom:${last ? "none" : `1px solid ${COLORS.border}`};
          vertical-align:top;
          text-align:right;
          font-family:Arial,Helvetica,sans-serif;
          font-size:13px;
          line-height:20px;
          font-weight:600;
          color:${COLORS.black};
          overflow-wrap:anywhere;
          word-break:break-word;
        "
      >
        ${escapeHtml(safeText(value))}
      </td>
    </tr>
  `;
}

function statusBadge(content) {
  return `
    <table
      role="presentation"
      cellpadding="0"
      cellspacing="0"
      border="0"
      style="border-collapse:separate;"
    >
      <tr>
        <td
          style="
            padding:8px 13px;
            border-radius:20px;
            background-color:${content.statusBackground};
            font-family:Arial,Helvetica,sans-serif;
            font-size:11px;
            line-height:16px;
            font-weight:700;
            color:${content.statusColor};
          "
        >
          <span style="color:${content.statusColor};">&#9679;</span>
          &nbsp; ${escapeHtml(content.statusLabel)}
        </td>
      </tr>
    </table>
  `;
}

function cancellationReason(reason) {
  if (!reason || !String(reason).trim()) return "";

  return `
    <table
      role="presentation"
      width="100%"
      cellpadding="0"
      cellspacing="0"
      border="0"
      style="
        margin-top:18px;
        border-collapse:separate;
        background-color:${COLORS.redSoft};
        border-radius:10px;
      "
    >
      <tr>
        <td style="padding:17px 18px;">
          <p
            style="
              margin:0 0 6px;
              font-family:Arial,Helvetica,sans-serif;
              font-size:11px;
              line-height:16px;
              font-weight:700;
              letter-spacing:1px;
              color:${COLORS.red};
            "
          >
            CANCELLATION REASON
          </p>

          <p
            style="
              margin:0;
              font-family:Arial,Helvetica,sans-serif;
              font-size:13px;
              line-height:21px;
              color:${COLORS.text};
              overflow-wrap:anywhere;
            "
          >
            ${escapeHtml(reason)}
          </p>
        </td>
      </tr>
    </table>
  `;
}

/**
 * Primary call-to-action button used in action emails (reset links, etc.).
 * Table-based for maximum email client compatibility.
 */
function ctaButton(label, href) {
  return `
    <table
      role="presentation"
      cellpadding="0"
      cellspacing="0"
      border="0"
      style="border-collapse:separate;"
    >
      <tr>
        <td
          align="center"
          bgcolor="${COLORS.brand}"
          style="
            border-radius:10px;
            background-color:${COLORS.brand};
          "
        >
          <a
            href="${escapeHtml(href)}"
            target="_blank"
            rel="noopener noreferrer"
            style="
              display:inline-block;
              padding:15px 32px;
              font-family:Arial,Helvetica,sans-serif;
              font-size:14px;
              line-height:20px;
              font-weight:700;
              color:${COLORS.white};
              text-decoration:none;
              border-radius:10px;
            "
          >
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>
  `;
}

/**
 * Fallback URL block for users whose email client strips / blocks
 * the CTA button. Only included on action emails.
 */
function fallbackUrl(href) {
  return `
    <p
      style="
        margin:0 0 8px;
        font-family:Arial,Helvetica,sans-serif;
        font-size:11px;
        line-height:18px;
        font-weight:700;
        letter-spacing:1px;
        color:${COLORS.muted};
      "
    >
      OR COPY THIS LINK
    </p>

    <p
      style="
        margin:0;
        font-family:Arial,Helvetica,sans-serif;
        font-size:12px;
        line-height:19px;
        color:${COLORS.brand};
        word-break:break-all;
        overflow-wrap:anywhere;
      "
    >
      ${escapeHtml(href)}
    </p>
  `;
}

// ============================================================
// SHARED SHELL
// ============================================================

/**
 * Wraps email content in the shared Blissora header / footer chrome.
 * Both appointment and security emails use this.
 */
function renderEmailShell({ subject, preheader, bodyHtml }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />

  <meta
    name="viewport"
    content="width=device-width,initial-scale=1.0"
  />

  <meta name="color-scheme" content="light" />

  <title>${escapeHtml(subject)}</title>
</head>

<body
  style="
    margin:0;
    padding:0;
    width:100%;
    background-color:${COLORS.background};
    font-family:Arial,Helvetica,sans-serif;
    -webkit-text-size-adjust:100%;
    -ms-text-size-adjust:100%;
  "
>
  <!-- Hidden email preheader -->
  <div
    style="
      display:none;
      font-size:1px;
      line-height:1px;
      color:${COLORS.background};
      max-height:0;
      max-width:0;
      opacity:0;
      overflow:hidden;
      mso-hide:all;
    "
  >
    ${escapeHtml(preheader)}
  </div>

  <!-- Outer background -->
  <table
    role="presentation"
    width="100%"
    cellpadding="0"
    cellspacing="0"
    border="0"
    bgcolor="${COLORS.background}"
    style="
      width:100%;
      border-collapse:collapse;
      background-color:${COLORS.background};
    "
  >
    <tr>
      <td
        align="center"
        style="padding:36px 16px 42px;"
      >
        <!-- Main container -->
        <table
          role="presentation"
          width="560"
          cellpadding="0"
          cellspacing="0"
          border="0"
          style="
            width:100%;
            max-width:560px;
            border-collapse:separate;
            border-spacing:0;
            background-color:${COLORS.white};
          "
        >

          <!-- =============================== -->
          <!-- BRAND HEADER -->
          <!-- =============================== -->

          <tr>
            <td
              bgcolor="${COLORS.black}"
              style="
                padding:32px 32px 30px;
                background-color:${COLORS.black};
                border-top:4px solid ${COLORS.brand};
              "
            >
              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
              >
                <tr>
                  <td
                    align="left"
                    valign="middle"
                  >
                    <p
                      style="
                        margin:0;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:30px;
                        line-height:36px;
                        font-weight:800;
                        letter-spacing:-1.5px;
                        color:${COLORS.white};
                      "
                    >
                      blissora<span
                        style="color:${COLORS.brand};"
                      >.</span>
                    </p>

                    <p
                      style="
                        margin:10px 0 0;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:9px;
                        line-height:16px;
                        font-weight:600;
                        letter-spacing:2px;
                        color:#BABABA;
                      "
                    >
                      YOUR BEAUTY, YOUR MOMENT
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${bodyHtml}

          <!-- =============================== -->
          <!-- FOOTER -->
          <!-- =============================== -->

          <tr>
            <td
              style="
                padding:22px 32px 25px;
                border-top:1px solid ${COLORS.border};
                background-color:${COLORS.background};
                text-align:center;
              "
            >
              <p
                style="
                  margin:0 0 8px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:13px;
                  line-height:20px;
                  font-weight:800;
                  color:${COLORS.black};
                "
              >
                blissora<span
                  style="color:${COLORS.brand};"
                >.</span>
              </p>

              <p
                style="
                  margin:0 0 13px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:11px;
                  line-height:19px;
                  color:${COLORS.muted};
                "
              >
                Your beauty, your moment.
              </p>

              <p
                style="
                  margin:0;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:10px;
                  line-height:18px;
                  color:${COLORS.muted};
                "
              >
                This is an automated notification
                from Blissora.
              </p>

              <p
                style="
                  margin:7px 0 0;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:10px;
                  line-height:18px;
                  color:${COLORS.muted};
                "
              >
                Please do not reply to this email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

// ============================================================
// BUILD APPOINTMENT EMAIL
// ============================================================

const buildAppointmentEmail = (type, appointment, customerName) => {
  const content = EMAIL_CONTENT[type];

  if (!content) {
    throw new Error("Invalid notification type");
  }

  const name = safeText(customerName, "there");

  const bookingId = safeText(appointment.id);

  const serviceName = safeText(appointment.serviceName, "Salon appointment");

  const appointmentDate = formatDateTime(appointment.startDateTime);

  const appointmentDuration = formatDuration(appointment.durationMinutes);

  const appointmentStatus = safeText(appointment.status).replace(/_/g, " ");

  const reasonSection =
    type === "cancellation"
      ? cancellationReason(appointment.cancellationReason)
      : "";

  const preheader = `${content.heading} ${content.message}`;

  const bodyHtml = `
          <!-- =============================== -->
          <!-- MAIN CONTENT -->
          <!-- =============================== -->

          <tr>
            <td style="padding:36px 32px 20px;">

              <!-- Notification type -->
              <p
                style="
                  margin:0 0 15px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:10px;
                  line-height:17px;
                  font-weight:700;
                  letter-spacing:1.8px;
                  color:${COLORS.brand};
                "
              >
                ${escapeHtml(content.eyebrow)}
              </p>

              <!-- Main heading -->
              <h1
                style="
                  margin:0 0 19px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:30px;
                  line-height:38px;
                  font-weight:800;
                  letter-spacing:-0.8px;
                  color:${COLORS.black};
                "
              >
                ${escapeHtml(content.heading)}
              </h1>

              <!-- Greeting -->
              <p
                style="
                  margin:0 0 12px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:14px;
                  line-height:23px;
                  color:${COLORS.text};
                "
              >
                Hello <strong>${escapeHtml(name)}</strong>,
              </p>

              <!-- Message -->
              <p
                style="
                  margin:0 0 24px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:14px;
                  line-height:24px;
                  color:${COLORS.muted};
                "
              >
                ${escapeHtml(content.message)}
              </p>

              <!-- Status -->
              ${statusBadge(content)}

            </td>
          </tr>

          <!-- =============================== -->
          <!-- APPOINTMENT DETAILS -->
          <!-- =============================== -->

          <tr>
            <td style="padding:15px 32px 10px;">

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width:100%;
                  border-collapse:separate;
                  border:1px solid ${COLORS.border};
                  border-radius:12px;
                  background-color:${COLORS.white};
                "
              >
                <tr>
                  <td
                    style="
                      padding:22px 22px 7px;
                      border-bottom:1px solid ${COLORS.border};
                    "
                  >
                    <p
                      style="
                        margin:0 0 6px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:10px;
                        line-height:17px;
                        font-weight:700;
                        letter-spacing:1.5px;
                        color:${COLORS.brand};
                      "
                    >
                      YOUR APPOINTMENT
                    </p>

                    <h2
                      style="
                        margin:0 0 14px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:20px;
                        line-height:28px;
                        font-weight:700;
                        color:${COLORS.black};
                        overflow-wrap:anywhere;
                      "
                    >
                      ${escapeHtml(serviceName)}
                    </h2>
                  </td>
                </tr>

                <tr>
                  <td style="padding:4px 22px 8px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="
                        width:100%;
                        border-collapse:collapse;
                      "
                    >
                      ${detailRow("Booking ID", `#${bookingId}`)}

                      ${detailRow("Date & time", `${appointmentDate} IST`)}

                      ${detailRow("Duration", appointmentDuration)}

                      ${detailRow("Status", appointmentStatus, true)}
                    </table>
                  </td>
                </tr>
              </table>

              ${reasonSection}

            </td>
          </tr>

          <!-- =============================== -->
          <!-- FRIENDLY MESSAGE -->
          <!-- =============================== -->

          <tr>
            <td style="padding:26px 32px 30px;">

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width:100%;
                  border-collapse:separate;
                  border-radius:10px;
                  background-color:${COLORS.brandSoft};
                "
              >
                <tr>
                  <td style="padding:18px 20px;">

                    <p
                      style="
                        margin:0 0 6px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:12px;
                        line-height:19px;
                        font-weight:700;
                        color:${COLORS.brand};
                      "
                    >
                      A little bliss, just for you.
                    </p>

                    <p
                      style="
                        margin:0;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:12px;
                        line-height:21px;
                        color:${COLORS.muted};
                      "
                    >
                      ${
                        type === "cancellation"
                          ? "Whenever you're ready, Blissora will be here to welcome you back."
                          : type === "reminder"
                            ? "Your moment of self-care is almost here. We can't wait to see you."
                            : type === "reschedule"
                              ? "We've updated your appointment time. We look forward to seeing you."
                              : "Your time is reserved. We look forward to making your visit special."
                      }
                    </p>

                  </td>
                </tr>
              </table>

              <p
                style="
                  margin:27px 0 0;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:13px;
                  line-height:22px;
                  color:${COLORS.text};
                "
              >
                Warm regards,<br />
                <strong>Team Blissora</strong>
              </p>

            </td>
          </tr>
  `;

  return {
    subject: content.subject,
    html: renderEmailShell({ subject: content.subject, preheader, bodyHtml }),
  };
};

// ============================================================
// BUILD PASSWORD RESET EMAIL
// ============================================================

/**
 * Password reset email — contains the one-time reset link.
 *
 * @param {Object} params
 * @param {string} params.to          Recipient email (for the "sent to" line)
 * @param {string} params.name        Recipient name (falls back to "there")
 * @param {string} params.resetUrl    Full reset URL including raw token
 * @param {number} params.expiresInMinutes
 */
const buildPasswordResetEmail = ({
  to,
  name,
  resetUrl,
  expiresInMinutes = 30,
}) => {
  const content = EMAIL_CONTENT.passwordReset;
  const safeName = safeText(name, "there");
  const safeTo = safeText(to, "your email address");

  const preheader = `${content.heading} Choose a new password for your Blissora account.`;

  const bodyHtml = `
          <!-- =============================== -->
          <!-- MAIN CONTENT -->
          <!-- =============================== -->

          <tr>
            <td style="padding:36px 32px 20px;">

              <!-- Notification type -->
              <p
                style="
                  margin:0 0 15px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:10px;
                  line-height:17px;
                  font-weight:700;
                  letter-spacing:1.8px;
                  color:${COLORS.brand};
                "
              >
                ${escapeHtml(content.eyebrow)}
              </p>

              <!-- Main heading -->
              <h1
                style="
                  margin:0 0 19px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:30px;
                  line-height:38px;
                  font-weight:800;
                  letter-spacing:-0.8px;
                  color:${COLORS.black};
                "
              >
                ${escapeHtml(content.heading)}
              </h1>

              <!-- Greeting -->
              <p
                style="
                  margin:0 0 12px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:14px;
                  line-height:23px;
                  color:${COLORS.text};
                "
              >
                Hello <strong>${escapeHtml(safeName)}</strong>,
              </p>

              <!-- Message -->
              <p
                style="
                  margin:0 0 24px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:14px;
                  line-height:24px;
                  color:${COLORS.muted};
                "
              >
                ${escapeHtml(content.message)} This link is valid for
                <strong>${escapeHtml(expiresInMinutes)} minutes</strong>.
              </p>

              <!-- CTA -->
              ${ctaButton("Reset password", resetUrl)}

              <!-- Fallback URL -->
              <p
                style="
                  margin:24px 0 8px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:11px;
                  line-height:18px;
                  font-weight:700;
                  letter-spacing:1px;
                  color:${COLORS.muted};
                "
              >
                OR COPY THIS LINK
              </p>

              <p
                style="
                  margin:0 0 24px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:12px;
                  line-height:19px;
                  color:${COLORS.brand};
                  word-break:break-all;
                  overflow-wrap:anywhere;
                "
              >
                ${escapeHtml(resetUrl)}
              </p>

              <!-- Status -->
              ${statusBadge(content)}

            </td>
          </tr>

          <!-- =============================== -->
          <!-- SECURITY NOTE -->
          <!-- =============================== -->

          <tr>
            <td style="padding:15px 32px 30px;">

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width:100%;
                  border-collapse:separate;
                  border:1px solid ${COLORS.border};
                  border-radius:12px;
                  background-color:${COLORS.white};
                "
              >
                <tr>
                  <td style="padding:20px 22px;">

                    <p
                      style="
                        margin:0 0 8px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:11px;
                        line-height:17px;
                        font-weight:700;
                        letter-spacing:1.5px;
                        color:${COLORS.muted};
                      "
                    >
                      DIDN'T REQUEST THIS?
                    </p>

                    <p
                      style="
                        margin:0 0 12px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:13px;
                        line-height:21px;
                        color:${COLORS.text};
                      "
                    >
                      If you didn't ask to reset your password, you can safely
                      ignore this email — your current password will not change.
                    </p>

                    <!-- detailRow returns <tr>; it must live inside a <table> -->
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="
                        width:100%;
                        border-collapse:collapse;
                      "
                    >
                      ${detailRow("Sent to", safeTo)}

                      ${detailRow("Expires in", `${expiresInMinutes} minutes`, true)}
                    </table>

                  </td>
                </tr>
              </table>

              <p
                style="
                  margin:27px 0 0;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:13px;
                  line-height:22px;
                  color:${COLORS.text};
                "
              >
                Warm regards,<br />
                <strong>Team Blissora</strong>
              </p>

            </td>
          </tr>
  `;

  return {
    subject: content.subject,
    html: renderEmailShell({ subject: content.subject, preheader, bodyHtml }),
  };
};

// ============================================================
// BUILD PASSWORD RESET SUCCESS EMAIL
// ============================================================

/**
 * Confirmation email sent after a successful password reset.
 *
 * @param {Object} params
 * @param {string} params.name          Recipient name
 * @param {Date}   params.changedAt     Timestamp of the change (defaults to now)
 * @param {string} params.loginUrl      Optional sign-in link
 */
const buildPasswordResetSuccessEmail = ({
  name,
  changedAt = new Date(),
  loginUrl,
}) => {
  const content = EMAIL_CONTENT.passwordResetSuccess;
  const safeName = safeText(name, "there");
  const changedAtFormatted = formatDateTime(changedAt);

  const preheader = `${content.heading} If this wasn't you, contact us immediately.`;

  const bodyHtml = `
          <!-- =============================== -->
          <!-- MAIN CONTENT -->
          <!-- =============================== -->

          <tr>
            <td style="padding:36px 32px 20px;">

              <!-- Notification type -->
              <p
                style="
                  margin:0 0 15px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:10px;
                  line-height:17px;
                  font-weight:700;
                  letter-spacing:1.8px;
                  color:${COLORS.brand};
                "
              >
                ${escapeHtml(content.eyebrow)}
              </p>

              <!-- Main heading -->
              <h1
                style="
                  margin:0 0 19px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:30px;
                  line-height:38px;
                  font-weight:800;
                  letter-spacing:-0.8px;
                  color:${COLORS.black};
                "
              >
                ${escapeHtml(content.heading)}
              </h1>

              <!-- Greeting -->
              <p
                style="
                  margin:0 0 12px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:14px;
                  line-height:23px;
                  color:${COLORS.text};
                "
              >
                Hello <strong>${escapeHtml(safeName)}</strong>,
              </p>

              <!-- Message -->
              <p
                style="
                  margin:0 0 24px;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:14px;
                  line-height:24px;
                  color:${COLORS.muted};
                "
              >
                ${escapeHtml(content.message)}
              </p>

              <!-- Status -->
              ${statusBadge(content)}

            </td>
          </tr>

          <!-- =============================== -->
          <!-- RESET DETAILS -->
          <!-- =============================== -->

          <tr>
            <td style="padding:15px 32px 10px;">

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width:100%;
                  border-collapse:separate;
                  border:1px solid ${COLORS.border};
                  border-radius:12px;
                  background-color:${COLORS.white};
                "
              >
                <tr>
                  <td
                    style="
                      padding:22px 22px 7px;
                      border-bottom:1px solid ${COLORS.border};
                    "
                  >
                    <p
                      style="
                        margin:0 0 6px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:10px;
                        line-height:17px;
                        font-weight:700;
                        letter-spacing:1.5px;
                        color:${COLORS.brand};
                      "
                    >
                      WHAT CHANGED
                    </p>

                    <h2
                      style="
                        margin:0 0 14px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:20px;
                        line-height:28px;
                        font-weight:700;
                        color:${COLORS.black};
                      "
                    >
                      Account password
                    </h2>
                  </td>
                </tr>

                <tr>
                  <td style="padding:4px 22px 8px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="
                        width:100%;
                        border-collapse:collapse;
                      "
                    >
                      ${detailRow("Changed at", `${changedAtFormatted} IST`)}

                      ${detailRow(
                        "Sessions",
                        "All other devices signed out",
                        true,
                      )}
                    </table>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- =============================== -->
          <!-- SECURITY NOTE -->
          <!-- =============================== -->

          <tr>
            <td style="padding:15px 32px 10px;">

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width:100%;
                  border-collapse:separate;
                  background-color:${COLORS.redSoft};
                  border-radius:10px;
                "
              >
                <tr>
                  <td style="padding:18px 20px;">

                    <p
                      style="
                        margin:0 0 6px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:11px;
                        line-height:17px;
                        font-weight:700;
                        letter-spacing:1px;
                        color:${COLORS.red};
                      "
                    >
                      WASN'T YOU?
                    </p>

                    <p
                      style="
                        margin:0;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:13px;
                        line-height:21px;
                        color:${COLORS.text};
                      "
                    >
                      If you didn't make this change, contact Team Blissora
                      immediately so we can help secure your account.
                    </p>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- =============================== -->
          <!-- SIGN-IN CTA -->
          <!-- =============================== -->

          ${
            loginUrl
              ? `
          <tr>
            <td style="padding:22px 32px 10px;">
              ${ctaButton("Sign in to Blissora", loginUrl)}
            </td>
          </tr>
          `
              : ""
          }

          <!-- =============================== -->
          <!-- FRIENDLY MESSAGE -->
          <!-- =============================== -->

          <tr>
            <td style="padding:26px 32px 30px;">

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width:100%;
                  border-collapse:separate;
                  border-radius:10px;
                  background-color:${COLORS.brandSoft};
                "
              >
                <tr>
                  <td style="padding:18px 20px;">

                    <p
                      style="
                        margin:0 0 6px;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:12px;
                        line-height:19px;
                        font-weight:700;
                        color:${COLORS.brand};
                      "
                    >
                      A little bliss, just for you.
                    </p>

                    <p
                      style="
                        margin:0;
                        font-family:Arial,Helvetica,sans-serif;
                        font-size:12px;
                        line-height:21px;
                        color:${COLORS.muted};
                      "
                    >
                      Your account is secure. We can't wait to see you back at
                      Blissora.
                    </p>

                  </td>
                </tr>
              </table>

              <p
                style="
                  margin:27px 0 0;
                  font-family:Arial,Helvetica,sans-serif;
                  font-size:13px;
                  line-height:22px;
                  color:${COLORS.text};
                "
              >
                Warm regards,<br />
                <strong>Team Blissora</strong>
              </p>

            </td>
          </tr>
  `;

  return {
    subject: content.subject,
    html: renderEmailShell({ subject: content.subject, preheader, bodyHtml }),
  };
};

module.exports = {
  buildAppointmentEmail,
  buildPasswordResetEmail,
  buildPasswordResetSuccessEmail,
};
