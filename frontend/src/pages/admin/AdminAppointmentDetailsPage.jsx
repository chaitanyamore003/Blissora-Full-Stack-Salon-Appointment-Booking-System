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
import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  getBookingDateRange,
  isBookingDateAllowed,
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

const CARD = `
  flex min-w-0 flex-col gap-5 rounded-card
  border border-line bg-surface p-5 shadow-soft sm:p-6
`;

const FIELD = `
  min-h-[44px] w-full rounded-xl border border-line
  bg-surface px-3 py-2.5 text-sm text-ink
  outline-none focus:border-brand
  focus:ring-2 focus:ring-brand-accent/30
  disabled:opacity-50
`;

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const PRIMARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl bg-brand px-5 py-3
  text-sm font-semibold !text-white
  transition-colors hover:bg-brand-hover
  disabled:cursor-not-allowed disabled:opacity-50
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:opacity-50
`;

const DANGER = `
  ${PRIMARY}
  !bg-danger hover:opacity-90
`;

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

function Notice({ children, error = false }) {
  return (
    <div
      role={error ? "alert" : undefined}
      className={`
        flex items-start gap-3 rounded-xl p-4
        text-sm leading-6
        ${error ? "bg-danger-soft text-danger" : "bg-brand-soft text-muted"}
      `}
    >
      <span className="mt-0.5 shrink-0">
        <BrandIcon name="info" size={18} />
      </span>

      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div
      className="
      flex items-start justify-between gap-4
      border-b border-line py-3.5 last:border-b-0
    "
    >
      <dt className="text-sm text-muted">{label}</dt>

      <dd
        className="
        min-w-0 break-words text-right
        text-sm font-semibold text-ink
      "
      >
        {value ?? "—"}
      </dd>
    </div>
  );
}

function LoadingState() {
  return (
    <div
      role="status"
      aria-label="Loading appointment details"
      className={`${CARD} animate-pulse motion-reduce:animate-none`}
    >
      <div className="h-8 w-2/3 rounded bg-line" />
      <div className="h-4 w-1/3 rounded bg-brand-soft" />

      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex justify-between gap-4">
          <div className="h-4 w-24 rounded bg-brand-soft" />
          <div className="h-4 w-32 rounded bg-line" />
        </div>
      ))}

      <div className="h-12 rounded-xl bg-brand-soft" />
    </div>
  );
}

// ============================================================
// RESCHEDULING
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

  const validSelection =
    validDate &&
    Date.parse(selectedTime) > Date.now() &&
    slots.some((slot) => slot.startDateTime === selectedTime);

  function reloadAvailability() {
    setSelectedTime("");
    setAttempt((value) => value + 1);
  }

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        Reschedule appointment
      </h2>

      <p className="text-sm leading-6 text-muted">
        Select a new available appointment time. The assigned professional,
        treatment and original appointment price will remain unchanged.
      </p>

      <div className="rounded-xl border border-line bg-canvas p-4">
        <p className="text-xs font-medium text-muted">Current appointment</p>

        <p className="mt-2 text-sm font-semibold text-ink">
          {formatBookingDate(appointment.startDateTime)}
        </p>

        <p className="mt-1 text-xs text-muted">
          {formatSlotRange(appointment.startDateTime, appointment.endDateTime)}
          {" · IST"}
        </p>
      </div>

      {!validAssignment ? (
        <Notice error>
          The assigned treatment or professional could not be identified.
        </Notice>
      ) : (
        <>
          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink">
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

          {!validDate ? (
            <Notice error>
              Select a date within the permitted booking range.
            </Notice>
          ) : !current ? (
            <p role="status" className="text-sm text-muted">
              Checking available appointment times...
            </p>
          ) : current.error ? (
            <>
              <Notice error>{current.error}</Notice>

              <button
                type="button"
                disabled={busy}
                onClick={reloadAvailability}
                className={`${SECONDARY} self-start`}
              >
                Try again
              </button>
            </>
          ) : slots.length ? (
            <fieldset disabled={busy} className="flex flex-col gap-3">
              <legend className="mb-3 text-xs font-semibold text-ink">
                Available times (IST)
              </legend>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
                        min-h-[44px] rounded-xl border
                        px-3 py-3 text-xs font-semibold
                        transition-colors
                        ${
                          active
                            ? "border-brand bg-brand text-white"
                            : "border-line bg-surface text-ink hover:bg-brand-soft"
                        }
                      `}
                    >
                      {formatSlotRange(slot.startDateTime, slot.endDateTime)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : (
            <Notice>
              {current.closureReason === "SALON_CLOSED"
                ? "The salon is closed on this date."
                : current.closureReason === "HOLIDAY"
                  ? "The salon is closed for a holiday."
                  : "No alternative appointment times are available on this date."}
            </Notice>
          )}

          {validSelection && (
            <div className="rounded-xl bg-brand-soft p-4">
              <p className="text-xs font-semibold text-brand">
                New appointment schedule
              </p>

              <p className="mt-2 text-sm font-semibold text-ink">
                {formatBookingDate(selectedTime)}
                {" · "}
                {formatSlotRange(
                  selectedTime,
                  slots.find((slot) => slot.startDateTime === selectedTime)
                    ?.endDateTime,
                )}
              </p>
            </div>
          )}
        </>
      )}

      {error && <Notice error>{error}</Notice>}

      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <button
          type="button"
          disabled={busy || !validSelection || !canManageSchedule(appointment)}
          onClick={() => onSubmit(selectedTime)}
          className={PRIMARY}
        >
          {busy ? "Rescheduling..." : "Confirm new schedule"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={SECONDARY}
        >
          Keep original appointment
        </button>
      </div>
    </section>
  );
}

// ============================================================
// CANCELLATION
// ============================================================

function CancellationPanel({ busy, error, onSubmit, onCancel }) {
  const [reason, setReason] = useState("");

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-danger">
        Cancel appointment?
      </h2>

      <Notice>
        Cancelling releases the reserved appointment time. The historical
        appointment record will be preserved.
      </Notice>

      <label className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-ink">
          Cancellation reason (optional)
        </span>

        <textarea
          rows={4}
          disabled={busy}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Enter the reason for cancellation..."
          className={`${FIELD} resize-y`}
        />
      </label>

      <p className="text-xs leading-5 text-muted">
        Cancelling an appointment does not initiate a payment refund. Refund
        processing is not implemented in the current system.
      </p>

      {error && <Notice error>{error}</Notice>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => onSubmit(reason.trim())}
          className={DANGER}
        >
          {busy ? "Cancelling..." : "Confirm cancellation"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={SECONDARY}
        >
          Keep appointment
        </button>
      </div>
    </section>
  );
}

// ============================================================
// COMPLETION AND NO-SHOW CONFIRMATION
// ============================================================

function StatusPanel({ status, busy, error, onSubmit, onCancel }) {
  const completing = status === "COMPLETED";

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        {completing ? "Complete appointment?" : "Mark appointment as no-show?"}
      </h2>

      <p className="text-sm leading-6 text-muted">
        {completing
          ? "Confirm that the customer attended and the treatment was completed."
          : "Confirm that the customer did not attend the scheduled appointment."}
      </p>

      {completing && (
        <Notice>
          Completing a paid appointment triggers backend invoice generation and
          email delivery.
        </Notice>
      )}

      <p className="text-xs leading-5 text-muted">
        This status change cannot be reversed through the available appointment
        management controls.
      </p>

      {error && <Notice error>{error}</Notice>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => onSubmit(status)}
          className={completing ? PRIMARY : DANGER}
        >
          {busy
            ? "Updating..."
            : completing
              ? "Confirm completion"
              : "Confirm no-show"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={SECONDARY}
        >
          Cancel
        </button>
      </div>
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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (panel) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [panel]);

  function selectPanel(nextPanel) {
    if (actionLock.current) return;

    setActionError("");
    setPanel(nextPanel);
  }

  function refresh() {
    if (actionLock.current) return;

    selectPanel(null);
    setNow(Date.now());
    setAttempt((value) => value + 1);
  }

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

  if (!current) {
    return <LoadingState />;
  }

  if (current.error) {
    const unavailable = [403, 404].includes(current.status);

    return (
      <section className={CARD}>
        <h1 className="font-display !text-xl !font-extrabold text-ink">
          Appointment unavailable
        </h1>

        <Notice error>
          {unavailable
            ? "This appointment does not exist or cannot be accessed."
            : current.error}
        </Notice>

        {!unavailable && (
          <button
            type="button"
            onClick={refresh}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        )}
      </section>
    );
  }

  const customer = appointment.customer?.user || appointment.customer;

  const customerName =
    customer?.name || appointment.customerName || "Not specified";

  const staffName =
    appointment.staff?.user?.name || appointment.staffName || "Not specified";

  const paymentStatus =
    appointment.payment?.status || appointment.paymentStatus;

  const scheduleManageable = canManageSchedule(appointment, now);

  const statusManageable = canUpdateStatus(appointment, now);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Page heading */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1
            className="
            font-display !text-3xl !font-extrabold
            !tracking-headline text-ink
          "
          >
            Appointment details
          </h1>

          <p className="text-sm text-muted">
            Booking reference #{appointment.id}
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={refresh}
          className={SECONDARY}
        >
          Refresh
        </button>
      </header>

      {/* Appointment summary */}
      <article className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="
              flex h-12 w-12 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft text-brand
            "
            >
              <BrandIcon name="scissors" size={24} />
            </span>

            <div className="flex min-w-0 flex-col gap-1">
              <h2
                className="
                break-words font-display !text-xl
                !font-extrabold text-ink
              "
              >
                {appointment.serviceName || "Salon appointment"}
              </h2>

              <p className="text-xs text-muted">Booked treatment</p>
            </div>
          </div>

          <AppointmentStatus status={appointment.status} />
        </div>

        <dl className="border-t border-line pt-2">
          <DetailRow
            label="Appointment date"
            value={formatBookingDate(appointment.startDateTime)}
          />

          <DetailRow
            label="Time (IST)"
            value={formatSlotRange(
              appointment.startDateTime,
              appointment.endDateTime,
            )}
          />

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

        {appointment.notes && (
          <div className="rounded-xl border border-line bg-canvas p-4">
            <p className="text-xs font-semibold text-ink">Customer notes</p>

            <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-muted">
              {appointment.notes}
            </p>
          </div>
        )}

        {appointment.cancellationReason && (
          <Notice>Cancellation reason: {appointment.cancellationReason}</Notice>
        )}
      </article>

      {/* Customer and staff information */}
      <div className="grid gap-4 sm:grid-cols-2">
        <section className={CARD}>
          <h2 className="font-display !text-lg !font-extrabold text-ink">
            Customer information
          </h2>

          <dl>
            <DetailRow label="Name" value={customerName} />

            <DetailRow
              label="User ID"
              value={appointment.customerId ?? customer?.id}
            />

            <DetailRow label="Email" value={customer?.email} />
            <DetailRow label="Phone" value={customer?.phone} />
          </dl>
        </section>

        <section className={CARD}>
          <h2 className="font-display !text-lg !font-extrabold text-ink">
            Assigned professional
          </h2>

          <dl>
            <DetailRow label="Name" value={staffName} />

            <DetailRow
              label="Staff ID"
              value={appointment.staffId ?? appointment.staff?.id}
            />

            <DetailRow label="Email" value={appointment.staff?.user?.email} />

            <DetailRow label="Phone" value={appointment.staff?.user?.phone} />
          </dl>
        </section>
      </div>

      {/* Payment information */}
      <section className={CARD}>
        <h2 className="font-display !text-lg !font-extrabold text-ink">
          Payment information
        </h2>

        <div
          className="
          flex items-center justify-between gap-4
          rounded-xl bg-brand-soft p-4
        "
        >
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-ink">
              Appointment amount
            </span>

            <span className="text-xs text-muted">INR · Razorpay Test Mode</span>
          </div>

          <span className="font-display text-2xl font-extrabold text-brand">
            {formatAmount(appointment.price)}
          </span>
        </div>

        <dl>
          <DetailRow
            label="Payment status"
            value={paymentStatus || "Unavailable"}
          />

          <DetailRow
            label="Payment reference"
            value={appointment.payment?.id}
          />

          {appointment.payment?.razorpayPaymentId && (
            <DetailRow
              label="Razorpay payment ID"
              value={appointment.payment.razorpayPaymentId}
            />
          )}
        </dl>

        <Notice>
          All payment information represents demonstration transactions, not
          actual business income.
        </Notice>
      </section>

      {/* Appointment management */}
      <section className={CARD}>
        <h2 className="font-display !text-lg !font-extrabold text-ink">
          Manage appointment
        </h2>

        {scheduleManageable ? (
          <>
            <p className="text-sm leading-6 text-muted">
              Administrators may cancel or reschedule upcoming confirmed
              appointments without the customer two-hour restriction.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => selectPanel("reschedule")}
                className={PRIMARY}
              >
                Reschedule appointment
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => selectPanel("cancel")}
                className={`${SECONDARY} !text-danger`}
              >
                Cancel appointment
              </button>
            </div>
          </>
        ) : statusManageable ? (
          <>
            <Notice>
              The scheduled service time has ended. Record the outcome of this
              appointment.
            </Notice>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => selectPanel("COMPLETED")}
                className={PRIMARY}
              >
                <BrandIcon name="check" size={18} />
                Mark completed
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => selectPanel("NO_SHOW")}
                className={`${SECONDARY} !text-danger`}
              >
                Mark no-show
              </button>
            </div>
          </>
        ) : (
          <Notice>
            {appointment.status === "CONFIRMED"
              ? "This appointment is in progress. Status updates become available after the scheduled service end time."
              : "Management actions are unavailable for the current appointment status."}
          </Notice>
        )}
      </section>

      {/* Explicit action confirmation */}
      {panel && (
        <div ref={panelRef} className="scroll-mt-28">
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
// MAIN PAGE
// ============================================================

export default function AdminAppointmentDetailsPage() {
  const { id } = useParams();

  const validId =
    /^[1-9]\d*$/.test(id || "") && Number.isSafeInteger(Number(id));

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <div>
        <Link to="/admin/appointments" className={SECONDARY}>
          <span className="rotate-180">
            <BrandIcon name="arrow" size={16} />
          </span>
          All appointments
        </Link>
      </div>

      {validId ? (
        <AppointmentDetails key={id} appointmentId={id} />
      ) : (
        <Notice error>Invalid appointment reference.</Notice>
      )}
    </section>
  );
}
