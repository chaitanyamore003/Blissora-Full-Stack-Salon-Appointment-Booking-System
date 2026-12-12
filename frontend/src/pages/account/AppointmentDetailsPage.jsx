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

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const PRIMARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center gap-2
  rounded-xl bg-brand px-5 py-3 text-sm font-semibold
  !text-white transition-colors hover:bg-brand-hover
  disabled:cursor-not-allowed disabled:opacity-50
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center gap-2
  rounded-xl border border-line bg-surface px-5 py-3
  text-sm font-semibold !text-ink transition-colors
  hover:border-brand-accent hover:bg-brand-soft
  disabled:cursor-not-allowed disabled:opacity-50
`;

const FIELD = `
  ${FOCUS}
  min-h-[44px] w-full rounded-xl border border-line
  bg-surface px-4 py-3 text-sm text-ink
  disabled:opacity-50
`;

const CARD = `
  flex min-w-0 flex-col gap-5 rounded-[18px]
  border border-line bg-surface p-5 shadow-soft sm:p-6
`;

const TWO_HOURS = 2 * 60 * 60 * 1000;

// ============================================================
// APPOINTMENT HELPERS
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

// ============================================================
// SHARED UI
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
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </svg>
  );
}

function DetailRow({ label, value }) {
  return (
    <div
      className="
      flex items-start justify-between gap-4
      border-b border-line py-3 last:border-b-0
    "
    >
      <dt className="shrink-0 text-sm text-muted">{label}</dt>

      <dd className="min-w-0 break-words text-right text-sm font-semibold text-ink">
        {value ?? "—"}
      </dd>
    </div>
  );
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

      <div className="min-w-0">{children}</div>
    </div>
  );
}

function LoadingState() {
  return (
    <div
      role="status"
      aria-label="Loading appointment"
      className={`${CARD} animate-pulse motion-reduce:animate-none`}
    >
      <div className="h-8 w-2/3 rounded-lg bg-line" />

      {Array.from({ length: 6 }, (_, index) => (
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
// INVOICE AND BILLING
// ============================================================

function InvoicePanel({ appointment, busy, downloading, error, onDownload }) {
  const available = canDownloadInvoice(appointment);

  const paymentStatus = appointment.payment?.status;

  let description =
    "Your invoice becomes available after your appointment is completed and payment is verified.";

  if (available) {
    description =
      "Your appointment invoice is available. Download the PDF generated by Blissora.";
  } else if (appointment.status === "COMPLETED") {
    description =
      "Your appointment is completed, but its paid status could not be verified. Refresh the appointment details to check again.";
  } else if (appointment.status === "PENDING_PAYMENT") {
    description =
      "An invoice cannot be generated until payment is verified and the appointment is completed.";
  } else if (["CANCELLED", "EXPIRED", "NO_SHOW"].includes(appointment.status)) {
    description = "An invoice is not available for this appointment status.";
  }

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="
            flex h-12 w-12 shrink-0 items-center
            justify-center rounded-xl bg-brand-soft text-brand
          "
          >
            <InvoiceIcon />
          </span>

          <div className="flex flex-col gap-1">
            <h2 className="font-display !text-lg !font-extrabold text-ink">
              Invoice &amp; billing
            </h2>

            <p className="text-xs text-muted">
              Your appointment payment document
            </p>
          </div>
        </div>

        <span
          className={`
            rounded-full px-3 py-1.5
            text-xs font-semibold
            ${
              available
                ? "bg-success-soft text-success"
                : "bg-canvas text-muted"
            }
          `}
        >
          {available ? "Available" : "Not available yet"}
        </span>
      </div>

      <div
        className="
        flex flex-col gap-4 rounded-xl
        border border-line bg-canvas p-4
      "
      >
        <dl>
          <DetailRow label="Booking reference" value={`#${appointment.id}`} />

          <DetailRow label="Document format" value="PDF" />

          <DetailRow
            label="Payment status"
            value={
              {
                PAID: "Paid",
                PENDING: "Pending",
                EXPIRED: "Expired",
              }[paymentStatus] || "Unavailable"
            }
          />

          <DetailRow
            label="Appointment amount"
            value={displayPrice(getPaymentAmount(appointment))}
          />
        </dl>

        <p className="text-xs leading-6 text-muted">{description}</p>

        <button
          type="button"
          disabled={!available || busy}
          onClick={onDownload}
          aria-busy={downloading}
          className={`${PRIMARY} w-full`}
        >
          {downloading ? (
            <span
              className="
              h-4 w-4 animate-spin rounded-full
              border-2 border-white/40 border-t-white
              motion-reduce:animate-none
            "
            />
          ) : (
            <DownloadIcon className="h-[18px] w-[18px]" />
          )}

          {downloading ? "Downloading invoice..." : "Download invoice"}
        </button>

        {available && (
          <p className="text-center text-xs text-muted">
            PDF invoice generated securely by Blissora.
          </p>
        )}
      </div>

      {error && <Notice error>{error}</Notice>}

      <div className="flex items-start gap-2 text-xs leading-5 text-muted">
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={16} />
        </span>

        <p>
          This appointment uses Razorpay Test Mode. No real payment was
          collected.
        </p>
      </div>
    </section>
  );
}

// ============================================================
// RESCHEDULE APPOINTMENT
// ============================================================

function ReschedulePanel({ appointment, busy, onSubmit, onClose }) {
  const { minDate, maxDate } = getBookingDateRange();

  const [date, setDate] = useState(minDate);
  const [selectedTime, setSelectedTime] = useState("");
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const serviceId = appointment.serviceId ?? appointment.service?.id;

  const staffId = appointment.staffId ?? appointment.staff?.id;

  const validAssignment = serviceId != null && staffId != null;

  const requestKey = JSON.stringify([serviceId, staffId, date, attempt]);

  const current = result?.key === requestKey ? result : null;

  const slots = current?.slots || [];

  useEffect(() => {
    if (!validAssignment || !isBookingDateAllowed(date)) {
      return;
    }

    const controller = new AbortController();

    async function loadSlots() {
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

        const available = (professional?.slots || []).filter(
          (slot) =>
            Date.parse(slot.startDateTime) > Date.now() &&
            Date.parse(slot.startDateTime) !==
              Date.parse(appointment.startDateTime),
        );

        setResult({
          key: requestKey,
          slots: available,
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
    appointment.startDateTime,
  ]);

  const validTime = slots.some(
    (slot) =>
      slot.startDateTime === selectedTime &&
      Date.parse(slot.startDateTime) > Date.now(),
  );

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        Reschedule appointment
      </h2>

      <p className="text-sm leading-6 text-muted">
        Choose a new appointment time. Your treatment, professional and original
        price will remain unchanged.
      </p>

      {!validAssignment ? (
        <Notice error>
          The existing treatment or professional could not be identified.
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
              className={FIELD}
              onChange={(event) => {
                const value = event.target.value;

                if (isBookingDateAllowed(value)) {
                  setDate(value);
                  setSelectedTime("");
                }
              }}
            />
          </label>

          {!current ? (
            <Notice>Loading available times…</Notice>
          ) : current.error ? (
            <>
              <Notice error>{current.error}</Notice>

              <button
                type="button"
                disabled={busy}
                className={SECONDARY}
                onClick={() => {
                  setSelectedTime("");
                  setAttempt((value) => value + 1);
                }}
              >
                Refresh availability
              </button>
            </>
          ) : slots.length === 0 ? (
            <Notice>
              No alternative times are available on this date. Please choose
              another date.
            </Notice>
          ) : (
            <div
              role="group"
              aria-label="Available rescheduling times in IST"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3"
            >
              {slots.map((slot) => {
                const active = selectedTime === slot.startDateTime;

                return (
                  <button
                    key={slot.startDateTime}
                    type="button"
                    disabled={
                      busy || Date.parse(slot.startDateTime) <= Date.now()
                    }
                    aria-pressed={active}
                    onClick={() => setSelectedTime(slot.startDateTime)}
                    className={`
                      ${FOCUS}
                      min-h-[44px] rounded-xl border p-3
                      text-sm font-semibold transition-colors
                      disabled:opacity-50
                      ${
                        active
                          ? "border-brand bg-brand !text-white"
                          : "border-line bg-surface text-ink hover:bg-brand-soft"
                      }
                    `}
                  >
                    {formatSlotTime(slot.startDateTime)}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      <p className="text-xs text-muted">
        All appointment times are displayed in IST.
      </p>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!validTime || busy || !canManageAppointment(appointment)}
          onClick={() => onSubmit(selectedTime)}
          className={PRIMARY}
        >
          {busy ? "Rescheduling…" : "Confirm new time"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className={SECONDARY}
        >
          Keep original time
        </button>
      </div>
    </section>
  );
}

// ============================================================
// CANCEL APPOINTMENT
// ============================================================

function CancellationPanel({ busy, onSubmit, onClose }) {
  const [reason, setReason] = useState("");

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-danger">
        Cancel appointment?
      </h2>

      <Notice>
        Your reserved appointment time will be released. This action cannot be
        undone.
      </Notice>

      <label className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-ink">
          Cancellation reason (optional)
        </span>

        <textarea
          rows={3}
          value={reason}
          disabled={busy}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Tell us why you are cancelling..."
          className={`${FIELD} resize-y`}
        />
      </label>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => onSubmit(reason.trim())}
          className={`${PRIMARY} !bg-danger hover:opacity-90`}
        >
          {busy ? "Cancelling…" : "Confirm cancellation"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className={SECONDARY}
        >
          Keep appointment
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

  const [activePanel, setActivePanel] = useState(null);
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [invoiceError, setInvoiceError] = useState("");

  const [now, setNow] = useState(Date.now);

  const actionLock = useRef(false);
  const invoiceRequest = useRef(null);

  const current = result?.attempt === attempt ? result : null;

  const appointment = current?.appointment;

  // Fetch appointment details.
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
          status: getErrorInfo(error).status,
        });
      }
    }

    void loadAppointment();

    return () => controller.abort();
  }, [appointmentId, attempt]);

  // Keep cancellation and rescheduling eligibility current.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // Cancel any pending invoice request when leaving the page.
  useEffect(() => {
    return () => {
      invoiceRequest.current?.abort();
    };
  }, []);

  function refresh() {
    if (actionLock.current) return;

    setActivePanel(null);
    setActionError("");
    setInvoiceError("");
    setNow(Date.now());
    setAttempt((value) => value + 1);
  }

  // ==========================================================
  // APPOINTMENT MUTATIONS
  // ==========================================================

  async function updateAppointment(action, value) {
    if (actionLock.current || !appointment) return;

    if (!canManageAppointment(appointment)) {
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
    if (actionLock.current || !canDownloadInvoice(appointment)) {
      return;
    }

    const controller = new AbortController();

    invoiceRequest.current = controller;
    actionLock.current = true;

    setBusy("invoice");
    setInvoiceError("");

    try {
      // Existing backend endpoint:
      // GET /appointments/:id/invoice
      //
      // The backend generates the PDF using PDFKit.
      const blob = await getAppointmentInvoice(appointment.id, {
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error("The server returned an empty invoice file.");
      }

      // Ensure the response is an actual PDF rather than
      // an unexpected JSON or HTML error response.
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

        // Allow the browser to finish processing the download.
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
  // LOADING AND ERROR STATES
  // ==========================================================

  if (!current) {
    return <LoadingState />;
  }

  if (current.error) {
    const unavailable = [403, 404].includes(current.status);

    return (
      <section className={CARD}>
        <h1 className="font-display !text-xl !font-extrabold text-ink">
          {unavailable
            ? "Appointment unavailable"
            : "Unable to load appointment"}
        </h1>

        <Notice error>
          {unavailable
            ? "This appointment does not exist or is not accessible from your account."
            : current.error}
        </Notice>

        {!unavailable && (
          <button type="button" onClick={refresh} className={SECONDARY}>
            Try again
          </button>
        )}
      </section>
    );
  }

  const staffName =
    appointment.staff?.user?.name || appointment.staffName || "Not specified";

  const canManage = canManageAppointment(appointment, now);

  const details = [
    ["Professional", staffName],

    ["Date", formatBookingDate(appointment.startDateTime)],

    [
      "Time (IST)",
      formatSlotRange(appointment.startDateTime, appointment.endDateTime),
    ],

    ["Duration", formatDuration(Number(appointment.durationMinutes))],

    [
      "Payment status",
      {
        PAID: "Paid",
        PENDING: "Pending",
        EXPIRED: "Expired",
      }[appointment.payment?.status] || "Unavailable",
    ],
  ];

  function openPanel(panel) {
    setActionError("");
    setActivePanel(panel);
  }

  // ==========================================================
  // PAGE CONTENT
  // ==========================================================

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Page heading */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1
            className="
            font-display !text-3xl !font-extrabold
            !tracking-headline text-ink
          "
          >
            Appointment details
          </h1>

          <p className="text-sm text-muted">Reference #{appointment.id}</p>
        </div>

        <button
          type="button"
          disabled={Boolean(busy)}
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

              <p className="text-xs text-muted">Appointment information</p>
            </div>
          </div>

          <AppointmentStatus status={appointment.status} />
        </div>

        <dl className="border-t border-line pt-2">
          {details.map(([label, value]) => (
            <DetailRow key={label} label={label} value={value} />
          ))}
        </dl>

        {appointment.notes && (
          <div className="flex flex-col gap-2 rounded-xl bg-canvas p-4">
            <p className="text-xs font-semibold text-ink">Appointment notes</p>

            <p className="whitespace-pre-line break-words text-sm text-muted">
              {appointment.notes}
            </p>
          </div>
        )}

        {appointment.cancellationReason && (
          <Notice>Cancellation reason: {appointment.cancellationReason}</Notice>
        )}

        {/* Payment summary */}
        <div
          className="
          flex items-center justify-between gap-4
          rounded-xl border border-line bg-brand-soft p-5
        "
        >
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-ink">
              {appointment.payment?.status === "PAID"
                ? "Test amount paid"
                : "Appointment amount"}
            </span>

            <span className="text-xs text-muted">INR · Razorpay Test Mode</span>
          </div>

          <span className="font-display text-2xl font-extrabold text-brand">
            {displayPrice(getPaymentAmount(appointment))}
          </span>
        </div>
      </article>

      {/* Dedicated invoice download section */}
      <InvoicePanel
        appointment={appointment}
        busy={Boolean(busy)}
        downloading={busy === "invoice"}
        error={invoiceError}
        onDownload={downloadInvoice}
      />

      {/* Appointment management */}
      <section className={CARD}>
        <h2 className="font-display !text-lg !font-extrabold text-ink">
          Manage appointment
        </h2>

        {appointment.status === "PENDING_PAYMENT" ? (
          <Notice>
            This reservation is awaiting payment and is not a confirmed
            appointment.
          </Notice>
        ) : canManage ? (
          <>
            <p className="text-sm leading-6 text-muted">
              You can cancel or reschedule your appointment at least two hours
              before its scheduled start.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => openPanel("reschedule")}
                className={SECONDARY}
              >
                Reschedule appointment
              </button>

              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => openPanel("cancel")}
                className={`
                  ${SECONDARY}
                  !text-danger hover:!bg-danger-soft
                `}
              >
                Cancel appointment
              </button>
            </div>
          </>
        ) : (
          <Notice>
            {appointment.status === "CONFIRMED"
              ? "The appointment can no longer be cancelled or rescheduled within the two-hour restriction."
              : "Cancellation and rescheduling are unavailable for this appointment status."}
          </Notice>
        )}

        {actionError && <Notice error>{actionError}</Notice>}
      </section>

      {/* Rescheduling */}
      {canManage && activePanel === "reschedule" && (
        <ReschedulePanel
          appointment={appointment}
          busy={Boolean(busy)}
          onSubmit={(time) => updateAppointment("reschedule", time)}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Cancellation */}
      {canManage && activePanel === "cancel" && (
        <CancellationPanel
          busy={Boolean(busy)}
          onSubmit={(reason) => updateAppointment("cancel", reason)}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Customer reviews */}
      {appointment.status === "COMPLETED" && (
        <AppointmentReview
          key={appointment.id}
          appointmentId={appointment.id}
        />
      )}
    </div>
  );
}

// ============================================================
// PAGE
// ============================================================

export default function AppointmentDetailsPage() {
  const { id } = useParams();

  const validId =
    /^[1-9]\d*$/.test(id || "") && Number.isSafeInteger(Number(id));

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <div>
        <Link to="/account/appointments" className={SECONDARY}>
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
