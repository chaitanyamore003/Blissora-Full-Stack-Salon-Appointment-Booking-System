import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import { getStaffAppointments } from "../../api/staffWorkspace.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
} from "../../utils/booking";

const CARD = `
  flex min-w-0 flex-col gap-4 rounded-card
  border border-line bg-surface p-5 shadow-soft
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
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:opacity-50
`;

const SALON_DATE_FORMAT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function getDateKey(value) {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : SALON_DATE_FORMAT.format(date);
}

function getCustomerName(appointment) {
  return (
    appointment.customer?.name ||
    appointment.customer?.user?.name ||
    appointment.customerName ||
    "Customer"
  );
}

function StatCard({ label, value, description, icon }) {
  return (
    <article className={CARD}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>

        <span
          aria-hidden="true"
          className="
            flex h-10 w-10 shrink-0 items-center
            justify-center rounded-xl bg-brand-soft text-brand
          "
        >
          <BrandIcon name={icon} size={20} />
        </span>
      </div>

      <p
        className="
        font-display !text-3xl !font-extrabold
        !tracking-headline tabular-nums text-ink
      "
      >
        {value}
      </p>

      <p className="text-xs leading-5 text-muted">{description}</p>
    </article>
  );
}

function AppointmentRow({ appointment, ready = false }) {
  return (
    <Link
      to={`/staff/appointments/${encodeURIComponent(appointment.id)}`}
      className={`
        ${FOCUS}
        group flex min-w-0 flex-wrap items-center
        justify-between gap-4 rounded-xl border
        border-line bg-surface p-4
        transition-colors hover:border-brand-accent
        hover:bg-brand-soft/40
      `}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className="
            flex h-11 w-11 shrink-0 items-center
            justify-center rounded-xl bg-brand-soft text-brand
          "
        >
          <BrandIcon name="scissors" size={21} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="break-words text-sm font-bold text-ink">
            {appointment.serviceName || "Salon appointment"}
          </p>

          <p className="text-xs text-muted">{getCustomerName(appointment)}</p>

          <p className="text-xs leading-5 text-muted">
            {formatBookingDate(appointment.startDateTime)}
            {" · "}
            {formatSlotRange(
              appointment.startDateTime,
              appointment.endDateTime,
            )}
          </p>

          <p className="text-xs text-muted">
            {formatDuration(appointment.durationMinutes)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span
          className={[
            "rounded-full px-3 py-1.5 text-xs font-semibold",
            ready
              ? "bg-warning-soft text-warning"
              : "bg-success-soft text-success",
          ].join(" ")}
        >
          {ready ? "Ready to update" : "Confirmed"}
        </span>

        <BrandIcon name="chevron" size={17} />
      </div>
    </Link>
  );
}

function AppointmentSection({
  title,
  description,
  appointments,
  emptyMessage,
  ready = false,
}) {
  return (
    <section className={CARD}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display !text-lg !font-extrabold text-ink">
            {title}
          </h2>

          <p className="text-xs leading-5 text-muted">{description}</p>
        </div>

        <Link
          to="/staff/appointments"
          className="
            inline-flex items-center gap-2 rounded-lg
            px-2 py-2 text-xs font-semibold !text-brand
            hover:bg-brand-soft focus-visible:ring-2
            focus-visible:ring-brand
          "
        >
          View all
          <BrandIcon name="arrow" size={16} />
        </Link>
      </header>

      {appointments.length ? (
        <div className="flex flex-col gap-3">
          {appointments.map((appointment) => (
            <AppointmentRow
              key={appointment.id}
              appointment={appointment}
              ready={ready}
            />
          ))}
        </div>
      ) : (
        <div
          className="
          rounded-xl border border-dashed border-line
          bg-canvas p-6 text-center
        "
        >
          <p className="text-sm leading-6 text-muted">{emptyMessage}</p>
        </div>
      )}
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading staff dashboard"
      className="flex flex-col gap-5"
    >
      <div
        className="
        grid animate-pulse grid-cols-2 gap-4
        xl:grid-cols-4 motion-reduce:animate-none
      "
      >
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={CARD}>
            <div className="h-4 w-2/3 rounded bg-line" />
            <div className="h-9 w-16 rounded bg-brand-soft" />
            <div className="h-3 w-full rounded bg-line" />
          </div>
        ))}
      </div>

      <div className={`${CARD} animate-pulse motion-reduce:animate-none`}>
        <div className="h-6 w-40 rounded bg-line" />
        <div className="h-24 rounded-xl bg-brand-soft" />
        <div className="h-24 rounded-xl bg-brand-soft" />
      </div>
    </div>
  );
}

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

  // Load appointments belonging to the authenticated staff member.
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
          error:
            (error?.response ? getErrorInfo(error).message : error?.message) ||
            "Unable to load your staff dashboard.",
        });
      }
    }

    void loadDashboard();

    return () => controller.abort();
  }, [attempt]);

  // Keep time-based appointment eligibility updated.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  const today = getDateKey(now);

  const confirmedAppointments = appointments.filter(
    (appointment) => appointment.status === "CONFIRMED",
  );

  const todaysAppointments = confirmedAppointments.filter(
    (appointment) => getDateKey(appointment.startDateTime) === today,
  );

  const upcomingAppointments = confirmedAppointments
    .filter((appointment) => Date.parse(appointment.startDateTime) > now)
    .sort((a, b) => Date.parse(a.startDateTime) - Date.parse(b.startDateTime));

  const readyAppointments = confirmedAppointments
    .filter((appointment) => {
      const end = Date.parse(appointment.endDateTime);

      return Number.isFinite(end) && end <= now;
    })
    .sort((a, b) => Date.parse(a.endDateTime) - Date.parse(b.endDateTime));

  const totalValue = current?.pagination?.total;

  const reportedTotal =
    totalValue != null &&
    String(totalValue).trim() !== "" &&
    Number.isSafeInteger(Number(totalValue)) &&
    Number(totalValue) >= appointments.length
      ? Number(totalValue)
      : null;

  const stats = [
    {
      label: "Assigned appointments",
      value: reportedTotal ?? appointments.length,
      description:
        reportedTotal !== null
          ? "Total assigned appointments"
          : "Appointments currently loaded",
      icon: "grid",
    },
    {
      label: "Today's confirmed",
      value: todaysAppointments.length,
      description: "Confirmed visits today",
      icon: "scissors",
    },
    {
      label: "Upcoming",
      value: upcomingAppointments.length,
      description: "Future confirmed visits",
      icon: "arrow",
    },
    {
      label: "Ready to update",
      value: readyAppointments.length,
      description: "Service end time has passed",
      icon: "check",
    },
  ];

  function refresh() {
    setAttempt((previous) => previous + 1);
  }

  return (
    <section
      aria-labelledby="staff-dashboard-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Dashboard introduction */}
      <header
        className="
        flex flex-col gap-4
        sm:flex-row sm:items-start sm:justify-between
      "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <p
            className="
            text-[11px] font-semibold uppercase
            tracking-eyebrow text-brand
          "
          >
            Professional workspace
          </p>

          <h1
            id="staff-dashboard-title"
            className="
              break-words font-display !text-3xl
              !font-extrabold !tracking-headline text-ink
            "
          >
            {firstName ? `Hello, ${firstName}.` : "Staff dashboard"}
          </h1>

          <p className="text-sm leading-6 text-muted">
            Here's an overview of your assigned appointments and upcoming salon
            visits.
          </p>

          <p className="text-xs font-medium text-brand">
            {formatBookingDate(new Date(now).toISOString())}
            {" · IST"}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refresh}
          className={`${SECONDARY} shrink-0 self-start`}
        >
          Refresh dashboard
        </button>
      </header>

      {/* Dashboard content */}
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className={CARD}>
          <div
            role="alert"
            className="
              flex items-start gap-3 rounded-xl
              bg-danger-soft p-4 text-sm text-danger
            "
          >
            <span className="shrink-0">
              <BrandIcon name="info" size={18} />
            </span>

            <p>{error}</p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className={`${PRIMARY} self-start`}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Appointment statistics */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>

          <p className="text-xs leading-5 text-muted">
            Today's visits, upcoming visits and status update counts are based
            on the appointments returned by the current API request.
          </p>

          {/* Appointments requiring staff attention */}
          <AppointmentSection
            title="Awaiting status update"
            description="Confirmed appointments whose scheduled service time has ended."
            appointments={readyAppointments.slice(0, 3)}
            emptyMessage="No appointments are awaiting a status update in the current results."
            ready
          />

          {/* Upcoming confirmed appointments */}
          <AppointmentSection
            title="Upcoming appointments"
            description="Your next five confirmed visits, ordered by scheduled time."
            appointments={upcomingAppointments.slice(0, 5)}
            emptyMessage="No upcoming confirmed appointments in the current results."
          />
        </>
      )}

      {/* Workspace shortcuts */}
      <section className="flex flex-col gap-4">
        <h2 className="font-display !text-lg !font-extrabold text-ink">
          Quick actions
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/staff/appointments"
            className={`
              ${CARD} ${FOCUS}
              group transition-colors
              hover:border-brand-accent hover:bg-brand-soft/40
            `}
          >
            <BrandIcon name="grid" size={24} />

            <h3 className="!text-sm !font-bold text-ink">
              Manage appointments
            </h3>

            <p className="text-xs leading-5 text-muted">
              View your assigned bookings and update eligible appointment
              statuses.
            </p>

            <span className="flex items-center gap-2 text-xs font-semibold text-brand">
              View appointments
              <BrandIcon name="arrow" size={16} />
            </span>
          </Link>

          <Link
            to="/staff/reviews"
            className={`
              ${CARD} ${FOCUS}
              group transition-colors
              hover:border-brand-accent hover:bg-brand-soft/40
            `}
          >
            <span aria-hidden="true" className="text-2xl leading-6 text-brand">
              ☆
            </span>

            <h3 className="!text-sm !font-bold text-ink">Customer reviews</h3>

            <p className="text-xs leading-5 text-muted">
              Read ratings and feedback submitted by your customers.
            </p>

            <span className="flex items-center gap-2 text-xs font-semibold text-brand">
              View reviews
              <BrandIcon name="arrow" size={16} />
            </span>
          </Link>
        </div>
      </section>
    </section>
  );
}
