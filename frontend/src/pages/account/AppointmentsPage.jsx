import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getAppointments } from "../../api/appointment.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

// ============================================================
// CONFIGURATION
// ============================================================

const PAGE_SIZE = 10;

const NUMBER_FORMAT = new Intl.NumberFormat("en-IN");

const STATUS_OPTIONS = [
  { value: "", label: "All appointments" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PENDING_PAYMENT", label: "Pending payment" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "NO_SHOW", label: "No-show" },
  { value: "EXPIRED", label: "Expired" },
];

const STATUS_STYLES = {
  CONFIRMED: "bg-success-soft text-success",
  COMPLETED: "bg-brand-soft text-brand-text",
  PENDING_PAYMENT: "bg-warning-soft text-warning",
  CANCELLED: "bg-danger-soft text-danger",
  NO_SHOW: "bg-secondary text-muted",
  EXPIRED: "bg-secondary text-muted",
};

const PAYMENT_CONFIG = {
  PAID: {
    label: "Payment verified",
    icon: "check",
    style: "text-success",
  },

  PENDING: {
    label: "Payment pending",
    icon: "clock",
    style: "text-warning",
  },

  EXPIRED: {
    label: "Payment expired",
    icon: "info",
    style: "text-muted",
  },
};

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
  inline-flex min-h-[44px]
  items-center justify-center gap-2.5
  rounded-xl border border-transparent
  bg-brand px-5 py-2.5
  text-sm font-semibold !text-brand-on
  transition-colors duration-200
  hover:bg-brand-hover
  motion-reduce:transition-none
`;

const SECONDARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[44px]
  items-center justify-center gap-2
  rounded-xl border border-line
  bg-surface px-4 py-2.5
  text-sm font-semibold !text-ink
  transition-colors duration-200
  hover:border-brand hover:bg-brand-soft
  hover:!text-brand-text
  motion-reduce:transition-none
`;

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

function getStaffName(appointment) {
  return (
    appointment.staff?.user?.name ||
    appointment.staff?.name ||
    appointment.staffName ||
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
    (name || "Professional")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "P"
  );
}

function formatAmount(value) {
  if (value == null || String(value).trim() === "") {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? formatPrice(amount) : "—";
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

// ============================================================
// SHARED APPOINTMENT STATUS
//
// Preserve this named export because other customer,
// staff and admin pages import this component.
// ============================================================

export function AppointmentStatus({ status }) {
  const label =
    STATUS_OPTIONS.find((option) => option.value && option.value === status)
      ?.label || "Unknown status";

  const styles = Object.hasOwn(STATUS_STYLES, status)
    ? STATUS_STYLES[status]
    : "bg-secondary text-muted";

  return (
    <span
      className={`
        inline-flex w-fit shrink-0
        items-center gap-1.5
        rounded-full px-3 py-1.5
        text-[11px] font-semibold
        ${styles}
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />

      {label}
    </span>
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

function PageHeader() {
  return (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          YOUR SALON VISITS
        </span>

        <h1
          id="appointments-title"
          className="
            font-display !text-3xl
            !font-extrabold !leading-tight
            !tracking-headline !text-ink
            sm:!text-4xl
          "
        >
          My appointments
          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          View your bookings, check appointment statuses and manage your salon
          visits in one place.
        </p>
      </div>

      <Link to="/booking" className={PRIMARY_LINK}>
        <BrandIcon name="plus" size={18} />
        Book appointment
        <BrandIcon name="arrow" size={17} />
      </Link>
    </header>
  );
}

// ============================================================
// APPOINTMENT STATISTIC CARD
// ============================================================

function StatisticCard({ icon, label, value, description, primary = false }) {
  return (
    <article
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-surface p-4 shadow-card sm:p-5
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center rounded-xl
            ${
              primary
                ? "bg-brand text-brand-on"
                : "bg-brand-soft text-brand-text"
            }
          `}
        >
          <BrandIcon name={icon} size={21} />
        </span>

        <span className="text-xs font-medium text-muted">{label}</span>
      </div>

      <p
        className="
          font-display !text-3xl
          !font-extrabold !tracking-headline
          tabular-nums !text-ink
        "
      >
        {NUMBER_FORMAT.format(value)}
      </p>

      <p className="text-xs leading-5 text-muted">{description}</p>
    </article>
  );
}

// ============================================================
// APPOINTMENT SUMMARY
// ============================================================

function AppointmentSummary({ appointments, pagination, status }) {
  const hasTotal = pagination?.total != null;

  const confirmed = appointments.filter(
    (appointment) => appointment.status === "CONFIRMED",
  ).length;

  const completed = appointments.filter(
    (appointment) => appointment.status === "COMPLETED",
  ).length;

  return (
    <section
      aria-label="Appointment summary"
      className="flex min-w-0 flex-col gap-3"
    >
      <div className="grid min-w-0 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">
        <StatisticCard
          icon="calendar"
          label={
            hasTotal
              ? status
                ? "Matching bookings"
                : "Total bookings"
              : "Bookings loaded"
          }
          value={hasTotal ? pagination.total : appointments.length}
          description={
            status
              ? "Appointments matching your filter."
              : "Your salon appointment history."
          }
          primary
        />

        <StatisticCard
          icon="check"
          label="Confirmed"
          value={confirmed}
          description="Confirmed bookings on this page."
        />

        <StatisticCard
          icon="heart"
          label="Completed"
          value={completed}
          description="Completed visits on this page."
        />
      </div>

      <p className="text-[11px] leading-5 text-muted">
        Confirmed and completed counts reflect the appointments currently
        displayed.
      </p>
    </section>
  );
}

// ============================================================
// APPOINTMENT FILTERS
// ============================================================

function AppointmentFilters({ status, loading, onChange, onRefresh }) {
  return (
    <section className={CARD}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="grid" size={21} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <h2
              className="
                font-display !text-base
                !font-extrabold !text-ink
              "
            >
              Appointment status
            </h2>

            <p className="text-xs leading-5 text-muted">
              Find bookings by their current status.
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={loading}
          onClick={onRefresh}
        >
          <RefreshIcon />
          Refresh
        </Button>
      </header>

      <div
        role="group"
        aria-label="Filter appointments by status"
        className="flex min-w-0 flex-wrap gap-2"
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
                items-center justify-center gap-1.5
                rounded-full border px-3.5 py-2
                text-xs font-semibold
                transition-colors duration-200
                motion-reduce:transition-none
                ${
                  active
                    ? "border-brand bg-brand text-brand-on"
                    : `
                        border-line bg-surface text-muted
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
// PROFESSIONAL INFORMATION
// ============================================================

function ProfessionalInformation({ name }) {
  return (
    <div
      className="
        flex min-w-0 items-center gap-3
        rounded-card border border-line
        bg-canvas p-3.5
      "
    >
      <span
        aria-hidden="true"
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-xl bg-brand-soft
          text-sm font-extrabold text-brand-text
        "
      >
        {getInitials(name)}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[11px] font-medium text-muted">
          Your salon professional
        </span>

        <p className="break-words text-sm font-bold text-ink">{name}</p>
      </div>

      <BrandIcon name="user" size={19} className="shrink-0 text-muted" />
    </div>
  );
}

// ============================================================
// SCHEDULE ITEM
// ============================================================

function ScheduleItem({ icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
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
        <dt className="text-[11px] font-medium text-muted">{label}</dt>

        <dd className="break-words text-xs font-bold leading-5 text-ink">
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
    <dl
      className="
        grid min-w-0 gap-4
        rounded-card border border-line
        bg-canvas p-4
        min-[480px]:grid-cols-2
        sm:grid-cols-3
      "
    >
      <ScheduleItem
        icon="calendar"
        label="Appointment date"
        value={formatBookingDate(appointment.startDateTime)}
      />

      <ScheduleItem
        icon="clock"
        label="Time (IST)"
        value={formatSlotRange(
          appointment.startDateTime,
          appointment.endDateTime,
        )}
      />

      <ScheduleItem
        icon="clock"
        label="Duration"
        value={formatDuration(appointment.durationMinutes)}
      />
    </dl>
  );
}

// ============================================================
// PAYMENT INFORMATION
// ============================================================

function PaymentInformation({ status }) {
  const config = Object.hasOwn(PAYMENT_CONFIG, status)
    ? PAYMENT_CONFIG[status]
    : {
        label: "Payment status unavailable",
        icon: "info",
        style: "text-muted",
      };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span
        className={`
          flex items-center gap-1.5
          text-xs font-semibold
          ${config.style}
        `}
      >
        <BrandIcon name={config.icon} size={16} />

        {config.label}
      </span>

      <span className="text-[11px] leading-5 text-muted">
        Razorpay Test Mode
      </span>
    </div>
  );
}

// ============================================================
// PENDING PAYMENT NOTICE
// ============================================================

function PendingPaymentNotice() {
  return (
    <div
      className="
        flex min-w-0 items-start gap-3
        rounded-xl border border-warning/20
        bg-warning-soft p-3.5
      "
    >
      <BrandIcon
        name="info"
        size={18}
        className="mt-0.5 shrink-0 text-warning"
      />

      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-xs font-bold text-warning">
          Booking awaiting payment
        </p>

        <p className="text-xs leading-5 text-muted">
          This appointment is not confirmed until its payment has been
          successfully verified.
        </p>
      </div>
    </div>
  );
}

// ============================================================
// APPOINTMENT CARD
// ============================================================

function AppointmentCard({ appointment }) {
  const staffName = getStaffName(appointment);
  const serviceName = getServiceName(appointment);
  const paymentStatus = appointment.payment?.status;

  const detailsPath = `/account/appointments/${encodeURIComponent(appointment.id)}`;

  return (
    <article
      className="
        flex min-w-0 flex-col overflow-hidden
        rounded-panel border border-line
        bg-surface shadow-card
        transition-colors duration-200
        hover:border-line-strong
        motion-reduce:transition-none
      "
    >
      {/* Appointment reference */}

      <header
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-3
          border-b border-line bg-canvas
          px-5 py-4 sm:px-6
        "
      >
        <div className="flex items-center gap-2">
          <BrandIcon name="calendar" size={17} className="text-brand-text" />

          <Link
            to={detailsPath}
            className={`
              ${FOCUS}
              rounded text-xs font-semibold
              !text-muted hover:!text-brand-text
            `}
          >
            Appointment #{appointment.id}
          </Link>
        </div>

        <AppointmentStatus status={appointment.status} />
      </header>

      {/* Appointment content */}

      <div className="flex min-w-0 flex-col gap-5 p-5 sm:p-6">
        {/* Treatment and amount */}

        <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className="
                flex h-14 w-14 shrink-0
                items-center justify-center
                rounded-2xl bg-brand text-brand-on
              "
            >
              <BrandIcon name="scissors" size={26} />
            </span>

            <div className="flex min-w-0 flex-col gap-1.5">
              <span
                className="
                  text-[10px] font-bold uppercase
                  tracking-[0.12em] text-brand-text
                "
              >
                YOUR TREATMENT
              </span>

              <h2
                className="
                  break-words font-display
                  !text-xl !font-extrabold
                  !tracking-tight !text-ink
                "
              >
                {serviceName}
              </h2>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] font-medium text-muted">
              Booking amount
            </span>

            <p
              className="
                break-words font-display
                !text-2xl !font-extrabold
                !tracking-tight tabular-nums
                !text-ink
              "
            >
              {formatAmount(appointment.price)}
            </p>
          </div>
        </div>

        {/* Assigned professional */}

        <ProfessionalInformation name={staffName} />

        {/* Date, time and duration */}

        <AppointmentSchedule appointment={appointment} />

        {/* Pending payment state */}

        {appointment.status === "PENDING_PAYMENT" && <PendingPaymentNotice />}

        {/* Payment status and appointment details */}

        <footer
          className="
            flex min-w-0 flex-wrap items-center
            justify-between gap-4
            border-t border-line pt-5
          "
        >
          <PaymentInformation status={paymentStatus} />

          <Link
            to={detailsPath}
            aria-label={`View appointment ${appointment.id} details`}
            className={
              appointment.status === "CONFIRMED" ||
              appointment.status === "PENDING_PAYMENT"
                ? PRIMARY_LINK
                : SECONDARY_LINK
            }
          >
            View details
            <BrandIcon name="arrow" size={17} />
          </Link>
        </footer>
      </div>
    </article>
  );
}

// ============================================================
// RESULTS TOOLBAR
// ============================================================

function ResultsToolbar({
  status,
  page,
  loading,
  error,
  count,
  total,
  onClear,
}) {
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

        <p role="status" aria-live="polite" className="text-sm text-muted">
          {loading ? (
            "Loading your appointments..."
          ) : error ? (
            "Appointments are currently unavailable."
          ) : total != null ? (
            <>
              <strong className="font-bold text-ink">
                {NUMBER_FORMAT.format(total)}
              </strong>{" "}
              {total === 1 ? "appointment" : "appointments"}
              {" found"}
            </>
          ) : (
            <>
              <strong className="font-bold text-ink">
                {NUMBER_FORMAT.format(count)}
              </strong>{" "}
              {count === 1 ? "appointment" : "appointments"}
              {" on this page"}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {(status || page > 1) && (
          <button
            type="button"
            onClick={onClear}
            className={`
              ${FOCUS}
              inline-flex items-center gap-1.5
              rounded-lg px-2 py-1.5
              text-xs font-semibold text-brand-text
              hover:bg-brand-soft
            `}
          >
            <BrandIcon name="close" size={14} />
            Reset filters
          </button>
        )}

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
    </div>
  );
}

// ============================================================
// APPOINTMENT LOADING SKELETON
// ============================================================

function AppointmentsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading appointments"
      className="
        flex min-w-0 animate-pulse
        flex-col gap-5
        motion-reduce:animate-none
      "
    >
      {/* Summary skeleton */}

      <div className="grid min-w-0 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} aria-hidden="true" className={CARD}>
            <div className="flex items-center justify-between gap-3">
              <div className="h-10 w-10 rounded-xl bg-brand-soft" />

              <div className="h-3 w-20 rounded bg-secondary" />
            </div>

            <div className="h-9 w-16 rounded bg-line" />

            <div className="h-3 w-3/4 rounded bg-secondary" />
          </div>
        ))}
      </div>

      {/* Appointment cards */}

      {[0, 1, 2].map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className="
            min-w-0 overflow-hidden
            rounded-panel border border-line
            bg-surface
          "
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas p-5">
            <div className="h-4 w-32 rounded bg-line" />

            <div className="h-6 w-24 rounded-full bg-secondary" />
          </div>

          <div className="flex min-w-0 flex-col gap-5 p-5">
            <div className="flex min-w-0 items-center gap-4">
              <div className="h-14 w-14 shrink-0 rounded-2xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-3 w-24 rounded bg-secondary" />

                <div className="h-6 w-2/3 rounded bg-line" />
              </div>

              <div className="h-8 w-16 shrink-0 rounded bg-secondary" />
            </div>

            <div className="h-16 rounded-card bg-secondary" />

            <div className="grid min-w-0 gap-4 rounded-card border border-line bg-canvas p-4 sm:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex min-w-0 items-center gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-lg bg-brand-soft" />

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="h-3 w-2/3 rounded bg-secondary" />

                    <div className="h-4 w-full rounded bg-line" />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <div className="flex flex-col gap-2">
                <div className="h-3 w-24 rounded bg-line" />

                <div className="h-3 w-28 rounded bg-secondary" />
              </div>

              <div className="h-11 w-32 rounded-xl bg-brand-soft" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ERROR AND EMPTY STATES
// ============================================================

function AppointmentState({ error, filtered, onRetry, onClear }) {
  return (
    <div
      className={`
        ${CARD}
        items-center gap-5
        py-12 text-center sm:py-16
      `}
    >
      <span
        className={`
          flex h-16 w-16 shrink-0
          items-center justify-center rounded-2xl
          ${
            error
              ? "bg-danger-soft text-danger"
              : "bg-brand-soft text-brand-text"
          }
        `}
      >
        <BrandIcon
          name={error ? "info" : filtered ? "search" : "calendar"}
          size={30}
        />
      </span>

      <div className="flex min-w-0 flex-col gap-2">
        <h2
          className="
            font-display !text-xl
            !font-extrabold !text-ink
          "
        >
          {error
            ? "Unable to load appointments"
            : filtered
              ? "No matching appointments"
              : "No appointments yet"}
        </h2>

        {!error && (
          <p className="max-w-sm text-sm leading-7 text-muted">
            {filtered
              ? "Try selecting a different appointment status to find your bookings."
              : "Your salon appointments will appear here. Discover our treatments and make time for your first visit."}
          </p>
        )}
      </div>

      {error ? (
        <>
          <div className="w-full max-w-lg text-left">
            <FormError message={error} />
          </div>

          <Button variant="secondary" onClick={onRetry}>
            <RefreshIcon />
            Try again
          </Button>
        </>
      ) : filtered ? (
        <Button variant="secondary" onClick={onClear}>
          View all appointments
        </Button>
      ) : (
        <Link to="/services" className={PRIMARY_LINK}>
          <BrandIcon name="sparkle" size={18} />
          Explore treatments
          <BrandIcon name="arrow" size={17} />
        </Link>
      )}
    </div>
  );
}

// ============================================================
// APPOINTMENT PAGINATION
// ============================================================

function Pagination({ page, pagination, onPageChange }) {
  if (!pagination || (page <= 1 && !(pagination.totalPages > 1))) {
    return null;
  }

  const canGoNext =
    pagination.totalPages !== null && page < pagination.totalPages;

  return (
    <nav
      aria-label="Appointment pagination"
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface p-4 shadow-card
      "
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <BrandIcon name="arrow" size={16} className="rotate-180" />
        Previous
      </Button>

      <span className="text-xs font-medium text-muted">
        Page <strong className="font-bold text-ink">{pagination.page}</strong>
        {pagination.totalPages !== null && (
          <> of {Math.max(1, pagination.totalPages)}</>
        )}
      </span>

      <Button
        variant="secondary"
        size="sm"
        disabled={!canGoNext}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <BrandIcon name="arrow" size={16} />
      </Button>
    </nav>
  );
}

// ============================================================
// DEMONSTRATION ENVIRONMENT NOTICE
// ============================================================

function BookingInformation() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-3
        rounded-card border border-line
        bg-surface p-4
      "
    >
      <BrandIcon
        name="shield"
        size={20}
        className="mt-0.5 shrink-0 text-brand-text"
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-xs font-bold text-ink">
          Appointment and payment information
        </p>

        <p className="text-xs leading-6 text-muted">
          All appointment times are displayed in Indian Standard Time (IST).
          Blissora uses Razorpay Test Mode, so no actual money is charged when
          making a demonstration booking.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// MAIN CUSTOMER APPOINTMENTS PAGE
// ============================================================

export default function AppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  // ==========================================================
  // URL-BASED FILTERS
  // ==========================================================

  const requestedStatus = searchParams.get("status") || "";

  const status = STATUS_OPTIONS.some(
    (option) => option.value === requestedStatus,
  )
    ? requestedStatus
    : "";

  const page = parseInteger(searchParams.get("page")) || 1;

  // Identify the active API request to prevent
  // old results from appearing after a filter change.

  const requestKey = JSON.stringify([status, page, loadAttempt]);

  const current = result?.key === requestKey ? result : null;

  const loading = !current;
  const error = current?.error;

  const appointments = current?.appointments || [];

  const pagination = current?.pagination;

  // ==========================================================
  // LOAD CUSTOMER APPOINTMENTS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      try {
        const data = await getAppointments(
          {
            ...(status && { status }),
            page,
            limit: PAGE_SIZE,
          },
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data)
          ? data
          : (data?.appointments ?? data?.records);

        if (!Array.isArray(records)) {
          throw new Error("Unexpected appointment history response.");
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

          error: errorMessage(error, "Unable to retrieve your appointments."),
        });
      }
    }

    void loadAppointments();

    return () => controller.abort();
  }, [status, page, requestKey]);

  // ==========================================================
  // UPDATE FILTERS AND PAGINATION
  // ==========================================================

  function updateFilters(nextStatus, nextPage = 1) {
    const params = new URLSearchParams();

    if (nextStatus) {
      params.set("status", nextStatus);
    }

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    setSearchParams(params);
  }

  function clearFilters() {
    updateFilters("");
  }

  function retry() {
    setLoadAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="appointments-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page introduction */}

      <PageHeader />

      {/* Appointment status filters */}

      <AppointmentFilters
        status={status}
        loading={loading}
        onChange={updateFilters}
        onRefresh={retry}
      />

      {/* Appointment summary */}

      {!loading && !error && (
        <AppointmentSummary
          appointments={appointments}
          pagination={pagination}
          status={status}
        />
      )}

      {/* Appointment history */}

      <section
        aria-labelledby="appointment-history-title"
        className="flex min-w-0 flex-col gap-4"
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            id="appointment-history-title"
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Appointment history
          </h2>

          <p className="text-xs leading-5 text-muted">
            Select an appointment to view its booking details.
          </p>
        </div>

        {/* Results toolbar */}

        <ResultsToolbar
          status={status}
          page={page}
          loading={loading}
          error={error}
          count={appointments.length}
          total={pagination?.total}
          onClear={clearFilters}
        />

        {/* Appointment results */}

        <div aria-busy={loading} className="min-w-0">
          {loading ? (
            <AppointmentsSkeleton />
          ) : error || appointments.length === 0 ? (
            <AppointmentState
              error={error}
              filtered={Boolean(status) || page > 1}
              onRetry={retry}
              onClear={clearFilters}
            />
          ) : (
            <div className="flex min-w-0 flex-col gap-5">
              {appointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                />
              ))}
            </div>
          )}
        </div>

        {/* Server-driven pagination */}

        {!loading && !error && (
          <Pagination
            page={page}
            pagination={pagination}
            onPageChange={(nextPage) => updateFilters(status, nextPage)}
          />
        )}
      </section>

      {/* Payment and timezone information */}

      <BookingInformation />
    </section>
  );
}
