import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getStaffAppointmentById,
  updateStaffAppointmentStatus,
} from "../../api/staffWorkspace.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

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
  inline-flex min-h-[44px] items-center
  justify-center gap-2 rounded-xl
  border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold
  !text-ink transition-colors duration-200
  hover:border-brand hover:bg-brand-soft
  hover:!text-brand-text
  motion-reduce:transition-none
`;

// ============================================================
// STATUS ACTIONS
// ============================================================

const STATUS_ACTIONS = {
  COMPLETED: {
    title: "Complete appointment?",
    description:
      "Confirm that the customer attended and the scheduled treatment was completed.",
    confirmLabel: "Confirm completion",
    successMessage: "Appointment marked as completed.",
    icon: "check",
  },

  NO_SHOW: {
    title: "Mark appointment as no-show?",
    description:
      "Confirm that the customer did not attend their scheduled appointment.",
    confirmLabel: "Confirm no-show",
    successMessage: "Appointment marked as no-show.",
    icon: "close",
  },
};

// ============================================================
// HELPERS
// ============================================================

function canUpdateStatus(appointment, now = Date.now()) {
  const endTime = Date.parse(appointment?.endDateTime);

  return (
    appointment?.status === "CONFIRMED" &&
    Number.isFinite(endTime) &&
    endTime <= now
  );
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function getCustomerName(appointment) {
  return (
    appointment.customer?.name ||
    appointment.customer?.user?.name ||
    appointment.customerName ||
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
    (name || "Customer")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "C"
  );
}

function formatAmount(value) {
  if (value == null || String(value).trim() === "") {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? formatPrice(amount) : "—";
}

// ============================================================
// REFRESH ICON
// ============================================================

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

function SectionHeading({ icon, title, description, tone = "brand" }) {
  const tones = {
    brand: "bg-brand-soft text-brand-text",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  };

  return (
    <header className="flex min-w-0 items-start gap-4">
      <span
        className={`
          flex h-11 w-11 shrink-0
          items-center justify-center
          rounded-xl
          ${tones[tone] || tones.brand}
        `}
      >
        <BrandIcon name={icon} size={22} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <h2
          className={`
            break-words font-display
            !text-lg !font-extrabold
            !tracking-tight
            ${tone === "danger" ? "!text-danger" : "!text-ink"}
          `}
        >
          {title}
        </h2>

        {description && (
          <p className="text-xs leading-5 text-muted">{description}</p>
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
// PAGE HEADER
// ============================================================

function PageHeader({ appointment, disabled, onRefresh }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          PROFESSIONAL APPOINTMENTS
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
// CUSTOMER INFORMATION
// ============================================================

function CustomerInformation({ appointment }) {
  const name = getCustomerName(appointment);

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
            Assigned customer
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
        <BrandIcon name="user" size={18} />
      </span>
    </div>
  );
}

// ============================================================
// SCHEDULE INFORMATION CARD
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

// ============================================================
// APPOINTMENT SCHEDULE
// ============================================================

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
          label="Service duration"
          value={formatDuration(appointment.durationMinutes)}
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

            <h3 className="!text-sm !font-bold !text-ink">
              Customer booking notes
            </h3>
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
// APPOINTMENT AMOUNT
// ============================================================

function AppointmentAmount({ price }) {
  if (price == null) return null;

  return (
    <section className={CARD}>
      <SectionHeading
        icon="shield"
        title="Appointment amount"
        description="Stored booking price for this treatment."
      />

      <div
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-4
          rounded-card border border-line
          bg-canvas p-5
        "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-medium text-muted">
            Treatment amount
          </span>

          <p
            className="
              break-words font-display
              !text-3xl !font-extrabold
              !tracking-tight tabular-nums
              !text-ink
            "
          >
            {formatAmount(price)}
          </p>

          <span className="text-xs text-muted">Indian Rupees (INR)</span>
        </div>

        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-warning-soft
            px-3 py-1.5 text-xs
            font-semibold text-warning
          "
        >
          <BrandIcon name="shield" size={14} />
          Test mode
        </span>
      </div>

      <Notice title="Demonstration environment" tone="neutral">
        Blissora uses Razorpay Test Mode. The displayed amount represents the
        stored appointment price, not actual business income or confirmation
        that payment has been received.
      </Notice>
    </section>
  );
}

// ============================================================
// APPOINTMENT SUMMARY
// ============================================================

function AppointmentSummary({ appointment }) {
  return (
    <article className={CARD}>
      {/* Treatment and appointment status */}

      <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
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
              ASSIGNED TREATMENT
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
      </div>

      {/* Customer identity */}

      <CustomerInformation appointment={appointment} />

      {/* Appointment schedule */}

      <AppointmentSchedule appointment={appointment} />

      {/* Notes and cancellation reason */}

      <AppointmentNotes appointment={appointment} />

      {/* Ownership information */}

      <div className="flex items-center gap-2 border-t border-line pt-4">
        <BrandIcon name="shield" size={16} className="text-brand-text" />

        <p className="text-xs font-medium text-muted">
          Assigned appointment in your professional workspace
        </p>
      </div>
    </article>
  );
}

// ============================================================
// STATUS MANAGEMENT
// ============================================================

function StatusManagement({ appointment, eligible, disabled, onSelect }) {
  return (
    <section className={CARD}>
      <SectionHeading
        icon="grid"
        title="Manage appointment status"
        description="Record the outcome of your assigned salon visit."
      />

      {eligible ? (
        <>
          <Notice tone="warning" title="Awaiting status update" icon="clock">
            The scheduled service time has ended. Review the appointment and
            record whether the customer attended their treatment.
          </Notice>

          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {/* Completion action */}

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
                  rounded-xl bg-success-soft text-success
                "
              >
                <BrandIcon name="check" size={23} />
              </span>

              <div className="flex min-w-0 flex-col gap-1.5">
                <h3 className="!text-sm !font-bold !text-ink">
                  Completed visit
                </h3>

                <p className="text-xs leading-5 text-muted">
                  The customer attended and received the scheduled treatment.
                </p>
              </div>

              <Button
                fullWidth
                disabled={disabled}
                onClick={() => onSelect("COMPLETED")}
                className="mt-auto"
              >
                <BrandIcon name="check" size={17} />
                Mark completed
              </Button>
            </div>

            {/* No-show action */}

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

              <div className="flex min-w-0 flex-col gap-1.5">
                <h3 className="!text-sm !font-bold !text-ink">
                  Missed appointment
                </h3>

                <p className="text-xs leading-5 text-muted">
                  The customer did not attend the scheduled appointment.
                </p>
              </div>

              <Button
                variant="danger"
                fullWidth
                disabled={disabled}
                onClick={() => onSelect("NO_SHOW")}
                className="mt-auto"
              >
                <BrandIcon name="close" size={17} />
                Mark no-show
              </Button>
            </div>
          </div>
        </>
      ) : (
        <Notice
          title={
            appointment.status === "CONFIRMED"
              ? "Status update not yet available"
              : "No status actions available"
          }
          tone="neutral"
          icon="lock"
        >
          {appointment.status === "CONFIRMED"
            ? "You can record the appointment outcome once the scheduled service end time has passed."
            : "The current appointment status does not allow additional updates from the staff workspace."}
        </Notice>
      )}
    </section>
  );
}

// ============================================================
// STATUS CONFIRMATION
// ============================================================

function StatusConfirmation({
  appointment,
  status,
  busy,
  error,
  onConfirm,
  onCancel,
}) {
  const action = STATUS_ACTIONS[status];

  if (!action) return null;

  const completing = status === "COMPLETED";

  return (
    <section
      aria-labelledby="staff-status-confirmation-title"
      className={`
        ${CARD}
        ${completing ? "!border-success/20" : "!border-danger/20"}
      `}
    >
      {/* Confirmation heading */}

      <header className="flex min-w-0 items-start gap-4">
        <span
          className={`
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl
            ${
              completing
                ? "bg-success-soft text-success"
                : "bg-danger-soft text-danger"
            }
          `}
        >
          <BrandIcon name={action.icon} size={24} />
        </span>

        <div className="flex min-w-0 flex-col gap-2">
          <h2
            id="staff-status-confirmation-title"
            className={`
              font-display !text-xl
              !font-extrabold !tracking-tight
              ${completing ? "!text-ink" : "!text-danger"}
            `}
          >
            {action.title}
          </h2>

          <p className="text-sm leading-6 text-muted">{action.description}</p>
        </div>
      </header>

      {/* Selected appointment */}

      <div
        className="
          flex min-w-0 flex-col gap-4
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="scissors" size={21} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-brand-text">
              Appointment #{appointment.id}
            </span>

            <p className="break-words text-sm font-bold text-ink">
              {getServiceName(appointment)}
            </p>

            <p className="break-words text-xs text-muted">
              {getCustomerName(appointment)}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2.5 border-t border-line pt-3">
          <BrandIcon
            name="calendar"
            size={17}
            className="mt-0.5 text-brand-text"
          />

          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-semibold text-ink">
              {formatBookingDate(appointment.startDateTime)}
            </p>

            <p className="text-xs leading-5 text-muted">
              {formatSlotRange(
                appointment.startDateTime,
                appointment.endDateTime,
              )}{" "}
              · IST
            </p>
          </div>
        </div>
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
          <span className="text-xs font-medium text-muted">Current status</span>

          <AppointmentStatus status={appointment.status} />
        </div>

        <BrandIcon name="arrow" size={22} className="text-muted" />

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted">New status</span>

          <AppointmentStatus status={status} />
        </div>
      </div>

      {/* Completion behaviour */}

      {completing && (
        <Notice tone="success" title="Automatic invoice generation" icon="mail">
          Completing a paid appointment triggers invoice generation and email
          delivery through the booking system.
        </Notice>
      )}

      {/* Permanent status update warning */}

      <Notice tone="warning" title="Permanent status update">
        This appointment status cannot be reversed through the available staff
        workspace controls. Verify the appointment outcome before confirming.
      </Notice>

      <FormError message={error} />

      {/* Confirmation actions */}

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button
          variant={completing ? "primary" : "danger"}
          loading={busy}
          disabled={busy}
          onClick={onConfirm}
        >
          {!busy && <BrandIcon name={action.icon} size={17} />}

          {busy ? "Updating status..." : action.confirmLabel}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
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
      {/* Page heading skeleton */}

      <div className="flex min-w-0 flex-col gap-3">
        <div className="h-3 w-36 rounded bg-brand-soft" />

        <div className="h-9 w-2/3 rounded-lg bg-line" />

        <div className="h-4 w-32 rounded bg-secondary" />
      </div>

      {/* Appointment summary skeleton */}

      <div className={CARD}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="h-14 w-14 shrink-0 rounded-2xl bg-brand-soft" />

            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="h-3 w-1/3 rounded bg-secondary" />

              <div className="h-6 w-3/4 rounded bg-line" />
            </div>
          </div>

          <div className="h-7 w-24 shrink-0 rounded-full bg-secondary" />
        </div>

        {/* Customer skeleton */}

        <div className="flex items-center gap-4 rounded-card border border-line bg-canvas p-4">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-secondary" />

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="h-3 w-28 rounded bg-secondary" />

            <div className="h-4 w-1/2 rounded bg-line" />
          </div>
        </div>

        {/* Schedule skeleton */}

        <div className="h-4 w-36 rounded bg-line" />

        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="
                flex min-w-0 items-center gap-3
                rounded-card border border-line
                bg-canvas p-4
              "
            >
              <div className="h-10 w-10 shrink-0 rounded-xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="h-3 w-2/3 rounded bg-secondary" />

                <div className="h-4 w-full rounded bg-line" />
              </div>
            </div>
          ))}
        </div>

        <div className="h-3 w-2/3 rounded bg-secondary" />
      </div>

      {/* Amount skeleton */}

      <div className={CARD}>
        <div className="h-5 w-40 rounded bg-line" />

        <div className="h-28 rounded-card bg-secondary" />
      </div>

      {/* Management actions skeleton */}

      <div className={CARD}>
        <div className="h-5 w-48 rounded bg-line" />

        <div className="h-20 rounded-xl bg-secondary" />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-28 rounded-card bg-secondary" />

          <div className="h-28 rounded-card bg-secondary" />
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
      <SectionHeading icon="info" title={title} tone="danger" />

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
// APPOINTMENT DETAILS
// ============================================================

function AppointmentDetails({ appointmentId }) {
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);

  const [selectedStatus, setSelectedStatus] = useState(null);

  const [updating, setUpdating] = useState(false);

  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const confirmationRef = useRef(null);

  const current = result?.attempt === attempt ? result : null;

  const appointment = current?.appointment;

  const eligible = canUpdateStatus(appointment, now);

  const confirmationOpen = Boolean(
    selectedStatus && Object.hasOwn(STATUS_ACTIONS, selectedStatus),
  );

  const controlsDisabled = updating || confirmationOpen;

  // ==========================================================
  // LOAD ASSIGNED APPOINTMENT
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointment() {
      try {
        const data = await getStaffAppointmentById(appointmentId, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const record = data?.appointment || data;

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

          status: error?.response ? getErrorInfo(error).status : undefined,

          error: errorMessage(error, "Unable to load appointment details."),
        });
      }
    }

    void loadAppointment();

    return () => controller.abort();
  }, [appointmentId, attempt]);

  // ==========================================================
  // UPDATE TIME-BASED STATUS ELIGIBILITY
  // ==========================================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // ==========================================================
  // SCROLL TO CONFIRMATION PANEL
  // ==========================================================

  useEffect(() => {
    if (confirmationOpen && eligible) {
      confirmationRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [confirmationOpen, eligible]);

  // ==========================================================
  // REFRESH APPOINTMENT
  // ==========================================================

  function refresh() {
    if (actionLock.current || confirmationOpen) {
      return;
    }

    setSelectedStatus(null);
    setActionError("");
    setNow(Date.now());

    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // CONFIRMATION CONTROLS
  // ==========================================================

  function selectStatus(status) {
    if (
      actionLock.current ||
      confirmationOpen ||
      !Object.hasOwn(STATUS_ACTIONS, status) ||
      !canUpdateStatus(appointment)
    ) {
      return;
    }

    setActionError("");
    setSelectedStatus(status);
  }

  function closeConfirmation() {
    if (actionLock.current) return;

    setSelectedStatus(null);
    setActionError("");
  }

  // ==========================================================
  // UPDATE APPOINTMENT STATUS
  // ==========================================================

  async function handleStatusUpdate() {
    if (actionLock.current || !appointment || !confirmationOpen) {
      return;
    }

    if (!canUpdateStatus(appointment)) {
      setActionError(
        "Only confirmed appointments whose scheduled service time has ended can be updated.",
      );

      return;
    }

    const action = STATUS_ACTIONS[selectedStatus];

    actionLock.current = true;

    setUpdating(true);
    setActionError("");

    try {
      await updateStaffAppointmentStatus(appointment.id, selectedStatus);

      showToast(action.successMessage, "success");

      setSelectedStatus(null);
      setNow(Date.now());

      // Reload the authoritative appointment details.

      setAttempt((previous) => previous + 1);
    } catch (error) {
      setActionError(
        errorMessage(error, "Unable to update appointment status."),
      );
    } finally {
      actionLock.current = false;
      setUpdating(false);
    }
  }

  // ==========================================================
  // LOADING
  // ==========================================================

  if (!current) {
    return <LoadingState />;
  }

  // ==========================================================
  // LOAD ERROR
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
            ? "This appointment does not exist or is not assigned to your account."
            : current.error
        }
        onRetry={unavailable ? undefined : refresh}
      />
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Appointment page header */}

      <PageHeader
        appointment={appointment}
        disabled={controlsDisabled}
        onRefresh={refresh}
      />

      {/* Appointment information */}

      <AppointmentSummary appointment={appointment} />

      {/* Stored appointment amount */}

      <AppointmentAmount price={appointment.price} />

      {/* Staff appointment management */}

      <StatusManagement
        appointment={appointment}
        eligible={eligible}
        disabled={controlsDisabled}
        onSelect={selectStatus}
      />

      {/* Explicit status confirmation */}

      {confirmationOpen && (
        <div ref={confirmationRef} className="min-w-0 scroll-mt-28">
          <StatusConfirmation
            appointment={appointment}
            status={selectedStatus}
            busy={updating}
            error={
              actionError ||
              (!eligible
                ? "Status updates are no longer available for this appointment."
                : "")
            }
            onConfirm={handleStatusUpdate}
            onCancel={closeConfirmation}
          />
        </div>
      )}

      {/* Workspace information */}

      <Notice title="Staff appointment permissions" icon="shield">
        Staff members can manage only appointments assigned to their
        professional profile. Rescheduling and cancellation are not available
        through the staff appointment management controls.
      </Notice>
    </div>
  );
}

// ============================================================
// MAIN STAFF APPOINTMENT DETAILS PAGE
// ============================================================

export default function StaffAppointmentDetailsPage() {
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
        <Link to="/staff/appointments" className={SECONDARY_LINK}>
          <span className="rotate-180">
            <BrandIcon name="arrow" size={17} />
          </span>
          All appointments
        </Link>
      </div>

      {/* Appointment details */}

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
