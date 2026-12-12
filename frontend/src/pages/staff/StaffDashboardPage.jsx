import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import { getStaffAppointments } from "../../api/staffWorkspace.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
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

const TEXT_LINK = `
  ${FOCUS}
  inline-flex items-center gap-2
  rounded-lg px-2 py-2
  text-xs font-semibold !text-brand-text
  transition-colors duration-200
  hover:bg-brand-soft
  motion-reduce:transition-none
`;

const STAT_GRID = `
  grid min-w-0 grid-cols-1 gap-4
  min-[420px]:grid-cols-2 xl:grid-cols-4
`;

const SALON_DATE_FORMAT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const NUMBER_FORMAT = new Intl.NumberFormat("en-IN");

const QUICK_ACTIONS = [
  {
    to: "/staff/appointments",
    icon: "calendar",
    title: "Manage appointments",
    description:
      "View assigned bookings and update eligible appointment statuses.",
    action: "View appointments",
  },
  {
    to: "/staff/reviews",
    icon: "heart",
    title: "Customer reviews",
    description: "Explore ratings and feedback submitted by your customers.",
    action: "View reviews",
  },
];

// ============================================================
// HELPERS
// ============================================================

function getDateKey(value) {
  if (value == null) return null;

  const date = new Date(value);

  return Number.isFinite(date.getTime())
    ? SALON_DATE_FORMAT.format(date)
    : null;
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

function getReportedTotal(pagination, loadedCount) {
  const value = pagination?.total;

  if (value == null || String(value).trim() === "") {
    return null;
  }

  const total = Number(value);

  return Number.isSafeInteger(total) && total >= loadedCount ? total : null;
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
// DASHBOARD HEADER
// ============================================================

function DashboardHeader({ firstName, now, loading, onRefresh }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          PROFESSIONAL WORKSPACE
        </span>

        <h1
          id="staff-dashboard-title"
          className="
            break-words font-display
            !text-3xl !font-extrabold
            !tracking-headline !text-ink
            sm:!text-4xl
          "
        >
          {firstName ? `Hello, ${firstName}` : "Staff dashboard"}

          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          Here's an overview of your assigned appointments, upcoming visits and
          appointments requiring your attention.
        </p>

        <span
          className="
            inline-flex self-start items-center gap-2
            rounded-full border border-line
            bg-surface px-3.5 py-2
            text-xs font-medium text-muted
          "
        >
          <BrandIcon name="calendar" size={16} className="text-brand-text" />

          {formatBookingDate(new Date(now).toISOString())}

          {" · IST"}
        </span>
      </div>

      <Button variant="secondary" disabled={loading} onClick={onRefresh}>
        <RefreshIcon />
        Refresh dashboard
      </Button>
    </header>
  );
}

// ============================================================
// STATISTIC CARD
// ============================================================

function StatCard({ label, value, description, icon, tone = "brand" }) {
  const tones = {
    brand: "bg-brand-soft text-brand-text",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    neutral: "bg-secondary text-muted",
  };

  return (
    <article
      className={`
        ${CARD}
        gap-4 transition-colors duration-200
        hover:border-line-strong
        motion-reduce:transition-none
      `}
    >
      {/* Statistic icon */}

      <div className="flex items-start justify-between gap-3">
        <span
          className={`
            flex h-11 w-11 shrink-0
            items-center justify-center rounded-xl
            ${tones[tone] || tones.brand}
          `}
        >
          <BrandIcon name={icon} size={22} />
        </span>

        <span
          className="
            rounded-full bg-secondary
            px-2.5 py-1 text-[10px]
            font-medium text-muted
          "
        >
          Appointments
        </span>
      </div>

      {/* Statistic value */}

      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-xs font-medium leading-5 text-muted">{label}</p>

        <p
          className={`
            break-words font-display
            !text-3xl !font-extrabold
            !tracking-tight tabular-nums
            ${tone === "warning" && value > 0 ? "!text-warning" : "!text-ink"}
          `}
        >
          {NUMBER_FORMAT.format(value)}
        </p>
      </div>

      <p className="mt-auto border-t border-line pt-3 text-xs leading-5 text-muted">
        {description}
      </p>
    </article>
  );
}

// ============================================================
// DASHBOARD STATISTICS
// ============================================================

function DashboardStatistics({
  total,
  loadedCount,
  reportedTotal,
  todayCount,
  upcomingCount,
  readyCount,
}) {
  const stats = [
    {
      label: "Assigned appointments",
      value: total,
      description:
        reportedTotal !== null
          ? "Total assigned appointments"
          : "Appointments currently loaded",
      icon: "grid",
      tone: "brand",
    },
    {
      label: "Today's confirmed",
      value: todayCount,
      description: "Confirmed visits scheduled today",
      icon: "calendar",
      tone: "success",
    },
    {
      label: "Upcoming visits",
      value: upcomingCount,
      description: "Future confirmed appointments",
      icon: "clock",
      tone: "brand",
    },
    {
      label: "Ready to update",
      value: readyCount,
      description: "Scheduled service time has ended",
      icon: "check",
      tone: "warning",
    },
  ];

  const partialResults = reportedTotal !== null && reportedTotal > loadedCount;

  return (
    <section
      aria-labelledby="staff-overview-title"
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="staff-overview-title"
          className="
            font-display !text-lg
            !font-extrabold !text-ink
          "
        >
          Appointment overview
        </h2>

        <span className="text-xs font-medium text-muted">
          Your assigned bookings
        </span>
      </div>

      <div className={STAT_GRID}>
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {/* Statistics scope */}

      <div
        className="
          flex min-w-0 items-start gap-3
          rounded-xl border border-line
          bg-surface p-4
        "
      >
        <BrandIcon
          name="info"
          size={18}
          className="mt-0.5 shrink-0 text-brand-text"
        />

        <p className="text-xs leading-6 text-muted">
          {partialResults ? (
            <>
              Showing statistics from{" "}
              <strong className="font-semibold text-ink">
                {loadedCount} of {reportedTotal}
              </strong>{" "}
              assigned appointments. Today's, upcoming and status update counts
              reflect the currently loaded records.
            </>
          ) : (
            <>
              Today's visits, upcoming visits and status update counts are
              calculated from the appointments returned by the current API
              request.
            </>
          )}
        </p>
      </div>
    </section>
  );
}

// ============================================================
// APPOINTMENT STATUS
// ============================================================

function DashboardAppointmentStatus({ ready }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        px-3 py-1.5 text-[11px] font-semibold
        ${
          ready
            ? "bg-warning-soft text-warning"
            : "bg-success-soft text-success"
        }
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {ready ? "Ready to update" : "Confirmed"}
    </span>
  );
}

// ============================================================
// APPOINTMENT ROW
// ============================================================

function AppointmentRow({ appointment, ready = false }) {
  return (
    <Link
      to={getAppointmentPath(appointment)}
      aria-label={`View appointment ${appointment.id}: ${getServiceName(
        appointment,
      )}`}
      className={`
        ${FOCUS}
        group flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4
        transition-colors duration-200
        hover:border-brand
        hover:bg-brand-soft/40
        motion-reduce:transition-none
      `}
    >
      {/* Appointment identity */}

      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft
              text-brand-text
              transition-colors duration-200
              group-hover:bg-brand
              group-hover:text-brand-on
              motion-reduce:transition-none
            "
          >
            <BrandIcon name="scissors" size={23} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-brand-text">
              Appointment #{appointment.id}
            </span>

            <p
              className="
                break-words text-sm font-bold
                leading-5 text-ink
              "
            >
              {getServiceName(appointment)}
            </p>

            <span className="flex items-start gap-1.5 text-xs text-muted">
              <BrandIcon name="user" size={14} className="mt-0.5" />

              <span className="min-w-0 break-words">
                {getCustomerName(appointment)}
              </span>
            </span>
          </div>
        </div>

        <BrandIcon
          name="chevron"
          size={18}
          className="
            mt-1 shrink-0 text-muted
            transition-transform duration-200
            group-hover:translate-x-1
            group-hover:text-brand-text
            motion-reduce:transition-none
            motion-reduce:transform-none
          "
        />
      </div>

      {/* Appointment schedule */}

      <div
        className="
          grid min-w-0 gap-3
          rounded-xl border border-line
          bg-surface p-3.5
          sm:grid-cols-2
        "
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <BrandIcon
            name="calendar"
            size={17}
            className="mt-0.5 text-brand-text"
          />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-muted">Appointment date</span>

            <span className="text-xs font-semibold leading-5 text-ink">
              {formatBookingDate(appointment.startDateTime)}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2.5">
          <BrandIcon
            name="clock"
            size={17}
            className="mt-0.5 text-brand-text"
          />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-muted">Scheduled time (IST)</span>

            <span className="text-xs font-semibold leading-5 text-ink">
              {formatSlotRange(
                appointment.startDateTime,
                appointment.endDateTime,
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Appointment status and duration */}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <DashboardAppointmentStatus ready={ready} />

        <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
          <BrandIcon name="clock" size={14} />

          {formatDuration(appointment.durationMinutes)}
        </span>
      </div>

      {/* Management action hint */}

      {ready && (
        <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-xs font-semibold text-brand-text">
            Record appointment outcome
          </span>

          <BrandIcon name="arrow" size={16} className="text-brand-text" />
        </div>
      )}
    </Link>
  );
}

// ============================================================
// APPOINTMENT EMPTY STATE
// ============================================================

function AppointmentEmptyState({ ready, message }) {
  return (
    <div
      className="
        flex min-w-0 flex-col items-center gap-3
        rounded-card border border-dashed
        border-line-strong bg-canvas
        px-5 py-9 text-center
      "
    >
      <span
        className={`
          flex h-14 w-14 items-center
          justify-center rounded-2xl
          ${
            ready
              ? "bg-success-soft text-success"
              : "bg-brand-soft text-brand-text"
          }
        `}
      >
        <BrandIcon name={ready ? "check" : "calendar"} size={27} />
      </span>

      <h3
        className="
          font-display !text-base
          !font-bold !text-ink
        "
      >
        {ready ? "No pending status updates" : "No upcoming appointments"}
      </h3>

      <p className="max-w-sm text-xs leading-6 text-muted">{message}</p>
    </div>
  );
}

// ============================================================
// APPOINTMENT SECTION
// ============================================================

function AppointmentSection({
  title,
  description,
  appointments,
  totalCount,
  emptyMessage,
  ready = false,
}) {
  return (
    <section className={CARD}>
      {/* Section heading */}

      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl
              ${
                ready && totalCount > 0
                  ? "bg-warning-soft text-warning"
                  : "bg-brand-soft text-brand-text"
              }
            `}
          >
            <BrandIcon name={ready ? "clock" : "calendar"} size={22} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <h2
              className="
                font-display !text-lg
                !font-extrabold !text-ink
              "
            >
              {title}
            </h2>

            <p className="text-xs leading-5 text-muted">{description}</p>
          </div>
        </div>

        <Link to="/staff/appointments" className={TEXT_LINK}>
          View all
          <BrandIcon name="arrow" size={16} />
        </Link>
      </header>

      {/* Attention notice */}

      {ready && totalCount > 0 && (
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
            <p className="text-xs font-bold text-warning">
              {totalCount}{" "}
              {totalCount === 1
                ? "appointment requires"
                : "appointments require"}{" "}
              attention
            </p>

            <p className="text-xs leading-5 text-muted">
              Review these appointments and mark them as completed or no-show,
              as appropriate.
            </p>
          </div>
        </div>
      )}

      {/* Appointment listing */}

      {appointments.length ? (
        <div className="flex min-w-0 flex-col gap-3">
          {appointments.map((appointment) => (
            <AppointmentRow
              key={appointment.id}
              appointment={appointment}
              ready={ready}
            />
          ))}
        </div>
      ) : (
        <AppointmentEmptyState ready={ready} message={emptyMessage} />
      )}

      {/* Listing summary */}

      {appointments.length > 0 && (
        <footer
          className="
            flex flex-wrap items-center
            justify-between gap-3
            border-t border-line pt-4
          "
        >
          <p className="text-xs tabular-nums text-muted">
            Showing {appointments.length} of {totalCount}{" "}
            {totalCount === 1 ? "appointment" : "appointments"} in loaded
            results
          </p>

          {totalCount > appointments.length && (
            <Link to="/staff/appointments" className={TEXT_LINK}>
              See more
              <BrandIcon name="arrow" size={15} />
            </Link>
          )}
        </footer>
      )}
    </section>
  );
}

// ============================================================
// QUICK ACTION CARD
// ============================================================

function QuickActionCard({ action }) {
  return (
    <Link
      to={action.to}
      className={`
        ${CARD}
        ${FOCUS}
        group transition-colors duration-200
        hover:border-brand
        hover:bg-brand-soft/30
        motion-reduce:transition-none
      `}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft
            text-brand-text
            transition-colors duration-200
            group-hover:bg-brand
            group-hover:text-brand-on
            motion-reduce:transition-none
          "
        >
          <BrandIcon name={action.icon} size={24} />
        </span>

        <span
          className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-full border border-line
            bg-canvas text-muted
            transition-colors duration-200
            group-hover:border-brand
            group-hover:text-brand-text
            motion-reduce:transition-none
          "
        >
          <BrandIcon name="diagonal" size={16} />
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <h3
          className="
            font-display !text-base
            !font-extrabold !text-ink
          "
        >
          {action.title}
        </h3>

        <p className="text-sm leading-6 text-muted">{action.description}</p>
      </div>

      <div className="mt-auto border-t border-line pt-4">
        <span
          className="
            flex items-center gap-2
            text-xs font-semibold text-brand-text
          "
        >
          {action.action}

          <BrandIcon
            name="arrow"
            size={16}
            className="
              transition-transform duration-200
              group-hover:translate-x-1
              motion-reduce:transition-none
              motion-reduce:transform-none
            "
          />
        </span>
      </div>
    </Link>
  );
}

// ============================================================
// WORKSPACE SHORTCUTS
// ============================================================

function QuickActions() {
  return (
    <section
      aria-labelledby="staff-quick-actions-title"
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="staff-quick-actions-title"
          className="
            font-display !text-lg
            !font-extrabold !text-ink
          "
        >
          Quick actions
        </h2>

        <p className="text-xs leading-5 text-muted">
          Quickly access your professional workspace.
        </p>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        {QUICK_ACTIONS.map((action) => (
          <QuickActionCard key={action.to} action={action} />
        ))}
      </div>
    </section>
  );
}

// ============================================================
// WORKSPACE INFORMATION
// ============================================================

function WorkspaceNotice() {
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
          Appointment management
        </p>

        <p className="text-xs leading-6 text-muted">
          All appointment times are displayed in Indian Standard Time (IST).
          Completion and no-show actions become available after the scheduled
          service end time. Only your assigned appointments are accessible in
          this workspace.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// APPOINTMENT LOADING SKELETON
// ============================================================

function AppointmentSkeleton() {
  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="h-12 w-12 shrink-0 rounded-xl bg-brand-soft" />

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="h-3 w-1/3 rounded bg-secondary" />

          <div className="h-5 w-3/4 rounded bg-line" />

          <div className="h-3 w-1/2 rounded bg-secondary" />
        </div>
      </div>

      <div className="grid gap-4 rounded-xl bg-surface p-4 sm:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className="flex min-w-0 flex-col gap-2">
            <div className="h-3 w-2/3 rounded bg-secondary" />

            <div className="h-4 w-3/4 rounded bg-line" />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-24 rounded-full bg-brand-soft" />

        <div className="h-3 w-16 rounded bg-secondary" />
      </div>
    </div>
  );
}

// ============================================================
// DASHBOARD LOADING STATE
// ============================================================

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading staff dashboard"
      className="
        flex min-w-0 animate-pulse
        flex-col gap-6
        motion-reduce:animate-none
      "
    >
      {/* Statistics skeleton */}

      <div className="h-5 w-44 rounded-lg bg-line" />

      <div className={STAT_GRID}>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={CARD}>
            <div className="flex items-start justify-between gap-3">
              <div className="h-11 w-11 shrink-0 rounded-xl bg-brand-soft" />

              <div className="h-6 w-20 rounded-full bg-secondary" />
            </div>

            <div className="h-3 w-3/4 rounded bg-line" />

            <div className="h-9 w-1/2 rounded-lg bg-secondary" />

            <div className="border-t border-line pt-3">
              <div className="h-3 w-full rounded bg-secondary" />
            </div>
          </div>
        ))}
      </div>

      {/* Appointment sections skeleton */}

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className={CARD}>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 shrink-0 rounded-xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-5 w-3/4 rounded bg-line" />

                <div className="h-3 w-full rounded bg-secondary" />
              </div>
            </div>

            <AppointmentSkeleton />
            <AppointmentSkeleton />
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// MAIN STAFF DASHBOARD
// ============================================================

export default function StaffDashboardPage() {
  const { user } = useAuth();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;
  const error = current?.error;

  const appointments = current?.appointments || [];

  const firstName = user?.name?.trim().split(/\s+/)[0];

  // ==========================================================
  // LOAD ASSIGNED APPOINTMENTS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const data = await getStaffAppointments(
          {},
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.appointments;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected staff appointments response.");
        }

        setResult({
          attempt,
          appointments: records,
          pagination: data?.pagination,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          attempt,
          error: errorMessage(error, "Unable to load your staff dashboard."),
        });
      }
    }

    void loadDashboard();

    return () => controller.abort();
  }, [attempt]);

  // ==========================================================
  // UPDATE TIME-BASED APPOINTMENT ELIGIBILITY
  // ==========================================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // ==========================================================
  // CALCULATE APPOINTMENT STATISTICS
  // ==========================================================

  const today = getDateKey(now);

  const confirmedAppointments = appointments.filter(
    (appointment) => appointment.status === "CONFIRMED",
  );

  // Today's confirmed appointments in IST.

  const todaysAppointments = confirmedAppointments.filter(
    (appointment) => getDateKey(appointment.startDateTime) === today,
  );

  // Future confirmed appointments.

  const upcomingAppointments = confirmedAppointments
    .filter((appointment) => Date.parse(appointment.startDateTime) > now)
    .sort((a, b) => Date.parse(a.startDateTime) - Date.parse(b.startDateTime));

  // Confirmed appointments whose service end time has passed.

  const readyAppointments = confirmedAppointments
    .filter((appointment) => {
      const end = Date.parse(appointment.endDateTime);

      return Number.isFinite(end) && end <= now;
    })
    .sort((a, b) => Date.parse(a.endDateTime) - Date.parse(b.endDateTime));

  const reportedTotal = getReportedTotal(
    current?.pagination,
    appointments.length,
  );

  const total = reportedTotal ?? appointments.length;

  // ==========================================================
  // REFRESH DASHBOARD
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
      aria-labelledby="staff-dashboard-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Dashboard introduction */}

      <DashboardHeader
        firstName={firstName}
        now={now}
        loading={loading}
        onRefresh={refresh}
      />

      {/* Dashboard data */}

      <div
        aria-busy={loading}
        className="
          flex min-w-0 flex-col gap-6
          sm:gap-8
        "
      >
        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <div className={CARD}>
            <h2
              className="
                font-display !text-lg
                !font-extrabold !text-ink
              "
            >
              Dashboard unavailable
            </h2>

            <FormError message={error} />

            <Button
              variant="secondary"
              onClick={refresh}
              className="self-start"
            >
              <RefreshIcon />
              Try again
            </Button>
          </div>
        ) : (
          <>
            {/* Appointment statistics */}

            <DashboardStatistics
              total={total}
              reportedTotal={reportedTotal}
              loadedCount={appointments.length}
              todayCount={todaysAppointments.length}
              upcomingCount={upcomingAppointments.length}
              readyCount={readyAppointments.length}
            />

            {/* Appointment management sections */}

            <div
              className="
                grid min-w-0 items-start gap-5
                xl:grid-cols-2
              "
            >
              {/* Appointments requiring attention */}

              <AppointmentSection
                title="Awaiting status update"
                description="Confirmed appointments whose scheduled service time has ended."
                appointments={readyAppointments.slice(0, 3)}
                totalCount={readyAppointments.length}
                emptyMessage="No appointments in the current results are awaiting a status update."
                ready
              />

              {/* Upcoming confirmed appointments */}

              <AppointmentSection
                title="Upcoming appointments"
                description="Your next confirmed visits, ordered by scheduled time."
                appointments={upcomingAppointments.slice(0, 5)}
                totalCount={upcomingAppointments.length}
                emptyMessage="No upcoming confirmed appointments were found in the current results."
              />
            </div>
          </>
        )}
      </div>

      {/* Workspace shortcuts */}

      <QuickActions />

      {/* Appointment management guidance */}

      <WorkspaceNotice />
    </section>
  );
}
