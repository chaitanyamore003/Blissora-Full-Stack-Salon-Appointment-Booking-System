import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getAdminDashboard } from "../../api/admin.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatPrice,
} from "../../utils/booking";

const CARD = `
  min-w-0 rounded-card border border-line
  bg-surface p-5 shadow-soft
`;

const SECONDARY = `
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:opacity-50
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const STAT_ITEMS = [
  {
    key: "totalCustomers",
    label: "Total customers",
    icon: "user",
    to: "/admin/users?role=CUSTOMER",
  },
  {
    key: "totalStaff",
    label: "Total staff",
    icon: "user",
    to: "/admin/staff",
  },
  {
    key: "totalServices",
    label: "Total services",
    icon: "scissors",
    to: "/admin/services",
  },
  {
    key: "totalAppointments",
    label: "Total appointments",
    icon: "grid",
    to: "/admin/appointments",
  },
  {
    key: "todayAppointments",
    label: "Today's appointments",
    icon: "check",
    to: "/admin/appointments",
  },
  {
    key: "totalRevenue",
    label: "Test Mode revenue",
    icon: "arrow",
    description: "Gross verified test payments",
  },
  {
    key: "totalReviews",
    label: "Total reviews",
    icon: "heart",
    description: "Submitted customer reviews",
  },
  {
    key: "averageRating",
    label: "Average rating",
    icon: "sparkle",
    description: "Customer satisfaction",
  },
];

const STATUS_ITEMS = [
  {
    value: "CONFIRMED",
    label: "Confirmed",
    color: "bg-success",
  },
  {
    value: "PENDING_PAYMENT",
    label: "Pending payment",
    color: "bg-warning",
  },
  {
    value: "COMPLETED",
    label: "Completed",
    color: "bg-brand",
  },
  {
    value: "CANCELLED",
    label: "Cancelled",
    color: "bg-danger",
  },
  {
    value: "NO_SHOW",
    label: "No-show",
    color: "bg-muted",
  },
  {
    value: "EXPIRED",
    label: "Expired",
    color: "bg-brand-accent",
  },
];

const QUICK_ACTIONS = [
  {
    to: "/admin/users",
    title: "Manage users",
    description: "Review customer and staff account access.",
    icon: "user",
  },
  {
    to: "/admin/services",
    title: "Manage treatments",
    description: "Update services, prices and durations.",
    icon: "scissors",
  },
  {
    to: "/admin/staff",
    title: "Manage professionals",
    description: "Maintain staff profiles and service assignments.",
    icon: "grid",
  },
  {
    to: "/admin/scheduling",
    title: "Manage scheduling",
    description: "Configure working hours, holidays and leaves.",
    icon: "check",
  },
];

function parseNumber(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) && number >= 0 ? number : null;
}

function formatStat(key, value) {
  const number = parseNumber(value);

  if (number === null) return "—";

  if (key === "totalRevenue") {
    return formatPrice(number);
  }

  if (key === "averageRating") {
    return number >= 1 && number <= 5 ? `${number.toFixed(1)} / 5` : "—";
  }

  return new Intl.NumberFormat("en-IN").format(number);
}

function StatCard({ item, value }) {
  return (
    <article className={`${CARD} flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-5 text-muted">{item.label}</p>

        <span
          className="
            flex h-9 w-9 shrink-0 items-center
            justify-center rounded-xl bg-brand-soft text-brand
          "
        >
          <BrandIcon name={item.icon} size={19} />
        </span>
      </div>

      <p
        className="
          break-words font-display !text-2xl
          !font-extrabold !tracking-headline
          tabular-nums text-ink
        "
      >
        {formatStat(item.key, value)}
      </p>

      {item.to ? (
        <Link
          to={item.to}
          className="
            mt-auto inline-flex items-center gap-2
            text-xs font-semibold !text-brand hover:underline
          "
        >
          View details
          <BrandIcon name="arrow" size={15} />
        </Link>
      ) : (
        <p className="mt-auto text-xs leading-5 text-muted">
          {item.description}
        </p>
      )}
    </article>
  );
}

function AppointmentBreakdown({ statuses }) {
  const records = STATUS_ITEMS.map((item) => ({
    ...item,
    count: parseNumber(statuses?.[item.value]),
  }));

  const complete = records.every((item) => item.count !== null);

  const total = complete
    ? records.reduce((sum, item) => sum + item.count, 0)
    : null;

  return (
    <section className={`${CARD} flex flex-col gap-5`}>
      <header className="flex flex-col gap-1">
        <h2 className="font-display !text-lg !font-extrabold text-ink">
          Appointment breakdown
        </h2>

        <p className="text-xs leading-5 text-muted">
          Distribution of appointments by current status.
        </p>
      </header>

      <div className="flex flex-col gap-5">
        {records.map((item) => {
          const percentage =
            total > 0 && item.count !== null
              ? (item.count / total) * 100
              : null;

          return (
            <Link
              key={item.value}
              to={`/admin/appointments?status=${item.value}`}
              className="group flex flex-col gap-2 rounded-lg"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />

                  <span className="text-sm font-medium text-ink group-hover:text-brand">
                    {item.label}
                  </span>
                </span>

                <span className="text-sm font-bold tabular-nums text-ink">
                  {item.count ?? "—"}
                </span>
              </div>

              {percentage !== null && (
                <div
                  className="h-2 overflow-hidden rounded-full bg-canvas"
                  role="progressbar"
                  aria-label={`${item.label} appointment share`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(percentage)}
                >
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              )}
            </Link>
          );
        })}
      </div>

      <div className="flex justify-between border-t border-line pt-4">
        <span className="text-sm text-muted">Total appointments</span>

        <span className="text-sm font-bold text-ink">{total ?? "—"}</span>
      </div>
    </section>
  );
}

function RecentAppointments({ appointments }) {
  return (
    <section className={`${CARD} flex flex-col gap-5`}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-display !text-lg !font-extrabold text-ink">
            Recent appointments
          </h2>

          <p className="text-xs text-muted">
            Latest bookings created in the system.
          </p>
        </div>

        <Link
          to="/admin/appointments"
          className="inline-flex items-center gap-2 text-xs font-semibold !text-brand hover:underline"
        >
          View all
          <BrandIcon name="arrow" size={16} />
        </Link>
      </header>

      {!appointments.length ? (
        <div className="rounded-xl border border-dashed border-line bg-canvas p-8 text-center">
          <p className="text-sm text-muted">
            No appointments have been recorded yet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-canvas text-xs text-muted">
              <tr>
                {[
                  "Appointment",
                  "Customer",
                  "Professional",
                  "Schedule",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-4 py-3 font-semibold"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-line">
              {appointments.map((appointment) => (
                <tr
                  key={appointment.id}
                  className="transition-colors hover:bg-brand-soft/40"
                >
                  <td className="px-4 py-4">
                    <Link
                      to={`/admin/appointments/${encodeURIComponent(
                        appointment.id,
                      )}`}
                      className="flex flex-col gap-1"
                    >
                      <span className="font-semibold !text-brand hover:underline">
                        #{appointment.id}
                      </span>

                      <span className="text-xs text-muted">
                        {appointment.serviceName || "Appointment"}
                      </span>
                    </Link>
                  </td>

                  <td className="px-4 py-4 text-ink">
                    {appointment.customer?.name ||
                      appointment.customerName ||
                      "—"}
                  </td>

                  <td className="px-4 py-4 text-ink">
                    {appointment.staff?.user?.name ||
                      appointment.staffName ||
                      "—"}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-ink">
                        {formatBookingDate(appointment.startDateTime)}
                      </span>

                      <span className="text-xs text-muted">
                        {formatSlotRange(
                          appointment.startDateTime,
                          appointment.endDateTime,
                        )}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <AppointmentStatus status={appointment.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function QuickActions() {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display !text-lg !font-extrabold text-ink">
        Management shortcuts
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className={`
              ${CARD} group flex items-start gap-4
              transition-colors hover:border-brand-accent
              hover:bg-brand-soft/40
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-brand
            `}
          >
            <span
              className="
              flex h-11 w-11 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft text-brand
            "
            >
              <BrandIcon name={action.icon} size={22} />
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h3 className="!text-sm !font-bold text-ink">{action.title}</h3>

              <p className="text-xs leading-5 text-muted">
                {action.description}
              </p>

              <span className="flex items-center gap-2 text-xs font-semibold text-brand">
                Open module
                <BrandIcon name="arrow" size={15} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading administrator dashboard"
      className="flex animate-pulse flex-col gap-5 motion-reduce:animate-none"
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={`${CARD} flex flex-col gap-4`}>
            <div className="h-4 w-2/3 rounded bg-line" />
            <div className="h-8 w-20 rounded bg-brand-soft" />
            <div className="h-3 w-1/2 rounded bg-line" />
          </div>
        ))}
      </div>

      <div className={`${CARD} flex flex-col gap-4`}>
        <div className="h-6 w-40 rounded bg-line" />
        <div className="h-48 rounded-xl bg-canvas" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;
  const error = current?.error;
  const dashboard = current?.dashboard;

  const firstName = user?.name?.trim().split(/\s+/)[0];

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const data = await getAdminDashboard({
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (
          !data?.summary ||
          !data?.appointmentsByStatus ||
          !Array.isArray(data?.recentAppointments)
        ) {
          throw new Error("Unexpected administrator dashboard response.");
        }

        setResult({
          attempt,
          dashboard: data,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          attempt,
          error:
            (error?.response ? getErrorInfo(error).message : error?.message) ||
            "Unable to load the administrator dashboard.",
        });
      }
    }

    void loadDashboard();

    return () => controller.abort();
  }, [attempt]);

  function refresh() {
    setAttempt((previous) => previous + 1);
  }

  return (
    <section
      aria-labelledby="admin-dashboard-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Dashboard introduction */}
      <header
        className="
        flex flex-col gap-4 sm:flex-row
        sm:items-start sm:justify-between
      "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <p
            className="
            text-[11px] font-semibold uppercase
            tracking-eyebrow text-brand
          "
          >
            Salon management overview
          </p>

          <h1
            id="admin-dashboard-title"
            className="
              break-words font-display !text-3xl
              !font-extrabold !tracking-headline text-ink
            "
          >
            {firstName ? `Hello, ${firstName}.` : "Admin dashboard"}
          </h1>

          <p className="text-sm leading-6 text-muted">
            Monitor salon operations, appointments and customer activity from
            one workspace.
          </p>

          {dashboard?.date && (
            <p className="text-xs font-medium text-brand">
              {formatBookingDate(dashboard.date)} · IST
            </p>
          )}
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

      {/* Test Mode disclosure */}
      <div
        className="
        flex items-start gap-3 rounded-xl
        border border-brand-accent/30 bg-brand-soft p-4
      "
      >
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={20} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-brand">Razorpay Test Mode</p>

          <p className="text-xs leading-5 text-muted">
            Revenue statistics represent gross verified test payments in INR,
            not actual business income.
          </p>
        </div>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className={`${CARD} flex flex-col gap-4`}>
          <div
            role="alert"
            className="rounded-xl bg-danger-soft p-4 text-sm text-danger"
          >
            {error}
          </div>

          <button
            type="button"
            onClick={refresh}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Backend statistics */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {STAT_ITEMS.map((item) => (
              <StatCard
                key={item.key}
                item={item}
                value={dashboard.summary[item.key]}
              />
            ))}
          </div>

          <AppointmentBreakdown statuses={dashboard.appointmentsByStatus} />

          <RecentAppointments appointments={dashboard.recentAppointments} />
        </>
      )}

      <QuickActions />
    </section>
  );
}
