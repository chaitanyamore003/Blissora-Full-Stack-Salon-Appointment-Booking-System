import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getStaffAppointmentById,
  updateStaffAppointmentStatus,
} from "../../api/staffWorkspace.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

const CARD = `
  flex min-w-0 flex-col gap-5 rounded-card
  border border-line bg-surface p-5 shadow-soft sm:p-6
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

const STATUS_ACTIONS = {
  COMPLETED: {
    title: "Complete appointment?",
    description:
      "Confirm that the customer attended and the scheduled treatment was completed.",
    confirmLabel: "Confirm completion",
    successMessage: "Appointment marked as completed.",
  },
  NO_SHOW: {
    title: "Mark appointment as no-show?",
    description:
      "Confirm that the customer did not attend their scheduled appointment.",
    confirmLabel: "Confirm no-show",
    successMessage: "Appointment marked as no-show.",
  },
};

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

function DetailRow({ label, value }) {
  return (
    <div
      className="
      flex items-start justify-between gap-4
      border-b border-line py-3.5 last:border-b-0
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
      className={[
        "flex items-start gap-3 rounded-xl p-4",
        "text-sm leading-6",
        error ? "bg-danger-soft text-danger" : "bg-brand-soft text-muted",
      ].join(" ")}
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
      aria-label="Loading appointment details"
      className={`${CARD} animate-pulse motion-reduce:animate-none`}
    >
      <div className="h-8 w-2/3 rounded bg-line" />
      <div className="h-4 w-1/3 rounded bg-brand-soft" />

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

function StatusConfirmation({ status, busy, onConfirm, onCancel }) {
  const action = STATUS_ACTIONS[status];

  if (!action) return null;

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        {action.title}
      </h2>

      <p className="text-sm leading-6 text-muted">{action.description}</p>

      {status === "COMPLETED" && (
        <Notice>
          Completing a paid appointment triggers invoice generation and email
          delivery through the booking system.
        </Notice>
      )}

      <p className="text-xs leading-5 text-muted">
        This status update cannot be reversed from the staff workspace.
      </p>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={
            status === "NO_SHOW"
              ? `${PRIMARY} !bg-danger hover:opacity-90`
              : PRIMARY
          }
        >
          {busy ? "Updating status…" : action.confirmLabel}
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

function AppointmentDetails({ appointmentId }) {
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);

  const [selectedStatus, setSelectedStatus] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);

  const current = result?.attempt === attempt ? result : null;

  const appointment = current?.appointment;

  // Load the assigned appointment.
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
          status: getErrorInfo(error).status,
          error: errorMessage(error, "Unable to load appointment details."),
        });
      }
    }

    void loadAppointment();

    return () => controller.abort();
  }, [appointmentId, attempt]);

  // Keep time-based status eligibility updated.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  function refresh() {
    if (actionLock.current) return;

    setSelectedStatus(null);
    setActionError("");
    setNow(Date.now());
    setAttempt((previous) => previous + 1);
  }

  function selectStatus(status) {
    if (actionLock.current) return;

    setActionError("");
    setSelectedStatus(status);
  }

  // Update status only after explicit confirmation.
  async function handleStatusUpdate() {
    if (
      actionLock.current ||
      !appointment ||
      !Object.hasOwn(STATUS_ACTIONS, selectedStatus)
    ) {
      return;
    }

    if (!canUpdateStatus(appointment)) {
      setActionError(
        "Only confirmed appointments whose scheduled service time has ended can be updated.",
      );

      return;
    }

    actionLock.current = true;
    setUpdating(true);
    setActionError("");

    try {
      await updateStaffAppointmentStatus(appointment.id, selectedStatus);

      showToast(STATUS_ACTIONS[selectedStatus].successMessage, "success");

      setSelectedStatus(null);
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
            ? "This appointment does not exist or is not assigned to your account."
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

  const customerName =
    appointment.customer?.name ||
    appointment.customer?.user?.name ||
    appointment.customerName ||
    "Not specified";

  const eligible = canUpdateStatus(appointment, now);

  const details = [
    ["Customer", customerName],
    ["Appointment date", formatBookingDate(appointment.startDateTime)],
    [
      "Time (IST)",
      formatSlotRange(appointment.startDateTime, appointment.endDateTime),
    ],
    ["Duration", formatDuration(appointment.durationMinutes)],
  ];

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Page heading */}
      <header
        className="
        flex flex-wrap items-start
        justify-between gap-4
      "
      >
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
          disabled={updating}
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

              <p className="text-xs text-muted">Assigned treatment</p>
            </div>
          </div>

          <AppointmentStatus status={appointment.status} />
        </div>

        <dl className="border-t border-line pt-2">
          {details.map(([label, value]) => (
            <DetailRow key={label} label={label} value={value} />
          ))}
        </dl>

        {/* Customer booking notes */}
        {appointment.notes && (
          <div
            className="
            flex flex-col gap-2 rounded-xl
            border border-line bg-canvas p-4
          "
          >
            <p className="text-xs font-semibold text-ink">Appointment notes</p>

            <p className="whitespace-pre-line break-words text-sm leading-6 text-muted">
              {appointment.notes}
            </p>
          </div>
        )}

        {appointment.cancellationReason && (
          <Notice>Cancellation reason: {appointment.cancellationReason}</Notice>
        )}

        {/* Stored appointment amount, when returned */}
        {appointment.price != null && (
          <div
            className="
            flex items-center justify-between gap-4
            rounded-xl border border-line bg-brand-soft p-4
          "
          >
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-ink">
                Appointment amount
              </span>

              <span className="text-xs text-muted">INR · Test Mode</span>
            </div>

            <span className="font-display text-2xl font-extrabold text-brand">
              {formatPrice(appointment.price)}
            </span>
          </div>
        )}
      </article>

      {/* Appointment status management */}
      <section className={CARD}>
        <h2 className="font-display !text-lg !font-extrabold text-ink">
          Manage appointment status
        </h2>

        {eligible ? (
          <>
            <div
              className="
              flex items-start gap-3 rounded-xl
              bg-warning-soft p-4 text-warning
            "
            >
              <span className="mt-0.5 shrink-0">
                <BrandIcon name="info" size={18} />
              </span>

              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold">Awaiting status update</p>

                <p className="text-xs leading-5">
                  The scheduled service time has ended. Please record the
                  outcome of this appointment.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={updating}
                onClick={() => selectStatus("COMPLETED")}
                className={PRIMARY}
              >
                <BrandIcon name="check" size={18} />
                Mark completed
              </button>

              <button
                type="button"
                disabled={updating}
                onClick={() => selectStatus("NO_SHOW")}
                className={`
                  ${SECONDARY}
                  !text-danger hover:!bg-danger-soft
                `}
              >
                Mark no-show
              </button>
            </div>
          </>
        ) : (
          <Notice>
            {appointment.status === "CONFIRMED"
              ? "Status updates become available after the scheduled service end time."
              : "Status updates are unavailable for this appointment status."}
          </Notice>
        )}

        {actionError && <Notice error>{actionError}</Notice>}
      </section>

      {/* Explicit status confirmation */}
      {eligible && selectedStatus && (
        <StatusConfirmation
          status={selectedStatus}
          busy={updating}
          onConfirm={handleStatusUpdate}
          onCancel={() => selectStatus(null)}
        />
      )}
    </div>
  );
}

export default function StaffAppointmentDetailsPage() {
  const { id } = useParams();

  const validId =
    /^[1-9]\d*$/.test(id || "") && Number.isSafeInteger(Number(id));

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <div>
        <Link to="/staff/appointments" className={SECONDARY}>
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
