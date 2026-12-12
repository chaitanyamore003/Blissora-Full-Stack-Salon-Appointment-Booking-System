import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getStaffAppointments } from "../../api/staffWorkspace.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
} from "../../utils/booking";

const PAGE_SIZE = 10;

// ============================================================
// APPOINTMENT FILTERS
// ============================================================

const STATUS_OPTIONS = [
  { value: "", label: "All appointments" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PENDING_PAYMENT", label: "Pending payment" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "NO_SHOW", label: "No-show" },
  { value: "EXPIRED", label: "Expired" },
];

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

const PRIMARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center
  justify-center gap-2 rounded-xl
  border border-transparent bg-brand
  px-5 py-2.5 text-sm font-semibold
  !text-brand-on transition-colors duration-200
  hover:bg-brand-hover
  motion-reduce:transition-none
`;

const SECONDARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center
  justify-center gap-2 rounded-xl
  border border-line bg-surface
  px-5 py-2.5 text-sm font-semibold
  !text-ink transition-colors duration-200
  hover:border-brand hover:bg-brand-soft
  hover:!text-brand-text
  motion-reduce:transition-none
`;

const NUMBER_FORMAT = new Intl.NumberFormat("en-IN");

// ============================================================
// HELPERS
// ============================================================

function parseInteger(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function getCustomerName(appointment) {
  return (
    appointment.customer?.name ||
    appointment.customer?.user?.name ||
    appointment.customerName ||
    "Customer"
  );
}

function getServiceName(appointment) {
  return (
    appointment.serviceName || appointment.service?.name || "Salon appointment"
  );
}

function getAppointmentPath(appointment) {
  return `/staff/appointments/${encodeURIComponent(appointment.id)}`;
}

function isReadyToUpdate(appointment, now) {
  const endTime = Date.parse(appointment.endDateTime);

  return (
    appointment.status === "CONFIRMED" &&
    Number.isFinite(endTime) &&
    endTime <= now
  );
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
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
// PAGE HEADER
// ============================================================

function PageHeader({ loading, onRefresh }) {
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
          id="staff-appointments-title"
          className="
            font-display !text-3xl
            !font-extrabold !tracking-headline
            !text-ink sm:!text-4xl
          "
        >
          My appointments
          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          View your assigned bookings, prepare for upcoming salon visits and
          manage appointment outcomes.
        </p>
      </div>

      <Button variant="secondary" disabled={loading} onClick={onRefresh}>
        <RefreshIcon />
        Refresh appointments
      </Button>
    </header>
  );
}

// ============================================================
// APPOINTMENT STATUS FILTERS
// ============================================================

function AppointmentFilters({ status, onChange }) {
  const selectedOption = STATUS_OPTIONS.find(
    (option) => option.value === status,
  );

  return (
    <section aria-labelledby="appointment-filters-title" className={CARD}>
      {/* Filters heading */}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="grid" size={22} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <h2
              id="appointment-filters-title"
              className="
                font-display !text-lg
                !font-extrabold !text-ink
              "
            >
              Filter appointments
            </h2>

            <p className="text-xs leading-5 text-muted">
              Choose an appointment status to find the bookings you want to
              manage.
            </p>
          </div>
        </div>

        {status && (
          <span
            className="
              rounded-full bg-brand-soft
              px-3 py-1.5 text-xs
              font-semibold text-brand-text
            "
          >
            {selectedOption?.label}
          </span>
        )}
      </header>

      {/* Status filter buttons */}

      <div
        role="group"
        aria-label="Appointment status filters"
        className="flex min-w-0 flex-wrap gap-2.5"
      >
        {STATUS_OPTIONS.map((option) => {
          const active = status === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={`
                ${FOCUS}
                inline-flex min-h-[40px]
                items-center justify-center gap-2
                rounded-full border px-4 py-2.5
                text-xs font-semibold
                transition-colors duration-200
                motion-reduce:transition-none

                ${
                  active
                    ? "border-brand bg-brand text-brand-on"
                    : `
                        border-line bg-canvas text-muted
                        hover:border-brand
                        hover:bg-brand-soft
                        hover:text-brand-text
                      `
                }
              `}
            >
              {active && <BrandIcon name="check" size={14} />}

              {option.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ============================================================
// CURRENT PAGE SUMMARY
// ============================================================

function PageSummary({ appointments, now }) {
  const confirmedCount = appointments.filter(
    (appointment) => appointment.status === "CONFIRMED",
  ).length;

  const readyCount = appointments.filter((appointment) =>
    isReadyToUpdate(appointment, now),
  ).length;

  const stats = [
    {
      label: "Appointments on this page",
      value: appointments.length,
      icon: "calendar",
      tone: "bg-brand-soft text-brand-text",
    },
    {
      label: "Confirmed on this page",
      value: confirmedCount,
      icon: "check",
      tone: "bg-success-soft text-success",
    },
    {
      label: "Awaiting status update",
      value: readyCount,
      icon: "clock",
      tone: "bg-warning-soft text-warning",
    },
  ];

  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-3">
      {stats.map((stat) => (
        <article
          key={stat.label}
          className="
            flex min-w-0 items-start gap-3
            rounded-card border border-line
            bg-surface p-4 shadow-card
          "
        >
          <span
            className={`
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl ${stat.tone}
            `}
          >
            <BrandIcon name={stat.icon} size={21} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs leading-5 text-muted">{stat.label}</span>

            <p
              className="
                font-display !text-2xl
                !font-extrabold !tracking-tight
                tabular-nums !text-ink
              "
            >
              {NUMBER_FORMAT.format(stat.value)}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}

// ============================================================
// RESULTS TOOLBAR
// ============================================================

function ResultsToolbar({ loading, error, total, count, filtered, onClear }) {
  const resultCount = total ?? count;

  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface px-4 py-3
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <BrandIcon name="calendar" size={20} className="text-brand-text" />

        <p role="status" className="text-sm text-muted">
          {loading ? (
            "Loading appointments..."
          ) : error ? (
            "Appointments unavailable"
          ) : (
            <>
              <strong className="font-bold tabular-nums text-ink">
                {NUMBER_FORMAT.format(resultCount)}
              </strong>{" "}
              {resultCount === 1 ? "appointment" : "appointments"}{" "}
              {total != null ? "found" : "loaded"}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {filtered && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            <BrandIcon name="close" size={14} />
            Clear filter
          </Button>
        )}

        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-secondary
            px-3 py-1.5 text-xs
            font-medium text-muted
          "
        >
          <BrandIcon name="clock" size={14} />
          All times in IST
        </span>
      </div>
    </div>
  );
}

// ============================================================
// CUSTOMER AVATAR
// ============================================================

function CustomerAvatar({ name }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "C";

  return (
    <span
      aria-hidden="true"
      className="
        flex h-10 w-10 shrink-0
        items-center justify-center
        rounded-xl bg-brand-soft
        text-sm font-bold text-brand-text
      "
    >
      {initials}
    </span>
  );
}

// ============================================================
// APPOINTMENT SCHEDULE ITEM
// ============================================================

function ScheduleItem({ icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span
        className="
          flex h-9 w-9 shrink-0
          items-center justify-center
          rounded-lg bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name={icon} size={18} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <dt className="text-xs text-muted">{label}</dt>

        <dd className="break-words text-sm font-semibold leading-5 text-ink">
          {value}
        </dd>
      </div>
    </div>
  );
}

// ============================================================
// STATUS UPDATE NOTICE
// ============================================================

function StatusUpdateNotice() {
  return (
    <div
      className="
        flex min-w-0 items-start gap-3
        rounded-xl border border-warning/20
        bg-warning-soft p-4
      "
    >
      <BrandIcon
        name="info"
        size={19}
        className="mt-0.5 shrink-0 text-warning"
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-xs font-bold text-warning">Awaiting status update</p>

        <p className="text-xs leading-6 text-muted">
          The scheduled service time has ended. Open the appointment details to
          mark this visit as completed or no-show.
        </p>
      </div>
    </div>
  );
}

// ============================================================
// APPOINTMENT CARD
// ============================================================

function AppointmentCard({ appointment, now }) {
  const readyToUpdate = isReadyToUpdate(appointment, now);

  const customerName = getCustomerName(appointment);

  const detailsPath = getAppointmentPath(appointment);

  return (
    <article
      className={`
        flex min-w-0 flex-col
        overflow-hidden rounded-panel
        border bg-surface text-ink
        shadow-card transition-colors duration-200
        motion-reduce:transition-none

        ${
          readyToUpdate
            ? "border-warning/30 hover:border-warning"
            : "border-line hover:border-line-strong"
        }
      `}
    >
      {/* Appointment reference and status */}

      <header
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-3 border-b
          border-line bg-canvas px-5 py-4
          sm:px-6
        "
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="
              h-2 w-2 shrink-0 rounded-full bg-brand
            "
          />

          <Link
            to={detailsPath}
            className={`
              ${FOCUS}
              rounded text-xs font-bold
              !text-brand-text hover:underline
            `}
          >
            Appointment #{appointment.id}
          </Link>
        </div>

        <AppointmentStatus status={appointment.status} />
      </header>

      {/* Main appointment content */}

      <div className="flex min-w-0 flex-1 flex-col gap-5 p-5 sm:p-6">
        {/* Treatment information */}

        <div className="flex min-w-0 items-start gap-4">
          <span
            className="
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-2xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="scissors" size={27} />
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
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
                !text-xl !font-extrabold
                !tracking-tight !text-ink
              "
            >
              {getServiceName(appointment)}
            </h2>
          </div>
        </div>

        {/* Customer information */}

        <div
          className="
            flex min-w-0 items-center gap-3
            rounded-card border border-line
            bg-canvas p-4
          "
        >
          <CustomerAvatar name={customerName} />

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[11px] text-muted">Assigned customer</span>

            <span className="break-words text-sm font-bold text-ink">
              {customerName}
            </span>
          </div>

          <BrandIcon name="user" size={19} className="text-muted" />
        </div>

        {/* Appointment schedule */}

        <dl
          className="
            grid min-w-0 gap-4
            rounded-card border border-line
            bg-canvas p-4
            sm:grid-cols-2
            2xl:grid-cols-3
          "
        >
          <ScheduleItem
            icon="calendar"
            label="Appointment date"
            value={formatBookingDate(appointment.startDateTime)}
          />

          <ScheduleItem
            icon="clock"
            label="Scheduled time (IST)"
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

        {/* Status update eligibility */}

        {readyToUpdate && <StatusUpdateNotice />}

        {/* Appointment management action */}

        <footer
          className="
            mt-auto flex min-w-0 flex-wrap
            items-center justify-between gap-4
            border-t border-line pt-5
          "
        >
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <BrandIcon name="shield" size={15} className="text-brand-text" />
            Assigned appointment
          </span>

          <Link
            to={detailsPath}
            aria-label={`${
              readyToUpdate ? "Update status of" : "View details of"
            } appointment ${appointment.id}`}
            className={`
              ${readyToUpdate ? PRIMARY_LINK : SECONDARY_LINK}
              w-full min-[420px]:w-auto
            `}
          >
            {readyToUpdate ? "Update status" : "View details"}

            <BrandIcon name="arrow" size={17} />
          </Link>
        </footer>
      </div>
    </article>
  );
}

// ============================================================
// APPOINTMENT LIST
// ============================================================

function AppointmentResults({ appointments, now }) {
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      {appointments.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          now={now}
        />
      ))}
    </div>
  );
}

// ============================================================
// LOADING SKELETON
// ============================================================

function AppointmentsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading assigned appointments"
      className="
        grid min-w-0 animate-pulse gap-5
        xl:grid-cols-2
        motion-reduce:animate-none
      "
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="
            min-w-0 overflow-hidden
            rounded-panel border border-line
            bg-surface shadow-card
          "
        >
          {/* Header skeleton */}

          <div
            className="
              flex items-center justify-between gap-3
              border-b border-line bg-canvas
              px-5 py-4
            "
          >
            <div className="h-3 w-28 rounded bg-line" />

            <div className="h-7 w-24 rounded-full bg-secondary" />
          </div>

          {/* Content skeleton */}

          <div className="flex min-w-0 flex-col gap-5 p-5 sm:p-6">
            <div className="flex min-w-0 items-start gap-4">
              <div className="h-14 w-14 shrink-0 rounded-2xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-3 w-1/2 rounded bg-secondary" />

                <div className="h-6 w-3/4 rounded bg-line" />
              </div>
            </div>

            {/* Customer skeleton */}

            <div className="flex items-center gap-3 rounded-card border border-line bg-canvas p-4">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-secondary" />

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="h-3 w-1/3 rounded bg-secondary" />

                <div className="h-4 w-1/2 rounded bg-line" />
              </div>
            </div>

            {/* Schedule skeleton */}

            <div
              className="
                grid gap-4 rounded-card
                border border-line bg-canvas p-4
                sm:grid-cols-2 2xl:grid-cols-3
              "
            >
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex min-w-0 items-start gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-lg bg-brand-soft" />

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="h-3 w-2/3 rounded bg-secondary" />

                    <div className="h-4 w-full rounded bg-line" />
                  </div>
                </div>
              ))}
            </div>

            {/* Footer skeleton */}

            <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
              <div className="h-3 w-28 rounded bg-secondary" />

              <div className="h-11 w-28 rounded-xl bg-secondary" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ERROR STATE
// ============================================================

function ErrorState({ error, onRetry }) {
  return (
    <section className={CARD}>
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-danger-soft text-danger
          "
        >
          <BrandIcon name="info" size={22} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Appointments unavailable
          </h2>

          <p className="text-xs leading-5 text-muted">
            Your assigned appointments could not be loaded.
          </p>
        </div>
      </div>

      <FormError message={error} />

      <Button variant="secondary" onClick={onRetry} className="self-start">
        <RefreshIcon />
        Try again
      </Button>
    </section>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ filtered, onClear }) {
  return (
    <div
      className={`
        ${CARD}
        items-center gap-4
        py-14 text-center
      `}
    >
      <span
        className="
          flex h-16 w-16 items-center
          justify-center rounded-2xl
          bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name={filtered ? "search" : "calendar"} size={30} />
      </span>

      <h2
        className="
          font-display !text-xl
          !font-extrabold !text-ink
        "
      >
        {filtered ? "No matching appointments" : "No assigned appointments"}
      </h2>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {filtered
          ? "No appointments match your current selection. Try selecting another status."
          : "Your assigned salon appointments will appear here when customers book treatments with you."}
      </p>

      {filtered ? (
        <Button variant="secondary" onClick={onClear}>
          View all appointments
          <BrandIcon name="arrow" size={16} />
        </Button>
      ) : (
        <Link to="/staff/dashboard" className={SECONDARY_LINK}>
          <span className="rotate-180">
            <BrandIcon name="arrow" size={16} />
          </span>
          Back to dashboard
        </Link>
      )}
    </div>
  );
}

// ============================================================
// SERVER-DRIVEN PAGINATION
// ============================================================

function Pagination({ page, pagination, onChange }) {
  return (
    <nav
      aria-label="Staff appointment pagination"
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface p-4
      "
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <span className="rotate-180">
          <BrandIcon name="arrow" size={16} />
        </span>
        Previous
      </Button>

      <span className="text-xs font-medium tabular-nums text-muted">
        Page <strong className="text-ink">{pagination.page}</strong>
        {pagination.totalPages !== null &&
          ` of ${Math.max(1, pagination.totalPages)}`}
      </span>

      <Button
        variant="secondary"
        size="sm"
        disabled={
          pagination.totalPages === null || page >= pagination.totalPages
        }
        onClick={() => onChange(page + 1)}
      >
        Next
        <BrandIcon name="arrow" size={16} />
      </Button>
    </nav>
  );
}

// ============================================================
// APPOINTMENT MANAGEMENT INFORMATION
// ============================================================

function AppointmentManagementNotice() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-3
        rounded-card border border-brand/10
        bg-brand-soft p-4 sm:p-5
      "
    >
      <BrandIcon
        name="info"
        size={20}
        className="mt-0.5 shrink-0 text-brand-text"
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-xs font-bold text-brand-text">
          Managing your assigned appointments
        </p>

        <p className="text-xs leading-6 text-muted">
          This workspace displays appointments assigned to your professional
          profile. Confirmed appointments can be marked as completed or no-show
          after the scheduled service end time. All appointment dates and times
          are displayed in Indian Standard Time (IST).
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// MAIN STAFF APPOINTMENTS PAGE
// ============================================================

export default function StaffAppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);

  // ==========================================================
  // READ URL FILTERS
  // ==========================================================

  const requestedStatus = searchParams.get("status") || "";

  const status = STATUS_OPTIONS.some(
    (option) => option.value === requestedStatus,
  )
    ? requestedStatus
    : "";

  const page = parseInteger(searchParams.get("page")) || 1;

  const requestKey = JSON.stringify([status, page, attempt]);

  const current = result?.key === requestKey ? result : null;

  const loading = !current;
  const error = current?.error;

  const appointments = current?.appointments || [];
  const pagination = current?.pagination;

  const filtered = Boolean(status);

  // ==========================================================
  // LOAD ASSIGNED APPOINTMENTS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      try {
        const data = await getStaffAppointments(
          {
            ...(status && { status }),

            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.appointments;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected staff appointments response.");
        }

        const total = parseInteger(data?.pagination?.total);

        const limit = parseInteger(data?.pagination?.limit) || PAGE_SIZE;

        const totalPages =
          parseInteger(data?.pagination?.totalPages) ??
          (total !== null ? Math.ceil(total / limit) : null);

        setResult({
          key: requestKey,
          appointments: records,

          pagination: {
            total,
            totalPages,

            page: parseInteger(data?.pagination?.page) || page,
          },
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error: errorMessage(
            error,
            "Unable to load your assigned appointments.",
          ),
        });
      }
    }

    void loadAppointments();

    return () => controller.abort();
  }, [status, page, requestKey]);

  // ==========================================================
  // REFRESH TIME-BASED APPOINTMENT ELIGIBILITY
  // ==========================================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // ==========================================================
  // FILTER AND PAGINATION CONTROLS
  // ==========================================================

  function updateFilters(nextStatus, nextPage = 1) {
    const params = new URLSearchParams();

    if (nextStatus) {
      params.set("status", nextStatus);
    }

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    setNow(Date.now());

    setSearchParams(params);
  }

  function clearFilters() {
    updateFilters("", 1);
  }

  // ==========================================================
  // REFRESH APPOINTMENTS
  // ==========================================================

  function refresh() {
    setNow(Date.now());

    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="staff-appointments-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page introduction */}

      <PageHeader loading={loading} onRefresh={refresh} />

      {/* Appointment status filtering */}

      <AppointmentFilters
        status={status}
        onChange={(nextStatus) => updateFilters(nextStatus, 1)}
      />

      {/* Current page statistics */}

      {!loading && !error && appointments.length > 0 && (
        <PageSummary appointments={appointments} now={now} />
      )}

      {/* Appointment results toolbar */}

      <ResultsToolbar
        loading={loading}
        error={error}
        total={pagination?.total}
        count={appointments.length}
        filtered={filtered}
        onClear={clearFilters}
      />

      {/* Appointment results */}

      <div aria-busy={loading} className="min-w-0">
        {loading ? (
          <AppointmentsSkeleton />
        ) : error ? (
          <ErrorState error={error} onRetry={refresh} />
        ) : appointments.length ? (
          <AppointmentResults appointments={appointments} now={now} />
        ) : (
          <EmptyState filtered={filtered || page > 1} onClear={clearFilters} />
        )}
      </div>

      {/* Server-driven pagination */}

      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <Pagination
          page={page}
          pagination={pagination}
          onChange={(nextPage) => updateFilters(status, nextPage)}
        />
      )}

      {/* Appointment management guidance */}

      <AppointmentManagementNotice />
    </section>
  );
}
