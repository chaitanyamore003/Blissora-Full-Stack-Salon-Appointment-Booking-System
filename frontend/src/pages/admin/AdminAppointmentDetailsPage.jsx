import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getAdminAppointmentById,
  cancelAdminAppointment,
  rescheduleAdminAppointment,
  updateAdminAppointmentStatus,
} from "../../api/admin.api";

import { getAvailability } from "../../api/availability.api";
import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  getBookingDateRange,
  isBookingDateAllowed,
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

const FIELD = `
  block min-h-[46px] w-full min-w-0
  rounded-xl border border-line
  bg-canvas px-4 py-3
  font-sans text-sm text-ink
  caret-brand placeholder:text-placeholder
  transition-colors duration-200
  hover:border-line-strong
  focus:border-brand
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
  disabled:cursor-not-allowed
  disabled:opacity-50
  motion-reduce:transition-none
`;

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

// ============================================================
// HELPERS
// ============================================================

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function canManageSchedule(appointment, now = Date.now()) {
  return (
    appointment?.status === "CONFIRMED" &&
    Date.parse(appointment.startDateTime) > now
  );
}

function canUpdateStatus(appointment, now = Date.now()) {
  const end = Date.parse(appointment?.endDateTime);

  return (
    appointment?.status === "CONFIRMED" && Number.isFinite(end) && end <= now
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
// SHARED SECTION HEADING
// ============================================================

function SectionHeading({ icon, title, description, danger = false }) {
  return (
    <header className="flex min-w-0 items-start gap-4">
      <div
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
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <h2
          className={`
            break-words font-display
            !text-lg !font-extrabold !tracking-tight
            ${danger ? "!text-danger" : "!text-ink"}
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

function Notice({ children, title, error = false, warning = false }) {
  if (error) {
    return <FormError message={children} />;
  }

  return (
    <div
      className={`
        flex min-w-0 items-start gap-3
        rounded-xl border p-4
        ${
          warning
            ? "border-warning/20 bg-warning-soft"
            : "border-brand/10 bg-brand-soft"
        }
      `}
    >
      <BrandIcon
        name="info"
        size={19}
        className={`
          mt-0.5 shrink-0
          ${warning ? "text-warning" : "text-brand-text"}
        `}
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        {title && (
          <p
            className={`
              text-xs font-bold
              ${warning ? "text-warning" : "text-brand-text"}
            `}
          >
            {title}
          </p>
        )}

        <div className="break-words text-sm leading-6 text-muted">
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
        flex min-w-0 items-start
        justify-between gap-4
        border-b border-line py-3.5
        last:border-b-0
      "
    >
      <dt className="min-w-0 text-sm leading-6 text-muted">{label}</dt>

      <dd
        className="
          min-w-0 max-w-[65%] break-words
          text-right text-sm font-semibold
          leading-6 text-ink
        "
      >
        {value ?? "—"}
      </dd>
    </div>
  );
}

// ============================================================
// PAYMENT STATUS
// ============================================================

function PaymentStatus({ status }) {
  const styles = {
    PAID: "bg-success-soft text-success",
    PENDING: "bg-warning-soft text-warning",
    EXPIRED: "bg-danger-soft text-danger",
    FAILED: "bg-danger-soft text-danger",
  };

  const labels = {
    PAID: "Paid",
    PENDING: "Pending",
    EXPIRED: "Expired",
    FAILED: "Failed",
  };

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-full px-3 py-1.5
        text-xs font-semibold
        ${styles[status] || "bg-secondary text-muted"}
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {labels[status] || status || "Unavailable"}
    </span>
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
        flex-col gap-5
        motion-reduce:animate-none
      "
    >
      <div className="flex flex-col gap-3">
        <div className="h-3 w-28 rounded bg-brand-soft" />
        <div className="h-9 w-2/3 rounded-lg bg-line" />
        <div className="h-4 w-40 rounded bg-secondary" />
      </div>

      <div className={CARD}>
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 rounded-xl bg-secondary" />

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="h-6 w-2/3 rounded bg-line" />
            <div className="h-4 w-1/3 rounded bg-secondary" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-24 rounded-xl bg-secondary" />
          <div className="h-24 rounded-xl bg-secondary" />
        </div>

        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex justify-between gap-4">
            <div className="h-4 w-24 rounded bg-secondary" />
            <div className="h-4 w-28 rounded bg-line" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className={CARD}>
            <div className="h-6 w-40 rounded bg-line" />

            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex justify-between gap-4">
                <div className="h-4 w-20 rounded bg-secondary" />
                <div className="h-4 w-28 rounded bg-line" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// SCHEDULE SUMMARY
// ============================================================

function ScheduleSummary({ start, end, label }) {
  return (
    <div
      className="
        flex min-w-0 flex-col gap-3
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      {label && <p className="text-xs font-semibold text-muted">{label}</p>}

      <div className="flex items-start gap-3">
        <span
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="calendar" size={20} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm font-bold text-ink">
            {formatBookingDate(start)}
          </span>

          <span className="text-xs leading-5 text-muted">
            {formatSlotRange(start, end)} · IST
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// RESCHEDULING PANEL
// ============================================================

function ReschedulePanel({ appointment, busy, error, onSubmit, onCancel }) {
  const { minDate, maxDate } = getBookingDateRange();

  const [date, setDate] = useState(minDate);
  const [selectedTime, setSelectedTime] = useState("");
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const serviceId = appointment.serviceId ?? appointment.service?.id;

  const staffId = appointment.staffId ?? appointment.staff?.id;

  const validAssignment = serviceId != null && staffId != null;

  const validDate = isBookingDateAllowed(date);

  const requestKey = JSON.stringify([serviceId, staffId, date, attempt]);

  const current = result?.key === requestKey ? result : null;

  const slots = current?.slots || [];

  // Load available slots for the same treatment and professional.

  useEffect(() => {
    if (!validAssignment || !validDate) return;

    const controller = new AbortController();

    async function loadAvailability() {
      try {
        const data = await getAvailability(
          { serviceId, staffId, date },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(data?.staff)) {
          throw new Error("Unexpected availability response.");
        }

        const professional = data.staff.find(
          (member) => String(member.staffId) === String(staffId),
        );

        const available = (professional?.slots || [])
          .filter((slot) => {
            const start = Date.parse(slot.startDateTime);

            return (
              start > Date.now() &&
              start !== Date.parse(appointment.startDateTime)
            );
          })
          .sort(
            (a, b) => Date.parse(a.startDateTime) - Date.parse(b.startDateTime),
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
          error: errorMessage(
            error,
            "Unable to load available appointment times.",
          ),
        });
      }
    }

    void loadAvailability();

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

  const validSelection =
    validAssignment &&
    validDate &&
    Boolean(selectedSlot) &&
    Date.parse(selectedTime) > Date.now();

  function reloadAvailability() {
    setSelectedTime("");
    setAttempt((value) => value + 1);
  }

  return (
    <section className={CARD}>
      <SectionHeading
        icon="calendar"
        title="Reschedule appointment"
        description="Choose a new available appointment time."
      />

      <Notice title="Appointment details remain unchanged">
        The assigned professional, treatment and original appointment price will
        remain unchanged.
      </Notice>

      <ScheduleSummary
        label="Current appointment"
        start={appointment.startDateTime}
        end={appointment.endDateTime}
      />

      {!validAssignment ? (
        <FormError message="The assigned treatment or professional could not be identified." />
      ) : (
        <>
          {/* Date selection */}

          <label className="flex min-w-0 flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              New appointment date
            </span>

            <input
              type="date"
              min={minDate}
              max={maxDate}
              value={date}
              disabled={busy}
              onChange={(event) => {
                setDate(event.target.value);
                setSelectedTime("");
              }}
              className={FIELD}
            />
          </label>

          {/* Available appointment times */}

          {!validDate ? (
            <FormError message="Select a date within the permitted booking range." />
          ) : !current ? (
            <div
              role="status"
              aria-label="Checking available appointment times"
              className="
                grid animate-pulse grid-cols-2 gap-3
                sm:grid-cols-3 lg:grid-cols-4
                motion-reduce:animate-none
              "
            >
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="h-12 rounded-xl bg-secondary" />
              ))}
            </div>
          ) : current.error ? (
            <>
              <FormError message={current.error} />

              <Button
                variant="secondary"
                disabled={busy}
                onClick={reloadAvailability}
                className="self-start"
              >
                Try again
              </Button>
            </>
          ) : slots.length ? (
            <fieldset disabled={busy} className="flex min-w-0 flex-col gap-3">
              <legend className="mb-3 text-sm font-semibold text-ink">
                Available times
                <span className="ml-2 text-xs font-medium text-muted">IST</span>
              </legend>

              <p className="text-xs text-muted">
                {slots.length} available{" "}
                {slots.length === 1 ? "time slot" : "time slots"}
              </p>

              <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {slots.map((slot) => {
                  const active = selectedTime === slot.startDateTime;

                  return (
                    <button
                      key={slot.startDateTime}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedTime(slot.startDateTime)}
                      className={`
                        ${FOCUS}
                        flex min-h-[48px] min-w-0
                        items-center justify-center gap-2
                        rounded-xl border px-2 py-3
                        text-center text-xs font-semibold
                        transition-colors duration-200
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                        motion-reduce:transition-none
                        ${
                          active
                            ? "border-brand bg-brand text-brand-on"
                            : `
                                border-line bg-canvas text-ink
                                hover:border-brand
                                hover:bg-brand-soft
                                hover:text-brand-text
                              `
                        }
                      `}
                    >
                      {active && <BrandIcon name="check" size={14} />}

                      {formatSlotRange(slot.startDateTime, slot.endDateTime)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : (
            <div
              className="
                flex flex-col items-center gap-3
                rounded-card border border-dashed
                border-line-strong bg-canvas
                px-5 py-8 text-center
              "
            >
              <div
                className="
                  flex h-12 w-12 items-center
                  justify-center rounded-xl
                  bg-brand-soft text-brand-text
                "
              >
                <BrandIcon name="clock" size={24} />
              </div>

              <h3 className="!text-base !font-bold !text-ink">
                No available times
              </h3>

              <p className="max-w-sm text-sm leading-6 text-muted">
                {current.closureReason === "SALON_CLOSED"
                  ? "The salon is closed on this date."
                  : current.closureReason === "HOLIDAY"
                    ? "The salon is closed for a holiday."
                    : "No alternative appointment times are available on this date."}
              </p>

              <span className="text-xs text-muted">
                Please select another date.
              </span>
            </div>
          )}

          {/* Selected appointment preview */}

          {validSelection && (
            <div
              className="
                flex min-w-0 flex-col gap-3
                rounded-card border border-brand/30
                bg-brand-soft p-4
              "
            >
              <div className="flex items-center gap-2">
                <BrandIcon name="check" size={18} className="text-brand-text" />

                <p className="text-xs font-bold text-brand-text">
                  New appointment schedule
                </p>
              </div>

              <p className="text-base font-bold text-ink">
                {formatBookingDate(selectedTime)}
              </p>

              <p className="text-sm text-muted">
                {formatSlotRange(selectedTime, selectedSlot.endDateTime)} · IST
              </p>
            </div>
          )}
        </>
      )}

      <FormError message={error} />

      {/* Rescheduling actions */}

      <div
        className="
          flex flex-col gap-3
          border-t border-line pt-5
          sm:flex-row sm:flex-wrap
        "
      >
        <Button
          loading={busy}
          disabled={busy || !validSelection || !canManageSchedule(appointment)}
          onClick={() => onSubmit(selectedTime)}
        >
          {!busy && <BrandIcon name="check" size={17} />}

          {busy ? "Rescheduling..." : "Confirm new schedule"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Keep original appointment
        </Button>
      </div>
    </section>
  );
}

// ============================================================
// CANCELLATION PANEL
// ============================================================

function CancellationPanel({ busy, error, onSubmit, onCancel }) {
  const [reason, setReason] = useState("");

  return (
    <section className={`${CARD} !border-danger/20`}>
      <SectionHeading
        icon="info"
        title="Cancel appointment?"
        description="Confirm the cancellation of this booking."
        danger
      />

      <Notice warning title="Cancellation information">
        Cancelling releases the reserved appointment time. The historical
        appointment record will be preserved.
      </Notice>

      <label className="flex min-w-0 flex-col gap-3">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-ink">
            Cancellation reason
          </span>

          <span className="text-xs text-muted">Optional</span>
        </span>

        <textarea
          rows={4}
          disabled={busy}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Enter the reason for cancellation..."
          className={`${FIELD} resize-y leading-6`}
        />
      </label>

      <div
        className="
          flex items-start gap-3
          rounded-xl bg-secondary p-4
        "
      >
        <BrandIcon name="shield" size={19} className="mt-0.5 text-muted" />

        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs font-bold text-ink">Payment refunds</p>

          <p className="text-xs leading-5 text-muted">
            Cancelling an appointment does not initiate a payment refund. Refund
            processing is not implemented in the current system.
          </p>
        </div>
      </div>

      <FormError message={error} />

      <div
        className="
          flex flex-col gap-3
          border-t border-line pt-5
          sm:flex-row sm:flex-wrap
        "
      >
        <Button
          variant="danger"
          loading={busy}
          disabled={busy}
          onClick={() => onSubmit(reason.trim())}
          className="!border-danger"
        >
          {busy ? "Cancelling..." : "Confirm cancellation"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Keep appointment
        </Button>
      </div>
    </section>
  );
}

// ============================================================
// COMPLETION / NO-SHOW PANEL
// ============================================================

function StatusPanel({ status, busy, error, onSubmit, onCancel }) {
  const completing = status === "COMPLETED";

  return (
    <section className={CARD}>
      <SectionHeading
        icon={completing ? "check" : "info"}
        title={
          completing ? "Complete appointment?" : "Mark appointment as no-show?"
        }
        description={
          completing
            ? "Confirm that the customer attended and the treatment was completed."
            : "Confirm that the customer did not attend the scheduled appointment."
        }
        danger={!completing}
      />

      {completing && (
        <div
          className="
            flex items-start gap-3
            rounded-xl border border-success/20
            bg-success-soft p-4
          "
        >
          <BrandIcon name="mail" size={20} className="mt-0.5 text-success" />

          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-xs font-bold text-success">
              Automatic invoice generation
            </p>

            <p className="text-sm leading-6 text-muted">
              Completing a paid appointment triggers backend invoice generation
              and email delivery.
            </p>
          </div>
        </div>
      )}

      <Notice warning title="Permanent status change">
        This status change cannot be reversed through the available appointment
        management controls.
      </Notice>

      <FormError message={error} />

      <div
        className="
          flex flex-col gap-3
          border-t border-line pt-5
          sm:flex-row sm:flex-wrap
        "
      >
        <Button
          variant={completing ? "primary" : "danger"}
          loading={busy}
          disabled={busy}
          onClick={() => onSubmit(status)}
        >
          {!busy && (
            <BrandIcon name={completing ? "check" : "close"} size={17} />
          )}

          {busy
            ? "Updating..."
            : completing
              ? "Confirm completion"
              : "Confirm no-show"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}

// ============================================================
// APPOINTMENT SUMMARY CARD
// ============================================================

function AppointmentSummary({ appointment }) {
  return (
    <article className={CARD}>
      {/* Treatment and appointment status */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div
            className="
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-2xl bg-brand text-brand-on
            "
          >
            <BrandIcon name="scissors" size={27} />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <p
              className="
                text-[10px] font-bold uppercase
                tracking-[0.14em] text-brand-text
              "
            >
              BOOKED TREATMENT
            </p>

            <h2
              className="
                break-words font-display
                !text-2xl !font-extrabold
                !tracking-tight !text-ink
              "
            >
              {appointment.serviceName ||
                appointment.service?.name ||
                "Salon appointment"}
            </h2>
          </div>
        </div>

        <AppointmentStatus status={appointment.status} />
      </div>

      {/* Appointment date and time */}

      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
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
            <BrandIcon name="calendar" size={21} />
          </span>

          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-xs font-medium text-muted">Appointment date</p>

            <p className="text-sm font-bold leading-6 text-ink">
              {formatBookingDate(appointment.startDateTime)}
            </p>
          </div>
        </div>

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
            <BrandIcon name="clock" size={21} />
          </span>

          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-xs font-medium text-muted">
              Scheduled time (IST)
            </p>

            <p className="text-sm font-bold leading-6 text-ink">
              {formatSlotRange(
                appointment.startDateTime,
                appointment.endDateTime,
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Additional appointment details */}

      <dl className="border-t border-line pt-2">
        <DetailRow
          label="Service duration"
          value={formatDuration(Number(appointment.durationMinutes))}
        />

        <DetailRow
          label="Buffer time"
          value={
            appointment.bufferMinutes != null
              ? `${appointment.bufferMinutes} min`
              : "—"
          }
        />

        <DetailRow
          label="Created on"
          value={
            appointment.createdAt
              ? formatBookingDate(appointment.createdAt)
              : "—"
          }
        />
      </dl>

      {/* Customer notes */}

      {appointment.notes && (
        <div
          className="
            flex min-w-0 flex-col gap-2
            rounded-xl border border-line
            bg-canvas p-4
          "
        >
          <div className="flex items-center gap-2">
            <BrandIcon name="info" size={17} className="text-brand-text" />

            <p className="text-xs font-bold text-ink">Customer notes</p>
          </div>

          <p className="whitespace-pre-line break-words text-sm leading-7 text-muted">
            {appointment.notes}
          </p>
        </div>
      )}

      {appointment.cancellationReason && (
        <Notice warning title="Cancellation reason">
          {appointment.cancellationReason}
        </Notice>
      )}
    </article>
  );
}

// ============================================================
// CONTACT INFORMATION CARD
// ============================================================

function ContactCard({ title, name, idLabel, id, email, phone }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";

  return (
    <section className={CARD}>
      <h2 className="font-display !text-lg !font-extrabold !text-ink">
        {title}
      </h2>

      <div
        className="
          flex min-w-0 items-center gap-4
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div
          aria-hidden="true"
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft
            text-base font-extrabold text-brand-text
          "
        >
          {initials}
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <p className="break-words text-sm font-bold text-ink">{name}</p>

          <p className="text-xs text-muted">
            {idLabel}: {id ?? "—"}
          </p>
        </div>
      </div>

      <dl>
        <DetailRow label="Name" value={name} />
        <DetailRow label={idLabel} value={id} />
        <DetailRow label="Email" value={email} />
        <DetailRow label="Phone" value={phone} />
      </dl>
    </section>
  );
}

// ============================================================
// PAYMENT INFORMATION CARD
// ============================================================

function PaymentInformation({ appointment }) {
  const payment = appointment.payment;

  const paymentStatus = payment?.status || appointment.paymentStatus;

  return (
    <section className={CARD}>
      <SectionHeading
        icon="shield"
        title="Payment information"
        description="Appointment pricing and payment transaction details."
      />

      {/* Payment amount */}

      <div
        className="
          flex min-w-0 flex-wrap
          items-center justify-between gap-5
          rounded-card border border-line
          bg-canvas p-5
        "
      >
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted">
            Appointment amount
          </span>

          <p
            className="
              font-display !text-3xl
              !font-extrabold !tracking-tight
              !text-ink
            "
          >
            {formatAmount(appointment.price)}
          </p>

          <span className="text-xs text-muted">Indian Rupees (INR)</span>
        </div>

        <PaymentStatus status={paymentStatus} />
      </div>

      {/* Payment references */}

      <dl>
        <DetailRow
          label="Payment status"
          value={<PaymentStatus status={paymentStatus} />}
        />

        <DetailRow label="Payment reference" value={payment?.id} />

        {payment?.razorpayPaymentId && (
          <DetailRow
            label="Razorpay payment ID"
            value={payment.razorpayPaymentId}
          />
        )}

        <DetailRow label="Payment gateway" value="Razorpay" />

        <DetailRow
          label="Environment"
          value={
            <span
              className="
                inline-flex rounded-full
                bg-warning-soft px-3 py-1.5
                text-xs font-semibold text-warning
              "
            >
              Test mode
            </span>
          }
        />
      </dl>

      <Notice warning title="Demonstration transactions">
        All payment information represents Razorpay test transactions, not
        actual business income.
      </Notice>
    </section>
  );
}

// ============================================================
// MANAGEMENT ACTIONS
// ============================================================

function ManagementActions({ appointment, now, disabled, onSelect }) {
  const scheduleManageable = canManageSchedule(appointment, now);

  const statusManageable = canUpdateStatus(appointment, now);

  return (
    <section className={CARD}>
      <SectionHeading
        icon="grid"
        title="Manage appointment"
        description="Available administrative actions for this booking."
      />

      {scheduleManageable ? (
        <>
          <p className="text-sm leading-6 text-muted">
            Administrators may cancel or reschedule upcoming confirmed
            appointments without the customer two-hour restriction.
          </p>

          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Button
              disabled={disabled}
              onClick={() => onSelect("reschedule")}
              fullWidth
            >
              <BrandIcon name="calendar" size={18} />
              Reschedule appointment
            </Button>

            <Button
              variant="danger"
              disabled={disabled}
              onClick={() => onSelect("cancel")}
              fullWidth
            >
              <BrandIcon name="close" size={18} />
              Cancel appointment
            </Button>
          </div>
        </>
      ) : statusManageable ? (
        <>
          <Notice title="Appointment outcome">
            The scheduled service time has ended. Record the outcome of this
            appointment.
          </Notice>

          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Button
              disabled={disabled}
              onClick={() => onSelect("COMPLETED")}
              fullWidth
            >
              <BrandIcon name="check" size={18} />
              Mark completed
            </Button>

            <Button
              variant="danger"
              disabled={disabled}
              onClick={() => onSelect("NO_SHOW")}
              fullWidth
            >
              <BrandIcon name="close" size={18} />
              Mark no-show
            </Button>
          </div>
        </>
      ) : (
        <Notice title="No management actions available">
          {appointment.status === "CONFIRMED"
            ? "This appointment is in progress. Status updates become available after the scheduled service end time."
            : "Management actions are unavailable for the current appointment status."}
        </Notice>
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

  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const panelRef = useRef(null);

  const current = result?.attempt === attempt ? result : null;

  const appointment = current?.appointment;

  // ==========================================================
  // LOAD APPOINTMENT
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointment() {
      try {
        const data = await getAdminAppointmentById(appointmentId, {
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
          status: getErrorInfo(error).status,
          error: errorMessage(error, "Unable to load appointment details."),
        });
      }
    }

    void loadAppointment();

    return () => controller.abort();
  }, [appointmentId, attempt]);

  // Recalculate action eligibility every 30 seconds.

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // Scroll to the selected management form.

  useEffect(() => {
    if (panel) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [panel]);

  // ==========================================================
  // MANAGEMENT CONTROLS
  // ==========================================================

  function selectPanel(nextPanel) {
    if (actionLock.current) return;

    setActionError("");
    setPanel(nextPanel);
  }

  function refresh() {
    if (actionLock.current || panel) return;

    setActionError("");
    setNow(Date.now());
    setAttempt((value) => value + 1);
  }

  // ==========================================================
  // APPOINTMENT MUTATIONS
  // ==========================================================

  async function performAction(action, successMessage) {
    if (actionLock.current) return;

    actionLock.current = true;

    setBusy(true);
    setActionError("");

    try {
      await action();

      showToast(successMessage, "success");

      setPanel(null);
      setNow(Date.now());

      // Reload authoritative appointment information.

      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to update appointment."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  function handleCancellation(cancellationReason) {
    if (!canManageSchedule(appointment)) {
      setActionError("Only upcoming confirmed appointments can be cancelled.");

      return;
    }

    return performAction(
      () =>
        cancelAdminAppointment(appointment.id, {
          cancellationReason,
        }),
      "Appointment cancelled successfully.",
    );
  }

  function handleReschedule(startDateTime) {
    if (
      !canManageSchedule(appointment) ||
      !(Date.parse(startDateTime) > Date.now()) ||
      Date.parse(startDateTime) === Date.parse(appointment.startDateTime)
    ) {
      setActionError("Select a valid future appointment time.");

      return;
    }

    return performAction(
      () =>
        rescheduleAdminAppointment(appointment.id, {
          startDateTime,
        }),
      "Appointment rescheduled successfully.",
    );
  }

  function handleStatusUpdate(status) {
    if (
      !canUpdateStatus(appointment) ||
      !["COMPLETED", "NO_SHOW"].includes(status)
    ) {
      setActionError(
        "Only confirmed appointments whose service time has ended can be updated.",
      );

      return;
    }

    return performAction(
      () => updateAdminAppointmentStatus(appointment.id, status),
      status === "COMPLETED"
        ? "Appointment marked as completed."
        : "Appointment marked as no-show.",
    );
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
      <section className={CARD}>
        <SectionHeading icon="info" title="Appointment unavailable" danger />

        <FormError
          message={
            unavailable
              ? "This appointment does not exist or cannot be accessed."
              : current.error
          }
        />

        {!unavailable && (
          <Button variant="secondary" onClick={refresh} className="self-start">
            Try again
          </Button>
        )}
      </section>
    );
  }

  // ==========================================================
  // APPOINTMENT INFORMATION
  // ==========================================================

  const customer = appointment.customer?.user || appointment.customer;

  const customerName =
    customer?.name || appointment.customerName || "Not specified";

  const staffName =
    appointment.staff?.user?.name || appointment.staffName || "Not specified";

  const controlsDisabled = busy || Boolean(panel);

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Page heading */}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <span
            className="
              text-[11px] font-bold uppercase
              tracking-eyebrow text-brand-text
            "
          >
            APPOINTMENT MANAGEMENT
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
            <strong className="font-semibold text-ink">
              #{appointment.id}
            </strong>
          </p>
        </div>

        <Button
          variant="secondary"
          disabled={controlsDisabled}
          onClick={refresh}
        >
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
          >
            <path d="M20 11a8 8 0 1 0-2 6" />
            <path d="M20 4v7h-7" />
          </svg>
          Refresh
        </Button>
      </header>

      {/* Appointment overview */}

      <AppointmentSummary appointment={appointment} />

      {/* Customer and professional information */}

      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        <ContactCard
          title="Customer information"
          name={customerName}
          idLabel="User ID"
          id={appointment.customerId ?? customer?.id}
          email={customer?.email}
          phone={customer?.phone}
        />

        <ContactCard
          title="Assigned professional"
          name={staffName}
          idLabel="Staff ID"
          id={appointment.staffId ?? appointment.staff?.id}
          email={appointment.staff?.user?.email}
          phone={appointment.staff?.user?.phone}
        />
      </div>

      {/* Payment information */}

      <PaymentInformation appointment={appointment} />

      {/* Management controls */}

      <ManagementActions
        appointment={appointment}
        now={now}
        disabled={controlsDisabled}
        onSelect={selectPanel}
      />

      {/* Explicit management confirmation */}

      {panel && (
        <div ref={panelRef} className="min-w-0 scroll-mt-28">
          {panel === "reschedule" ? (
            <ReschedulePanel
              appointment={appointment}
              busy={busy}
              error={actionError}
              onSubmit={handleReschedule}
              onCancel={() => selectPanel(null)}
            />
          ) : panel === "cancel" ? (
            <CancellationPanel
              busy={busy}
              error={actionError}
              onSubmit={handleCancellation}
              onCancel={() => selectPanel(null)}
            />
          ) : (
            <StatusPanel
              status={panel}
              busy={busy}
              error={actionError}
              onSubmit={handleStatusUpdate}
              onCancel={() => selectPanel(null)}
            />
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// MAIN ADMIN APPOINTMENT DETAILS PAGE
// ============================================================

export default function AdminAppointmentDetailsPage() {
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
        <Link
          to="/admin/appointments"
          className={`
            ${FOCUS}
            inline-flex min-h-[42px]
            items-center justify-center gap-2
            rounded-xl border border-line
            bg-surface px-4 py-2.5
            text-sm font-semibold !text-ink
            transition-colors duration-200
            hover:border-brand
            hover:bg-brand-soft
            hover:!text-brand-text
            motion-reduce:transition-none
          `}
        >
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
        <section className={CARD}>
          <SectionHeading
            icon="info"
            title="Invalid appointment reference"
            danger
          />

          <FormError message="The provided appointment reference is invalid." />
        </section>
      )}
    </section>
  );
}
