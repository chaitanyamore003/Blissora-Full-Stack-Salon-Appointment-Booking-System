import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getAppointmentById,
  cancelAppointment,
  rescheduleAppointment,
  getAppointmentInvoice,
} from "../../api/appointment.api";

import { getAvailability } from "../../api/availability.api";
import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import AppointmentReview from "../../components/reviews/AppointmentReview";
import { AppointmentStatus } from "./AppointmentsPage";

import {
  getBookingDateRange,
  isBookingDateAllowed,
  formatBookingDate,
  formatSlotRange,
  formatSlotTime,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

// ============================================================
// CONFIGURATION
// ============================================================

const TWO_HOURS = 2 * 60 * 60 * 1000;

const PAYMENT_CONFIG = {
  PAID: {
    label: "Payment verified",
    style: "bg-success-soft text-success",
    icon: "check",
  },

  PENDING: {
    label: "Payment pending",
    style: "bg-warning-soft text-warning",
    icon: "clock",
  },

  EXPIRED: {
    label: "Payment expired",
    style: "bg-secondary text-muted",
    icon: "info",
  },
};

// ============================================================
// STYLES
// ============================================================

const CARD = `
  flex min-w-0 flex-col gap-5
  rounded-panel border border-line
  bg-surface p-5 text-ink
  shadow-card sm:p-6
`;

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

const SECONDARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[44px]
  items-center justify-center gap-2
  rounded-xl border border-line
  bg-surface px-4 py-2.5
  text-sm font-semibold !text-ink
  transition-colors duration-200
  hover:border-brand hover:bg-brand-soft
  hover:!text-brand-text
  motion-reduce:transition-none
`;

const FIELD = `
  ${FOCUS}
  min-h-[46px] w-full min-w-0
  rounded-xl border border-line
  bg-canvas px-4 py-3
  text-sm text-ink
  placeholder:text-placeholder
  caret-brand
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

// ============================================================
// HELPERS
// ============================================================

function canManageAppointment(appointment, now = Date.now()) {
  const start = Date.parse(appointment?.startDateTime);

  return (
    appointment?.status === "CONFIRMED" &&
    Number.isFinite(start) &&
    start - now >= TWO_HOURS
  );
}

function canDownloadInvoice(appointment) {
  return (
    appointment?.status === "COMPLETED" &&
    appointment?.payment?.status === "PAID"
  );
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function displayPrice(value) {
  if (value == null || String(value).trim() === "") {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? formatPrice(amount) : "—";
}

function getPaymentAmount(appointment) {
  const amountPaise = Number(appointment.payment?.amountPaise);

  if (Number.isSafeInteger(amountPaise) && amountPaise > 0) {
    return amountPaise / 100;
  }

  return appointment.price;
}

function getStaffName(appointment) {
  return (
    appointment.staff?.user?.name ||
    appointment.staff?.name ||
    appointment.staffName ||
    "Not specified"
  );
}

function getServiceName(appointment) {
  return (
    appointment.serviceName || appointment.service?.name || "Salon appointment"
  );
}

function getInitials(name) {
  return (
    (name || "Professional")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "P"
  );
}

// ============================================================
// ICONS
// ============================================================

function DownloadIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3v12m-5-5 5 5 5-5" />
      <path d="M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
    </svg>
  );
}

function InvoiceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6 shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d="M20 11a8 8 0 1 0-2 6" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}

// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({ icon, title, description, danger = false }) {
  return (
    <header className="flex min-w-0 items-start gap-3.5">
      <span
        className={`
          flex h-11 w-11 shrink-0
          items-center justify-center rounded-xl
          ${
            danger
              ? "bg-danger-soft text-danger"
              : "bg-brand-soft text-brand-text"
          }
        `}
      >
        <BrandIcon name={icon} size={22} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <h2
          className={`
            font-display !text-lg
            !font-extrabold !tracking-tight
            ${danger ? "!text-danger" : "!text-ink"}
          `}
        >
          {title}
        </h2>

        {description && (
          <p className="text-xs leading-6 text-muted">{description}</p>
        )}
      </div>
    </header>
  );
}

// ============================================================
// INFORMATION NOTICE
// ============================================================

function Notice({ title, children, tone = "brand", icon = "info" }) {
  const tones = {
    brand: {
      container: "border-brand/10 bg-brand-soft",
      accent: "text-brand-text",
    },

    warning: {
      container: "border-warning/20 bg-warning-soft",
      accent: "text-warning",
    },

    success: {
      container: "border-success/20 bg-success-soft",
      accent: "text-success",
    },

    danger: {
      container: "border-danger/20 bg-danger-soft",
      accent: "text-danger",
    },

    neutral: {
      container: "border-line bg-canvas",
      accent: "text-ink",
    },
  };

  const styles = tones[tone] || tones.brand;

  return (
    <div
      className={`
        flex min-w-0 items-start gap-3
        rounded-xl border p-4
        ${styles.container}
      `}
    >
      <BrandIcon
        name={icon}
        size={19}
        className={`mt-0.5 shrink-0 ${styles.accent}`}
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        {title && (
          <p className={`text-xs font-bold ${styles.accent}`}>{title}</p>
        )}

        <div className="break-words text-xs leading-6 text-muted">
          {children}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// DETAIL ROW
// ============================================================

function DetailRow({ label, value }) {
  return (
    <div
      className="
        flex min-w-0 flex-wrap items-start
        justify-between gap-2
        border-b border-line py-3
        last:border-b-0
      "
    >
      <dt className="text-xs font-medium text-muted">{label}</dt>

      <dd className="min-w-0 break-words text-right text-sm font-semibold text-ink">
        {value ?? "—"}
      </dd>
    </div>
  );
}

// ============================================================
// PAYMENT STATUS
// ============================================================

function PaymentStatus({ status }) {
  const config = Object.hasOwn(PAYMENT_CONFIG, status)
    ? PAYMENT_CONFIG[status]
    : {
        label: "Payment status unavailable",
        style: "bg-secondary text-muted",
        icon: "info",
      };

  return (
    <span
      className={`
        inline-flex w-fit items-center gap-1.5
        rounded-full px-3 py-1.5
        text-[11px] font-semibold
        ${config.style}
      `}
    >
      <BrandIcon name={config.icon} size={14} />

      {config.label}
    </span>
  );
}

// ============================================================
// PAGE HEADER
// ============================================================

function PageHeader({ appointment, disabled, onRefresh }) {
  return (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          YOUR SALON VISIT
        </span>

        <h1
          className="
            font-display !text-3xl
            !font-extrabold !tracking-headline
            !text-ink sm:!text-4xl
          "
        >
          Appointment details
          <span className="text-brand">.</span>
        </h1>

        <p className="text-sm text-muted">
          Booking reference{" "}
          <strong className="font-semibold text-ink">#{appointment.id}</strong>
        </p>
      </div>

      <Button variant="secondary" disabled={disabled} onClick={onRefresh}>
        <RefreshIcon />
        Refresh details
      </Button>
    </header>
  );
}

// ============================================================
// PROFESSIONAL INFORMATION
// ============================================================

function ProfessionalInformation({ appointment }) {
  const name = getStaffName(appointment);

  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-4
        rounded-card border border-line
        bg-canvas p-4 sm:p-5
      "
    >
      <div className="flex min-w-0 items-center gap-4">
        <span
          aria-hidden="true"
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft
            text-base font-extrabold text-brand-text
          "
        >
          {getInitials(name)}
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">
            Your salon professional
          </span>

          <p className="break-words text-sm font-bold text-ink">{name}</p>
        </div>
      </div>

      <span
        className="
          flex h-9 w-9 shrink-0
          items-center justify-center
          rounded-lg bg-secondary text-muted
        "
      >
        <BrandIcon name="user" size={19} />
      </span>
    </div>
  );
}

// ============================================================
// SCHEDULE INFORMATION
// ============================================================

function ScheduleItem({ icon, label, value }) {
  return (
    <div
      className="
        flex min-w-0 items-start gap-3
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <span
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-xl bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name={icon} size={20} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <dt className="text-xs font-medium text-muted">{label}</dt>

        <dd className="break-words text-sm font-bold leading-6 text-ink">
          {value}
        </dd>
      </div>
    </div>
  );
}

function AppointmentSchedule({ appointment }) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="!text-sm !font-bold !text-ink">Appointment schedule</h3>

        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-secondary
            px-3 py-1.5 text-[11px]
            font-medium text-muted
          "
        >
          <BrandIcon name="clock" size={14} />
          IST
        </span>
      </div>

      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        <ScheduleItem
          icon="calendar"
          label="Appointment date"
          value={formatBookingDate(appointment.startDateTime)}
        />

        <ScheduleItem
          icon="clock"
          label="Scheduled time"
          value={formatSlotRange(
            appointment.startDateTime,
            appointment.endDateTime,
          )}
        />

        <ScheduleItem
          icon="clock"
          label="Treatment duration"
          value={formatDuration(Number(appointment.durationMinutes))}
        />
      </dl>
    </section>
  );
}

// ============================================================
// APPOINTMENT NOTES
// ============================================================

function AppointmentNotes({ appointment }) {
  if (!appointment.notes && !appointment.cancellationReason) {
    return null;
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {appointment.notes && (
        <div
          className="
            flex min-w-0 flex-col gap-3
            rounded-card border border-line
            bg-canvas p-4 sm:p-5
          "
        >
          <div className="flex items-center gap-2">
            <BrandIcon name="info" size={18} className="text-brand-text" />

            <h3 className="!text-sm !font-bold !text-ink">Booking notes</h3>
          </div>

          <p className="whitespace-pre-line break-words text-sm leading-7 text-muted">
            {appointment.notes}
          </p>
        </div>
      )}

      {appointment.cancellationReason && (
        <Notice title="Cancellation reason" tone="warning">
          <span className="whitespace-pre-line">
            {appointment.cancellationReason}
          </span>
        </Notice>
      )}
    </div>
  );
}

// ============================================================
// PAYMENT SUMMARY
// ============================================================

function PaymentSummary({ appointment }) {
  const paid = appointment.payment?.status === "PAID";

  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-5
        rounded-card border border-brand/10
        bg-brand-soft p-5
      "
    >
      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-xs font-semibold text-brand-text">
          {paid ? "Test amount paid" : "Appointment amount"}
        </span>

        <p
          className="
            break-words font-display
            !text-3xl !font-extrabold
            !tracking-tight tabular-nums
            !text-ink
          "
        >
          {displayPrice(getPaymentAmount(appointment))}
        </p>

        <span className="text-xs text-muted">INR · Razorpay Test Mode</span>
      </div>

      <PaymentStatus status={appointment.payment?.status} />
    </div>
  );
}

// ============================================================
// APPOINTMENT SUMMARY
// ============================================================

function AppointmentSummary({ appointment }) {
  return (
    <article className={CARD}>
      {/* Treatment information */}

      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span
            className="
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-2xl bg-brand text-brand-on
            "
          >
            <BrandIcon name="scissors" size={27} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span
              className="
                text-[10px] font-bold uppercase
                tracking-[0.14em] text-brand-text
              "
            >
              YOUR TREATMENT
            </span>

            <h2
              className="
                break-words font-display
                !text-2xl !font-extrabold
                !tracking-tight !text-ink
              "
            >
              {getServiceName(appointment)}
            </h2>
          </div>
        </div>

        <AppointmentStatus status={appointment.status} />
      </header>

      <ProfessionalInformation appointment={appointment} />

      <AppointmentSchedule appointment={appointment} />

      <AppointmentNotes appointment={appointment} />

      <PaymentSummary appointment={appointment} />

      {appointment.status === "PENDING_PAYMENT" && (
        <Notice
          title="Awaiting payment verification"
          tone="warning"
          icon="clock"
        >
          This reservation is not a confirmed appointment until its payment has
          been successfully verified.
        </Notice>
      )}
    </article>
  );
}

// ============================================================
// INVOICE AND BILLING
// ============================================================

function InvoicePanel({
  appointment,
  disabled,
  downloading,
  error,
  onDownload,
}) {
  const available = canDownloadInvoice(appointment);

  const filename = `BL-INV-${appointment.id}.pdf`;

  let description =
    "Your invoice becomes available after your appointment is completed and payment is verified.";

  if (available) {
    description =
      "Your appointment invoice is ready. Download the PDF document generated by Blissora.";
  } else if (appointment.status === "COMPLETED") {
    description =
      "Your appointment is completed, but its paid status could not be verified. Refresh the details to check again.";
  } else if (appointment.status === "PENDING_PAYMENT") {
    description =
      "An invoice cannot be generated until payment is verified and the appointment is completed.";
  } else if (["CANCELLED", "EXPIRED", "NO_SHOW"].includes(appointment.status)) {
    description = "An invoice is not available for this appointment status.";
  }

  return (
    <section className={CARD}>
      {/* Section heading */}

      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <InvoiceIcon />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 className="font-display !text-lg !font-extrabold !text-ink">
              Invoice & billing
            </h2>

            <p className="text-xs leading-5 text-muted">
              Your appointment payment document.
            </p>
          </div>
        </div>

        <span
          className={`
            inline-flex items-center gap-1.5
            rounded-full px-3 py-1.5
            text-[11px] font-semibold
            ${
              available
                ? "bg-success-soft text-success"
                : "bg-secondary text-muted"
            }
          `}
        >
          <BrandIcon name={available ? "check" : "lock"} size={14} />

          {available ? "Available" : "Unavailable"}
        </span>
      </header>

      {/* Invoice file preview */}

      <div
        className="
          flex min-w-0 flex-wrap items-center
          gap-4 rounded-card border border-line
          bg-canvas p-4 sm:p-5
        "
      >
        <span
          className="
            flex h-14 w-12 shrink-0 flex-col
            items-center justify-center gap-1
            rounded-lg border border-brand/20
            bg-brand-soft text-brand-text
          "
        >
          <InvoiceIcon />

          <span className="text-[9px] font-extrabold">PDF</span>
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="break-all text-sm font-bold text-ink">{filename}</p>

          <span className="text-xs text-muted">
            {available
              ? "Appointment invoice · PDF document"
              : "Invoice not currently available"}
          </span>
        </div>

        <Button
          disabled={!available || disabled}
          loading={downloading}
          onClick={onDownload}
          className="max-sm:w-full"
        >
          {!downloading && <DownloadIcon className="h-[18px] w-[18px]" />}

          {downloading ? "Downloading..." : "Download invoice"}
        </Button>
      </div>

      {/* Invoice details */}

      <dl className="rounded-card border border-line bg-canvas px-4 py-1">
        <DetailRow label="Booking reference" value={`#${appointment.id}`} />

        <DetailRow label="Document format" value="PDF" />

        <DetailRow
          label="Payment status"
          value={<PaymentStatus status={appointment.payment?.status} />}
        />

        <DetailRow
          label="Appointment amount"
          value={displayPrice(getPaymentAmount(appointment))}
        />
      </dl>

      <p className="text-xs leading-6 text-muted">{description}</p>

      <FormError message={error} />

      <Notice title="Demonstration invoice" tone="neutral" icon="shield">
        Blissora uses Razorpay Test Mode. This invoice represents a
        demonstration transaction, not a real payment or tax invoice.
      </Notice>
    </section>
  );
}

// ============================================================
// APPOINTMENT MANAGEMENT
// ============================================================

function AppointmentManagement({ appointment, eligible, disabled, onSelect }) {
  return (
    <section className={CARD}>
      <SectionHeading
        icon="calendar"
        title="Manage appointment"
        description="Update your scheduled salon visit."
      />

      {appointment.status === "PENDING_PAYMENT" ? (
        <Notice title="Booking not confirmed" tone="warning">
          This reservation is awaiting payment. Cancellation and rescheduling
          are available only for eligible confirmed appointments.
        </Notice>
      ) : eligible ? (
        <>
          <Notice title="Appointment change policy" icon="clock">
            You can cancel or reschedule your confirmed appointment at least two
            hours before its scheduled start time.
          </Notice>

          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {/* Rescheduling action */}

            <div
              className="
                flex min-w-0 flex-col gap-4
                rounded-card border border-line
                bg-canvas p-4
              "
            >
              <span
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl bg-brand-soft text-brand-text
                "
              >
                <BrandIcon name="calendar" size={23} />
              </span>

              <div className="flex flex-col gap-1.5">
                <h3 className="!text-sm !font-bold !text-ink">
                  Change your visit
                </h3>

                <p className="text-xs leading-5 text-muted">
                  Choose another available date and time with your existing
                  professional.
                </p>
              </div>

              <Button
                variant="secondary"
                fullWidth
                disabled={disabled}
                onClick={() => onSelect("reschedule")}
                className="mt-auto"
              >
                Reschedule
                <BrandIcon name="arrow" size={16} />
              </Button>
            </div>

            {/* Cancellation action */}

            <div
              className="
                flex min-w-0 flex-col gap-4
                rounded-card border border-line
                bg-canvas p-4
              "
            >
              <span
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl bg-danger-soft text-danger
                "
              >
                <BrandIcon name="close" size={23} />
              </span>

              <div className="flex flex-col gap-1.5">
                <h3 className="!text-sm !font-bold !text-ink">
                  Cancel your visit
                </h3>

                <p className="text-xs leading-5 text-muted">
                  Cancel the booking and release your reserved appointment time.
                </p>
              </div>

              <Button
                variant="danger"
                fullWidth
                disabled={disabled}
                onClick={() => onSelect("cancel")}
                className="mt-auto"
              >
                Cancel appointment
              </Button>
            </div>
          </div>
        </>
      ) : (
        <Notice
          title="Appointment changes unavailable"
          tone="neutral"
          icon="lock"
        >
          {appointment.status === "CONFIRMED"
            ? "The two-hour cancellation and rescheduling deadline has passed."
            : "Cancellation and rescheduling are unavailable for the current appointment status."}
        </Notice>
      )}
    </section>
  );
}

// ============================================================
// ORIGINAL APPOINTMENT INFORMATION
// ============================================================

function OriginalAppointment({ appointment }) {
  return (
    <div
      className="
        flex min-w-0 flex-col gap-3
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <span
        className="
          text-[10px] font-bold uppercase
          tracking-[0.12em] text-muted
        "
      >
        CURRENT APPOINTMENT
      </span>

      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="calendar" size={21} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-sm font-bold text-ink">
            {formatBookingDate(appointment.startDateTime)}
          </p>

          <p className="text-xs leading-5 text-muted">
            {formatSlotRange(
              appointment.startDateTime,
              appointment.endDateTime,
            )}{" "}
            · IST
          </p>

          <p className="break-words text-xs text-muted">
            {getServiceName(appointment)} with {getStaffName(appointment)}
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// AVAILABILITY LOADING STATE
// ============================================================

function AvailabilitySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading available appointment times"
      className="
        grid animate-pulse grid-cols-2
        gap-3 sm:grid-cols-3
        motion-reduce:animate-none
      "
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="h-12 rounded-xl bg-secondary"
        />
      ))}
    </div>
  );
}

// ============================================================
// RESCHEDULE APPOINTMENT
// ============================================================

function ReschedulePanel({
  appointment,
  busy,
  eligible,
  now,
  error,
  onSubmit,
  onClose,
}) {
  const { minDate, maxDate } = getBookingDateRange();

  const [date, setDate] = useState(minDate);
  const [selectedTime, setSelectedTime] = useState("");
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const serviceId = appointment.serviceId ?? appointment.service?.id;

  const staffId = appointment.staffId ?? appointment.staff?.id;

  const validAssignment =
    Number.isSafeInteger(Number(serviceId)) &&
    Number(serviceId) > 0 &&
    Number.isSafeInteger(Number(staffId)) &&
    Number(staffId) > 0;

  const validDate = isBookingDateAllowed(date);

  const requestKey = JSON.stringify([serviceId, staffId, date, attempt]);

  const current = result?.key === requestKey ? result : null;

  const slots = (current?.slots || []).filter(
    (slot) => Date.parse(slot.startDateTime) > now,
  );

  // ==========================================================
  // FETCH AVAILABLE TIMES
  // ==========================================================

  useEffect(() => {
    if (!validAssignment || !validDate) {
      return;
    }

    const controller = new AbortController();

    async function loadSlots() {
      try {
        const data = await getAvailability(
          {
            serviceId,
            staffId,
            date,
          },
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(data?.staff)) {
          throw new Error("Unexpected availability response.");
        }

        const professional = data.staff.find(
          (member) => String(member.staffId) === String(staffId),
        );

        const available = (professional?.slots || []).filter(
          (slot) =>
            Date.parse(slot.startDateTime) > Date.now() &&
            Date.parse(slot.startDateTime) !==
              Date.parse(appointment.startDateTime),
        );

        setResult({
          key: requestKey,
          slots: available,
          closureReason: data.closureReason,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,

          error: errorMessage(error, "Unable to load available times."),
        });
      }
    }

    void loadSlots();

    return () => controller.abort();
  }, [
    serviceId,
    staffId,
    date,
    requestKey,
    validAssignment,
    validDate,
    appointment.startDateTime,
  ]);

  const selectedSlot = slots.find(
    (slot) => slot.startDateTime === selectedTime,
  );

  const validTime = Boolean(selectedSlot) && Date.parse(selectedTime) > now;

  function changeDate(value) {
    setDate(value);
    setSelectedTime("");
  }

  function refreshAvailability() {
    setSelectedTime("");
    setAttempt((previous) => previous + 1);
  }

  function confirmReschedule() {
    if (
      busy ||
      !validAssignment ||
      !isBookingDateAllowed(date) ||
      !selectedSlot ||
      Date.parse(selectedTime) <= Date.now() ||
      !canManageAppointment(appointment)
    ) {
      return;
    }

    onSubmit(selectedTime);
  }

  let emptyMessage =
    "No alternative appointment times are available on this date. Please choose another date.";

  if (current?.closureReason === "HOLIDAY") {
    emptyMessage = "The salon is closed for a holiday on this date.";
  } else if (current?.closureReason === "SALON_CLOSED") {
    emptyMessage = "The salon is closed on the selected date.";
  }

  return (
    <section className={CARD}>
      <SectionHeading
        icon="calendar"
        title="Reschedule appointment"
        description="Choose a new date and time for your salon visit."
      />

      <OriginalAppointment appointment={appointment} />

      <Notice title="Your booking details stay the same">
        Your treatment, assigned professional and original appointment price
        will remain unchanged.
      </Notice>

      {!validAssignment ? (
        <FormError message="The existing treatment or professional could not be identified." />
      ) : (
        <>
          {/* Date selection */}

          <div className="flex min-w-0 flex-col gap-3">
            <label
              htmlFor="reschedule-date"
              className="text-sm font-semibold text-ink"
            >
              Select a new date
            </label>

            <input
              id="reschedule-date"
              type="date"
              min={minDate}
              max={maxDate}
              value={date}
              disabled={busy || !eligible}
              className={FIELD}
              aria-invalid={!validDate}
              onChange={(event) => changeDate(event.target.value)}
            />

            <span className="text-xs leading-5 text-muted">
              Choose a date within the available booking period.
            </span>
          </div>

          {!validDate ? (
            <FormError message="Please select a valid date within the booking period." />
          ) : (
            <div className="flex min-w-0 flex-col gap-4">
              {/* Availability header */}

              <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-1.5">
                  <h3 className="!text-sm !font-bold !text-ink">
                    Available appointment times
                  </h3>

                  <p className="text-xs text-muted">
                    All times are displayed in IST.
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy || !current || !eligible}
                  onClick={refreshAvailability}
                >
                  <RefreshIcon />
                  Refresh
                </Button>
              </div>

              {/* Availability results */}

              {!current ? (
                <AvailabilitySkeleton />
              ) : current.error ? (
                <FormError message={current.error} />
              ) : slots.length === 0 ? (
                <Notice
                  title="No available times"
                  tone="neutral"
                  icon="calendar"
                >
                  {emptyMessage}
                </Notice>
              ) : (
                <div
                  role="group"
                  aria-label="Available appointment times in IST"
                  className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3"
                >
                  {slots.map((slot) => {
                    const active = selectedTime === slot.startDateTime;

                    return (
                      <button
                        key={slot.startDateTime}
                        type="button"
                        disabled={
                          busy ||
                          !eligible ||
                          Date.parse(slot.startDateTime) <= Date.now()
                        }
                        aria-pressed={active}
                        onClick={() => setSelectedTime(slot.startDateTime)}
                        className={`
                          ${FOCUS}
                          inline-flex min-h-[48px]
                          items-center justify-center gap-2
                          rounded-xl border px-3 py-3
                          text-xs font-semibold
                          transition-colors duration-200
                          disabled:cursor-not-allowed
                          disabled:opacity-50
                          motion-reduce:transition-none
                          ${
                            active
                              ? "border-brand bg-brand text-brand-on"
                              : `
                                  border-line bg-surface
                                  text-ink hover:border-brand
                                  hover:bg-brand-soft
                                  hover:text-brand-text
                                `
                          }
                        `}
                      >
                        <BrandIcon
                          name={active ? "check" : "clock"}
                          size={15}
                        />

                        {formatSlotTime(slot.startDateTime)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Selected new appointment time */}

      {validTime && (
        <div
          className="
            flex min-w-0 items-start gap-3
            rounded-card border border-brand/20
            bg-brand-soft p-4
          "
        >
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand text-brand-on
            "
          >
            <BrandIcon name="check" size={22} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span
              className="
                text-[10px] font-bold uppercase
                tracking-[0.12em] text-brand-text
              "
            >
              YOUR NEW APPOINTMENT
            </span>

            <p className="text-sm font-bold text-ink">
              {formatBookingDate(selectedTime)}
            </p>

            <p className="text-xs leading-5 text-muted">
              {selectedSlot.endDateTime
                ? formatSlotRange(
                    selectedSlot.startDateTime,
                    selectedSlot.endDateTime,
                  )
                : formatSlotTime(selectedTime)}{" "}
              · IST
            </p>
          </div>
        </div>
      )}

      {!eligible && (
        <FormError message="The appointment change deadline has passed. You can no longer reschedule this booking." />
      )}

      <FormError message={error} />

      {/* Rescheduling actions */}

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button
          loading={busy}
          disabled={
            !validAssignment || !validDate || !validTime || !eligible || busy
          }
          onClick={confirmReschedule}
        >
          {!busy && <BrandIcon name="check" size={17} />}

          {busy ? "Rescheduling..." : "Confirm new time"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onClose}>
          Keep original time
        </Button>
      </footer>
    </section>
  );
}

// ============================================================
// CANCELLATION CONFIRMATION
// ============================================================

function CancellationPanel({
  appointment,
  busy,
  eligible,
  error,
  onSubmit,
  onClose,
}) {
  const [reason, setReason] = useState("");

  return (
    <section className={`${CARD} !border-danger/20`}>
      <SectionHeading
        icon="close"
        title="Cancel appointment?"
        description="Review your booking before confirming cancellation."
        danger
      />

      <OriginalAppointment appointment={appointment} />

      {/* Cancellation warning */}

      <Notice title="This action cannot be undone" tone="danger">
        Cancelling your appointment will release your reserved time so it can
        become available for another booking.
      </Notice>

      {/* Optional reason */}

      <div className="flex min-w-0 flex-col gap-3">
        <label
          htmlFor="cancellation-reason"
          className="text-sm font-semibold text-ink"
        >
          Cancellation reason
          <span className="ml-2 text-xs font-normal text-muted">Optional</span>
        </label>

        <textarea
          id="cancellation-reason"
          rows={4}
          value={reason}
          disabled={busy || !eligible}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Tell us why you are cancelling..."
          className={`${FIELD} resize-y`}
        />

        <p className="text-xs leading-5 text-muted">
          You can leave this field empty if you prefer not to provide a reason.
        </p>
      </div>

      {/* Status transition */}

      <div
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-4
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted">Current status</span>

          <AppointmentStatus status={appointment.status} />
        </div>

        <BrandIcon name="arrow" size={21} className="text-muted" />

        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted">New status</span>

          <AppointmentStatus status="CANCELLED" />
        </div>
      </div>

      {!eligible && (
        <FormError message="The two-hour cancellation deadline has passed." />
      )}

      <FormError message={error} />

      {/* Cancellation confirmation */}

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button
          variant="danger"
          loading={busy}
          disabled={busy || !eligible}
          onClick={() => onSubmit(reason.trim())}
        >
          {!busy && <BrandIcon name="close" size={17} />}

          {busy ? "Cancelling..." : "Confirm cancellation"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onClose}>
          Keep appointment
        </Button>
      </footer>
    </section>
  );
}

// ============================================================
// LOADING STATE
// ============================================================

function LoadingState() {
  return (
    <div
      role="status"
      aria-label="Loading appointment details"
      className="
        flex min-w-0 animate-pulse
        flex-col gap-6
        motion-reduce:animate-none
      "
    >
      {/* Header skeleton */}

      <div className="flex flex-col gap-3">
        <div className="h-3 w-32 rounded bg-brand-soft" />
        <div className="h-9 w-2/3 rounded-lg bg-line" />
        <div className="h-4 w-32 rounded bg-secondary" />
      </div>

      {/* Appointment summary skeleton */}

      <div className={CARD}>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="h-14 w-14 shrink-0 rounded-2xl bg-brand-soft" />

            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="h-3 w-24 rounded bg-secondary" />
              <div className="h-6 w-3/4 rounded bg-line" />
            </div>
          </div>

          <div className="h-7 w-24 rounded-full bg-secondary" />
        </div>

        <div className="h-20 rounded-card border border-line bg-canvas" />

        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="flex min-w-0 items-center gap-3 rounded-card border border-line bg-canvas p-4"
            >
              <div className="h-10 w-10 shrink-0 rounded-xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="h-3 w-2/3 rounded bg-secondary" />
                <div className="h-4 w-full rounded bg-line" />
              </div>
            </div>
          ))}
        </div>

        <div className="h-28 rounded-card bg-brand-soft" />
      </div>

      {/* Invoice skeleton */}

      <div className={CARD}>
        <div className="h-5 w-36 rounded bg-line" />
        <div className="h-24 rounded-card bg-secondary" />
        <div className="h-32 rounded-card border border-line bg-canvas" />
      </div>

      {/* Management skeleton */}

      <div className={CARD}>
        <div className="h-5 w-48 rounded bg-line" />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-32 rounded-card bg-secondary" />
          <div className="h-32 rounded-card bg-secondary" />
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ERROR STATE
// ============================================================

function ErrorState({ title, message, onRetry }) {
  return (
    <section className={CARD}>
      <SectionHeading icon="info" title={title} danger />

      <FormError message={message} />

      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="self-start">
          <RefreshIcon />
          Try again
        </Button>
      )}
    </section>
  );
}

// ============================================================
// APPOINTMENT DETAILS CONTROLLER
// ============================================================

function AppointmentDetails({ appointmentId }) {
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);

  const [activePanel, setActivePanel] = useState(null);
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [invoiceError, setInvoiceError] = useState("");

  const actionLock = useRef(false);
  const invoiceRequest = useRef(null);
  const panelRef = useRef(null);

  const current = result?.attempt === attempt ? result : null;

  const appointment = current?.appointment;

  const eligible = canManageAppointment(appointment, now);

  const panelOpen = Boolean(activePanel);

  const controlsDisabled = Boolean(busy) || panelOpen;

  // ==========================================================
  // LOAD APPOINTMENT
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointment() {
      try {
        const data = await getAppointmentById(appointmentId, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const record = data?.appointment ?? data;

        if (
          !record ||
          String(record.id) !== appointmentId ||
          typeof record.status !== "string"
        ) {
          throw new Error("Unexpected appointment response.");
        }

        setResult({
          attempt,
          appointment: record,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          attempt,

          error: errorMessage(error, "Unable to load appointment."),

          status: error?.response ? getErrorInfo(error).status : undefined,
        });
      }
    }

    void loadAppointment();

    return () => controller.abort();
  }, [appointmentId, attempt]);

  // ==========================================================
  // KEEP TIME-BASED ELIGIBILITY CURRENT
  // ==========================================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // ==========================================================
  // CANCEL INVOICE REQUEST ON UNMOUNT
  // ==========================================================

  useEffect(() => {
    return () => {
      invoiceRequest.current?.abort();
    };
  }, []);

  // ==========================================================
  // SCROLL TO ACTIVE MANAGEMENT PANEL
  // ==========================================================

  useEffect(() => {
    if (activePanel) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [activePanel]);

  // ==========================================================
  // REFRESH APPOINTMENT
  // ==========================================================

  function refresh() {
    if (actionLock.current || activePanel) {
      return;
    }

    setActionError("");
    setInvoiceError("");
    setNow(Date.now());

    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // MANAGEMENT PANEL CONTROLS
  // ==========================================================

  function openPanel(panel) {
    if (
      actionLock.current ||
      activePanel ||
      !["cancel", "reschedule"].includes(panel) ||
      !canManageAppointment(appointment)
    ) {
      return;
    }

    setActionError("");
    setActivePanel(panel);
  }

  function closePanel() {
    if (actionLock.current) return;

    setActivePanel(null);
    setActionError("");
  }

  // ==========================================================
  // CANCEL OR RESCHEDULE APPOINTMENT
  // ==========================================================

  async function updateAppointment(action, value) {
    if (
      actionLock.current ||
      !appointment ||
      action !== activePanel ||
      !["cancel", "reschedule"].includes(action)
    ) {
      return;
    }

    if (!canManageAppointment(appointment)) {
      setNow(Date.now());

      setActionError(
        "Changes are allowed only for confirmed appointments at least two hours before the scheduled start.",
      );

      return;
    }

    if (action === "reschedule" && !(Date.parse(value) > Date.now())) {
      setActionError("Please select a valid future appointment time.");

      return;
    }

    actionLock.current = true;

    setBusy(action);
    setActionError("");

    try {
      if (action === "cancel") {
        await cancelAppointment(appointment.id, {
          cancellationReason: value,
        });

        showToast("Appointment cancelled successfully.", "success");
      } else {
        await rescheduleAppointment(appointment.id, {
          startDateTime: value,
        });

        showToast("Appointment rescheduled successfully.", "success");
      }

      setActivePanel(null);
      setInvoiceError("");
      setNow(Date.now());

      // Reload authoritative backend details.

      setAttempt((previous) => previous + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to update your appointment."));
    } finally {
      actionLock.current = false;
      setBusy("");
    }
  }

  // ==========================================================
  // BACKEND PDFKIT INVOICE DOWNLOAD
  // ==========================================================

  async function downloadInvoice() {
    if (actionLock.current || activePanel || !canDownloadInvoice(appointment)) {
      return;
    }

    const controller = new AbortController();

    invoiceRequest.current = controller;

    actionLock.current = true;

    setBusy("invoice");
    setInvoiceError("");

    try {
      // GET /appointments/:id/invoice

      const blob = await getAppointmentInvoice(appointment.id, {
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error("The server returned an empty invoice file.");
      }

      // Validate the PDF signature.

      const signature = await blob.slice(0, 5).text();

      if (controller.signal.aborted) return;

      if (signature !== "%PDF-") {
        throw new Error("The server did not return a valid PDF invoice.");
      }

      const pdfBlob = new Blob([blob], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(pdfBlob);

      const link = document.createElement("a");

      try {
        link.href = url;
        link.download = `BL-INV-${appointment.id}.pdf`;

        document.body.appendChild(link);

        link.click();

        showToast("Invoice download started.", "success");
      } finally {
        link.remove();

        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 30000);
      }
    } catch (error) {
      if (controller.signal.aborted) return;

      setInvoiceError(
        errorMessage(
          error,
          "Unable to download your invoice. Please try again.",
        ),
      );
    } finally {
      if (invoiceRequest.current === controller) {
        invoiceRequest.current = null;
      }

      actionLock.current = false;

      if (!controller.signal.aborted) {
        setBusy("");
      }
    }
  }

  // ==========================================================
  // LOADING STATE
  // ==========================================================

  if (!current) {
    return <LoadingState />;
  }

  // ==========================================================
  // ERROR STATE
  // ==========================================================

  if (current.error) {
    const unavailable = [403, 404].includes(current.status);

    return (
      <ErrorState
        title={
          unavailable ? "Appointment unavailable" : "Unable to load appointment"
        }
        message={
          unavailable
            ? "This appointment does not exist or is not accessible from your account."
            : current.error
        }
        onRetry={unavailable ? undefined : refresh}
      />
    );
  }

  // ==========================================================
  // RENDER APPOINTMENT DETAILS
  // ==========================================================

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Page introduction */}

      <PageHeader
        appointment={appointment}
        disabled={controlsDisabled}
        onRefresh={refresh}
      />

      {/* Treatment, professional, schedule and payment */}

      <AppointmentSummary appointment={appointment} />

      {/* Invoice download */}

      <InvoicePanel
        appointment={appointment}
        disabled={controlsDisabled}
        downloading={busy === "invoice"}
        error={invoiceError}
        onDownload={downloadInvoice}
      />

      {/* Appointment management */}

      <AppointmentManagement
        appointment={appointment}
        eligible={eligible}
        disabled={controlsDisabled}
        onSelect={openPanel}
      />

      {/* Reschedule or cancellation panel */}

      {activePanel && (
        <div ref={panelRef} className="min-w-0 scroll-mt-28">
          {activePanel === "reschedule" && (
            <ReschedulePanel
              appointment={appointment}
              busy={busy === "reschedule"}
              eligible={eligible}
              now={now}
              error={actionError}
              onSubmit={(time) => updateAppointment("reschedule", time)}
              onClose={closePanel}
            />
          )}

          {activePanel === "cancel" && (
            <CancellationPanel
              appointment={appointment}
              busy={busy === "cancel"}
              eligible={eligible}
              error={actionError}
              onSubmit={(reason) => updateAppointment("cancel", reason)}
              onClose={closePanel}
            />
          )}
        </div>
      )}

      {/* Customer review management */}

      {appointment.status === "COMPLETED" && (
        <AppointmentReview
          key={appointment.id}
          appointmentId={appointment.id}
        />
      )}

      {/* Booking information */}

      <Notice title="Your Blissora booking" tone="neutral" icon="shield">
        Appointment availability and booking changes are verified by the server.
        All appointment times are displayed in Indian Standard Time. Payments
        operate exclusively in Razorpay Test Mode.
      </Notice>
    </div>
  );
}

// ============================================================
// MAIN APPOINTMENT DETAILS PAGE
// ============================================================

export default function AppointmentDetailsPage() {
  const { id } = useParams();

  const validId =
    /^[1-9]\d*$/.test(id || "") && Number.isSafeInteger(Number(id));

  return (
    <section
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink
      "
    >
      {/* Back navigation */}

      <div>
        <Link to="/account/appointments" className={SECONDARY_LINK}>
          <BrandIcon name="arrow" size={17} className="rotate-180" />
          All appointments
        </Link>
      </div>

      {/* Appointment content */}

      {validId ? (
        <AppointmentDetails key={id} appointmentId={id} />
      ) : (
        <ErrorState
          title="Invalid appointment reference"
          message="The provided appointment reference is invalid."
        />
      )}
    </section>
  );
}
