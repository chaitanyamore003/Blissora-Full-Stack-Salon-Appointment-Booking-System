import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getAdminDashboard } from "../../api/admin.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatPrice,
} from "../../utils/booking";

// ============================================================
// STYLES
// ============================================================

const CARD = `
  min-w-0 rounded-panel border border-line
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
  inline-flex items-center gap-2 rounded
  text-xs font-semibold !text-brand-text
  hover:underline
`;

// ============================================================
// DASHBOARD STATISTICS
// ============================================================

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
    icon: "calendar",
    to: "/admin/appointments",
  },
  {
    key: "todayAppointments",
    label: "Today's appointments",
    icon: "clock",
    to: "/admin/appointments",
  },
  {
    key: "totalRevenue",
    label: "Test mode revenue",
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
    color: "bg-brand-text",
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
    icon: "calendar",
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN");

// ============================================================
// HELPERS
// ============================================================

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

  return numberFormatter.format(number);
}

function formatCount(value) {
  return value === null || value === undefined
    ? "—"
    : numberFormatter.format(value);
}

function getCustomerName(appointment) {
  return (
    appointment.customer?.name ||
    appointment.customer?.user?.name ||
    appointment.customerName ||
    "Customer unavailable"
  );
}

function getStaffName(appointment) {
  return (
    appointment.staff?.user?.name ||
    appointment.staffName ||
    "Professional unavailable"
  );
}

function getServiceName(appointment) {
  return (
    appointment.serviceName || appointment.service?.name || "Salon appointment"
  );
}

function getAppointmentPath(appointment) {
  return `/admin/appointments/${encodeURIComponent(appointment.id)}`;
}

function getStatPath(item, date) {
  if (
    item.key === "todayAppointments" &&
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    const params = new URLSearchParams({
      from: date,
      to: date,
    });

    return `/admin/appointments?${params.toString()}`;
  }

  return item.to;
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

function DashboardHeader({ firstName, date, loading, onRefresh }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          SALON MANAGEMENT OVERVIEW
        </span>

        <h1
          id="admin-dashboard-title"
          className="
            break-words font-display
            !text-3xl !font-extrabold
            !tracking-headline !text-ink
            sm:!text-4xl
          "
        >
          {firstName ? `Hello, ${firstName}` : "Admin dashboard"}

          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          Monitor salon operations, appointments and customer activity from one
          workspace.
        </p>

        {date && (
          <span
            className="
              inline-flex self-start items-center gap-2
              rounded-full border border-line
              bg-surface px-3.5 py-2
              text-xs font-medium text-muted
            "
          >
            <BrandIcon name="calendar" size={16} className="text-brand-text" />
            {formatBookingDate(date)} · IST
          </span>
        )}
      </div>

      <Button variant="secondary" disabled={loading} onClick={onRefresh}>
        <RefreshIcon />
        Refresh dashboard
      </Button>
    </header>
  );
}

// ============================================================
// TEST MODE NOTICE
// ============================================================

function TestModeNotice() {
  return (
    <aside
      className="
        flex min-w-0 flex-wrap items-start
        justify-between gap-4
        rounded-card border border-warning/20
        bg-warning-soft p-4 sm:p-5
      "
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-surface text-warning
          "
        >
          <BrandIcon name="shield" size={21} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-sm font-bold text-warning">Razorpay Test Mode</p>

          <p className="text-xs leading-6 text-muted">
            Revenue statistics represent gross verified test payments in INR,
            not actual business income.
          </p>
        </div>
      </div>

      <span
        className="
          inline-flex items-center gap-1.5
          rounded-full border border-warning/20
          bg-surface px-3 py-1.5
          text-[11px] font-semibold text-warning
        "
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-current"
        />
        Sandbox environment
      </span>
    </aside>
  );
}

// ============================================================
// STATISTIC CARD
// ============================================================

function StatCard({ item, value, date }) {
  const path = getStatPath(item, date);

  const isRevenue = item.key === "totalRevenue";

  const isRating = item.key === "averageRating";

  const highlighted = isRevenue || isRating;

  return (
    <article
      className={`
        ${CARD}
        flex flex-col gap-4
        transition-colors duration-200
        hover:border-line-strong
        motion-reduce:transition-none
        ${highlighted ? "bg-brand-soft/30" : ""}
      `}
    >
      {/* Statistic icon and label */}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div
          className={`
            flex h-11 w-11 shrink-0
            items-center justify-center rounded-xl
            ${
              isRevenue
                ? "bg-brand text-brand-on"
                : "bg-brand-soft text-brand-text"
            }
          `}
        >
          <BrandIcon name={item.icon} size={22} />
        </div>

        {path && (
          <Link
            to={path}
            aria-label={`View ${item.label.toLowerCase()}`}
            className={`
              ${FOCUS}
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-full border border-line
              bg-canvas !text-muted
              transition-colors duration-200
              hover:border-brand
              hover:bg-brand-soft
              hover:!text-brand-text
              motion-reduce:transition-none
            `}
          >
            <BrandIcon name="diagonal" size={16} />
          </Link>
        )}

        {isRevenue && (
          <span
            className="
              rounded-full bg-warning-soft
              px-2.5 py-1 text-[10px]
              font-semibold text-warning
            "
          >
            Test mode
          </span>
        )}
      </div>

      {/* Statistic value */}

      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-xs font-medium leading-5 text-muted">{item.label}</p>

        <p
          className="
            break-words font-display
            !text-2xl !font-extrabold
            !tracking-tight tabular-nums
            !text-ink sm:!text-3xl
          "
        >
          {formatStat(item.key, value)}
        </p>

        {isRating && <RatingStars value={value} />}
      </div>

      {/* Card footer */}

      <div className="mt-auto border-t border-line pt-3">
        {path ? (
          <Link
            to={path}
            className={TEXT_LINK}
            aria-label={`View details for ${item.label.toLowerCase()}`}
          >
            View details
            <BrandIcon name="arrow" size={15} />
          </Link>
        ) : (
          <p className="text-xs leading-5 text-muted">{item.description}</p>
        )}
      </div>
    </article>
  );
}

// ============================================================
// AVERAGE RATING STARS
// ============================================================

function RatingStars({ value }) {
  const rating = parseNumber(value);

  if (rating === null || rating < 1 || rating > 5) {
    return null;
  }

  return (
    <div
      role="img"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
      className="flex items-center gap-1"
    >
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.min(100, Math.max(0, (rating - index) * 100));

        return (
          <span
            key={index}
            aria-hidden="true"
            className="relative inline-block text-lg leading-none text-line-strong"
          >
            ★
            <span
              className="
                absolute inset-y-0 left-0
                overflow-hidden text-brand
              "
              style={{ width: `${fill}%` }}
            >
              ★
            </span>
          </span>
        );
      })}
    </div>
  );
}

// ============================================================
// STATISTICS GRID
// ============================================================

function DashboardStatistics({ summary, date }) {
  return (
    <section
      aria-labelledby="dashboard-statistics-title"
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="dashboard-statistics-title"
          className="font-display !text-lg !font-extrabold !text-ink"
        >
          Salon overview
        </h2>

        <span className="text-xs font-medium text-muted">
          System statistics
        </span>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {STAT_ITEMS.map((item) => (
          <StatCard
            key={item.key}
            item={item}
            value={summary[item.key]}
            date={date}
          />
        ))}
      </div>
    </section>
  );
}

// ============================================================
// APPOINTMENT BREAKDOWN
// ============================================================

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
    <section className={`${CARD} flex flex-col gap-6`}>
      {/* Section heading */}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className="font-display !text-lg !font-extrabold !text-ink">
            Appointment breakdown
          </h2>

          <p className="text-xs leading-5 text-muted">
            Distribution of appointments by current status.
          </p>
        </div>

        <span
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="grid" size={21} />
        </span>
      </header>

      {/* Total appointments */}

      <div
        className="
          flex flex-col gap-4 rounded-card
          border border-line bg-canvas p-4
        "
      >
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted">
            Total appointments
          </span>

          <span
            className="
              font-display text-3xl font-extrabold
              tracking-tight tabular-nums text-ink
            "
          >
            {formatCount(total)}
          </span>
        </div>

        {/* Segmented status distribution */}

        <div
          aria-hidden="true"
          className="
            flex h-3 w-full overflow-hidden
            rounded-full bg-secondary
          "
        >
          {total > 0 &&
            records.map((item) =>
              item.count > 0 ? (
                <div
                  key={item.value}
                  className={`h-full ${item.color}`}
                  style={{
                    width: `${(item.count / total) * 100}%`,
                  }}
                />
              ) : null,
            )}
        </div>

        <p className="text-[11px] leading-5 text-muted">
          {total === null
            ? "Status distribution data is incomplete."
            : total === 0
              ? "No appointments recorded yet."
              : "Select a status below to view matching appointments."}
        </p>
      </div>

      {/* Individual status rows */}

      <div className="flex flex-col gap-5">
        {records.map((item) => {
          const percentage =
            total !== null && item.count !== null
              ? total > 0
                ? (item.count / total) * 100
                : 0
              : null;

          return (
            <Link
              key={item.value}
              to={`/admin/appointments?status=${item.value}`}
              className={`
                ${FOCUS}
                group flex min-w-0 flex-col
                gap-2.5 rounded-lg
              `}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`
                      h-2.5 w-2.5 shrink-0
                      rounded-full ${item.color}
                    `}
                  />

                  <span
                    className="
                      text-sm font-medium text-ink
                      group-hover:text-brand-text
                    "
                  >
                    {item.label}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-3">
                  {percentage !== null && (
                    <span className="text-xs tabular-nums text-muted">
                      {percentage.toFixed(1)}%
                    </span>
                  )}

                  <span className="text-sm font-bold tabular-nums text-ink">
                    {formatCount(item.count)}
                  </span>
                </span>
              </div>

              {percentage !== null && (
                <div
                  className="
                    h-2 overflow-hidden
                    rounded-full bg-secondary
                  "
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

      <div className="border-t border-line pt-4">
        <Link to="/admin/appointments" className={TEXT_LINK}>
          View all appointments
          <BrandIcon name="arrow" size={16} />
        </Link>
      </div>
    </section>
  );
}

// ============================================================
// QUICK ACTIONS
// ============================================================

function QuickActions() {
  return (
    <section className={`${CARD} flex flex-col gap-5`}>
      <header className="flex flex-col gap-2">
        <h2 className="font-display !text-lg !font-extrabold !text-ink">
          Management shortcuts
        </h2>

        <p className="text-xs leading-5 text-muted">
          Quickly access your salon management modules.
        </p>
      </header>

      <div className="flex min-w-0 flex-col gap-3">
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className={`
              ${FOCUS}
              group flex min-w-0 items-start gap-3.5
              rounded-card border border-line
              bg-canvas p-4
              transition-colors duration-200
              hover:border-brand
              hover:bg-brand-soft
              motion-reduce:transition-none
            `}
          >
            <span
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl bg-brand-soft
                text-brand-text
                transition-colors duration-200
                group-hover:bg-brand
                group-hover:text-brand-on
                motion-reduce:transition-none
              "
            >
              <BrandIcon name={action.icon} size={22} />
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <h3
                className="
                  font-display !text-sm
                  !font-bold !text-ink
                "
              >
                {action.title}
              </h3>

              <p className="text-xs leading-5 text-muted">
                {action.description}
              </p>
            </div>

            <span
              className="
                mt-1 shrink-0 text-muted
                transition-transform duration-200
                group-hover:translate-x-1
                group-hover:text-brand-text
                motion-reduce:transition-none
                motion-reduce:transform-none
              "
            >
              <BrandIcon name="arrow" size={18} />
            </span>
          </Link>
        ))}
      </div>
    </section>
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
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "C";

  return (
    <span
      aria-hidden="true"
      className="
        flex h-9 w-9 shrink-0
        items-center justify-center
        rounded-xl bg-brand-soft
        text-xs font-bold text-brand-text
      "
    >
      {initials}
    </span>
  );
}

// ============================================================
// RECENT APPOINTMENTS TABLE
// ============================================================

function RecentAppointmentsTable({ appointments }) {
  return (
    <div
      className="
        hidden min-w-0 overflow-hidden
        rounded-card border border-line md:block
      "
    >
      <div
        role="region"
        aria-label="Recent appointments table"
        tabIndex={0}
        className={`${FOCUS} overflow-x-auto`}
      >
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line bg-secondary">
            <tr>
              {[
                "Appointment",
                "Customer",
                "Professional",
                "Schedule",
                "Status",
                "Details",
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="
                    whitespace-nowrap px-4 py-4
                    text-[11px] font-bold uppercase
                    tracking-wider text-muted
                  "
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {appointments.map((appointment) => {
              const customerName = getCustomerName(appointment);

              const detailsPath = getAppointmentPath(appointment);

              return (
                <tr
                  key={appointment.id}
                  className="
                    transition-colors duration-150
                    hover:bg-secondary/60
                    motion-reduce:transition-none
                  "
                >
                  {/* Appointment reference */}

                  <td className="px-4 py-4 align-middle">
                    <div className="flex min-w-[120px] flex-col gap-1.5">
                      <Link
                        to={detailsPath}
                        className={`${TEXT_LINK} self-start`}
                      >
                        #{appointment.id}
                      </Link>

                      <span className="text-xs font-semibold leading-5 text-ink">
                        {getServiceName(appointment)}
                      </span>
                    </div>
                  </td>

                  {/* Customer */}

                  <td className="px-4 py-4 align-middle">
                    <div className="flex min-w-[130px] items-center gap-3">
                      <CustomerAvatar name={customerName} />

                      <span className="text-xs font-semibold leading-5 text-ink">
                        {customerName}
                      </span>
                    </div>
                  </td>

                  {/* Professional */}

                  <td className="px-4 py-4 align-middle">
                    <span className="text-xs font-medium text-ink">
                      {getStaffName(appointment)}
                    </span>
                  </td>

                  {/* Appointment schedule */}

                  <td className="px-4 py-4 align-middle">
                    <div className="flex min-w-[130px] flex-col gap-1.5">
                      <span className="text-xs font-semibold leading-5 text-ink">
                        {formatBookingDate(appointment.startDateTime)}
                      </span>

                      <span className="text-xs leading-5 text-muted">
                        {formatSlotRange(
                          appointment.startDateTime,
                          appointment.endDateTime,
                        )}
                      </span>
                    </div>
                  </td>

                  {/* Appointment status */}

                  <td className="px-4 py-4 align-middle">
                    <AppointmentStatus status={appointment.status} />
                  </td>

                  {/* Management link */}

                  <td className="px-4 py-4 align-middle">
                    <Link
                      to={detailsPath}
                      aria-label={`View appointment ${appointment.id}`}
                      className={`
                        ${FOCUS}
                        inline-flex h-9 w-9
                        items-center justify-center
                        rounded-lg border border-line
                        bg-surface !text-muted
                        transition-colors
                        hover:border-brand
                        hover:bg-brand-soft
                        hover:!text-brand-text
                        motion-reduce:transition-none
                      `}
                    >
                      <BrandIcon name="arrow" size={17} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================
// MOBILE RECENT APPOINTMENT CARD
// ============================================================

function RecentAppointmentCard({ appointment }) {
  const customerName = getCustomerName(appointment);

  return (
    <article
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="scissors" size={20} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <Link
              to={getAppointmentPath(appointment)}
              className={`${TEXT_LINK} self-start`}
            >
              Booking #{appointment.id}
            </Link>

            <h3 className="break-words !text-sm !font-bold !text-ink">
              {getServiceName(appointment)}
            </h3>
          </div>
        </div>

        <AppointmentStatus status={appointment.status} />
      </div>

      {/* Customer and professional */}

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <CustomerAvatar name={customerName} />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-muted">Customer</span>

            <span className="break-words text-xs font-semibold text-ink">
              {customerName}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <span
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-xl bg-secondary text-muted
            "
          >
            <BrandIcon name="user" size={18} />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-muted">Professional</span>

            <span className="break-words text-xs font-semibold text-ink">
              {getStaffName(appointment)}
            </span>
          </div>
        </div>
      </div>

      {/* Schedule */}

      <div
        className="
          flex items-start gap-3
          rounded-xl border border-line
          bg-surface p-3
        "
      >
        <BrandIcon
          name="calendar"
          size={18}
          className="mt-0.5 text-brand-text"
        />

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink">
            {formatBookingDate(appointment.startDateTime)}
          </span>

          <span className="text-xs leading-5 text-muted">
            {formatSlotRange(
              appointment.startDateTime,
              appointment.endDateTime,
            )}{" "}
            · IST
          </span>
        </div>
      </div>

      <Link
        to={getAppointmentPath(appointment)}
        className={`
          ${FOCUS}
          inline-flex min-h-[40px] items-center
          justify-center gap-2 rounded-xl
          border border-line bg-surface
          px-4 py-2.5 text-xs font-semibold
          !text-ink hover:border-brand
          hover:bg-brand-soft hover:!text-brand-text
        `}
      >
        Manage appointment
        <BrandIcon name="arrow" size={16} />
      </Link>
    </article>
  );
}

// ============================================================
// RECENT APPOINTMENTS
// ============================================================

function RecentAppointments({ appointments }) {
  return (
    <section className={`${CARD} flex flex-col gap-5`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className="font-display !text-lg !font-extrabold !text-ink">
            Recent appointments
          </h2>

          <p className="text-xs leading-5 text-muted">
            Latest bookings created in the system. All appointment times are in
            IST.
          </p>
        </div>

        <Link
          to="/admin/appointments"
          className={`
            ${FOCUS}
            inline-flex min-h-[36px] items-center
            justify-center gap-2 rounded-xl
            border border-line bg-canvas
            px-3.5 py-2 text-xs font-semibold
            !text-ink hover:border-brand
            hover:bg-brand-soft hover:!text-brand-text
          `}
        >
          View all
          <BrandIcon name="arrow" size={16} />
        </Link>
      </header>

      {!appointments.length ? (
        <div
          className="
            flex flex-col items-center gap-3
            rounded-card border border-dashed
            border-line-strong bg-canvas
            px-5 py-12 text-center
          "
        >
          <span
            className="
              flex h-14 w-14 items-center
              justify-center rounded-2xl
              bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="calendar" size={27} />
          </span>

          <h3 className="font-display !text-base !font-bold !text-ink">
            No appointments yet
          </h3>

          <p className="max-w-sm text-sm leading-6 text-muted">
            Recent bookings will appear here when customers schedule their
            appointments.
          </p>
        </div>
      ) : (
        <>
          <RecentAppointmentsTable appointments={appointments} />

          <div className="grid min-w-0 gap-3 min-[520px]:grid-cols-2 md:hidden">
            {appointments.map((appointment) => (
              <RecentAppointmentCard
                key={appointment.id}
                appointment={appointment}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// ============================================================
// LOADING SKELETON
// ============================================================

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading administrator dashboard"
      className="
        flex min-w-0 animate-pulse flex-col gap-6
        motion-reduce:animate-none
      "
    >
      {/* Statistics skeleton */}

      <div className="h-5 w-36 rounded-lg bg-line" />

      <div className="grid min-w-0 grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={`${CARD} flex flex-col gap-4`}>
            <div className="flex items-center justify-between gap-3">
              <div className="h-11 w-11 rounded-xl bg-brand-soft" />

              <div className="h-8 w-8 rounded-full bg-secondary" />
            </div>

            <div className="h-3 w-2/3 rounded bg-line" />

            <div className="h-8 w-3/4 rounded-lg bg-secondary" />

            <div className="border-t border-line pt-3">
              <div className="h-3 w-1/2 rounded bg-line" />
            </div>
          </div>
        ))}
      </div>

      {/* Breakdown skeleton */}

      <div className={CARD}>
        <div className="mb-5 h-6 w-48 rounded-lg bg-line" />

        <div className="mb-6 h-24 rounded-card bg-secondary" />

        <div className="flex flex-col gap-5">
          {STATUS_ITEMS.map((item) => (
            <div key={item.value} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-line" />

                <div className="h-4 w-8 rounded bg-secondary" />
              </div>

              <div className="h-2 rounded-full bg-secondary" />
            </div>
          ))}
        </div>
      </div>

      {/* Recent appointments skeleton */}

      <div className={CARD}>
        <div className="mb-5 h-6 w-44 rounded-lg bg-line" />

        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="
              flex items-center justify-between
              gap-4 border-b border-line
              py-4 last:border-b-0
            "
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-secondary" />

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="h-4 w-1/2 rounded bg-line" />

                <div className="h-3 w-2/3 rounded bg-secondary" />
              </div>
            </div>

            <div className="h-7 w-20 shrink-0 rounded-full bg-brand-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// MAIN ADMIN DASHBOARD
// ============================================================

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;
  const error = current?.error;
  const dashboard = current?.dashboard;

  const firstName = user?.name?.trim().split(/\s+/)[0];

  // ==========================================================
  // LOAD DASHBOARD
  // ==========================================================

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

  // ==========================================================
  // REFRESH DASHBOARD
  // ==========================================================

  function refresh() {
    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="admin-dashboard-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Dashboard introduction */}

      <DashboardHeader
        firstName={firstName}
        date={dashboard?.date}
        loading={loading}
        onRefresh={refresh}
      />

      {/* Payment environment disclosure */}

      <TestModeNotice />

      {/* Dashboard data */}

      <div aria-busy={loading} className="flex min-w-0 flex-col gap-6 sm:gap-8">
        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <>
            <div className={`${CARD} flex flex-col gap-4`}>
              <h2 className="font-display !text-lg !font-extrabold !text-ink">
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

            <QuickActions />
          </>
        ) : (
          <>
            {/* Backend statistics */}

            <DashboardStatistics
              summary={dashboard.summary}
              date={dashboard.date}
            />

            {/* Appointment distribution and shortcuts */}

            <div className="grid min-w-0 gap-5 xl:grid-cols-[1.15fr_1fr]">
              <AppointmentBreakdown statuses={dashboard.appointmentsByStatus} />

              <QuickActions />
            </div>

            {/* Latest appointment records */}

            <RecentAppointments appointments={dashboard.recentAppointments} />
          </>
        )}
      </div>
    </section>
  );
}
