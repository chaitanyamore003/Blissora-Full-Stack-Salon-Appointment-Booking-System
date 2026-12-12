import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getAdminAppointments } from "../../api/admin.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

const PAGE_SIZE = 10;

// ============================================================
// STYLES
// ============================================================

const CARD = `
  min-w-0 rounded-panel border border-line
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
  motion-reduce:transition-none
`;

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

const MANAGE_LINK = `
  ${FOCUS}
  inline-flex min-h-[36px] items-center
  justify-center gap-2 whitespace-nowrap
  rounded-xl border border-line
  bg-surface px-3.5 py-2
  text-xs font-semibold !text-ink
  transition-colors duration-200
  hover:border-brand hover:bg-brand-soft
  hover:!text-brand-text
  motion-reduce:transition-none
`;

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PENDING_PAYMENT", label: "Pending payment" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "NO_SHOW", label: "No-show" },
  { value: "EXPIRED", label: "Expired" },
];

const EMPTY_FILTERS = {
  status: "",
  from: "",
  to: "",
  customerId: "",
  staffId: "",
  serviceId: "",
};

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

function validId(value) {
  return /^[1-9]\d*$/.test(value || "") && Number.isSafeInteger(Number(value));
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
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

function getCustomerEmail(appointment) {
  return appointment.customer?.email || appointment.customer?.user?.email;
}

function getDetailsPath(appointment) {
  return `/admin/appointments/${encodeURIComponent(appointment.id)}`;
}

function formatAmount(value) {
  if (value == null || String(value).trim() === "") {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? formatPrice(amount) : "—";
}

function isReadyToUpdate(appointment, now) {
  const endTime = Date.parse(appointment.endDateTime);

  return (
    appointment.status === "CONFIRMED" &&
    Number.isFinite(endTime) &&
    endTime <= now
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
          APPOINTMENT MANAGEMENT
        </span>

        <h1
          id="admin-appointments-title"
          className="
            font-display !text-3xl
            !font-extrabold !tracking-headline
            !text-ink sm:!text-4xl
          "
        >
          Appointment management
          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          Monitor salon bookings, customer visits, appointment schedules and
          service outcomes.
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
// APPOINTMENT FILTERS
// ============================================================

function AppointmentFilters({ filters, onApply }) {
  const [values, setValues] = useState(filters);
  const [error, setError] = useState("");

  const activeCount = Object.values(filters).filter(Boolean).length;

  const advancedActive = Boolean(
    filters.customerId || filters.staffId || filters.serviceId,
  );

  function updateField(field, value) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (
      (values.from && !validDate(values.from)) ||
      (values.to && !validDate(values.to))
    ) {
      setError("Enter valid appointment dates.");
      return;
    }

    if (values.from && values.to && values.from > values.to) {
      setError("The end date must be on or after the start date.");

      return;
    }

    for (const field of ["customerId", "staffId", "serviceId"]) {
      if (values[field] && !validId(values[field])) {
        setError("Enter valid positive numeric IDs.");
        return;
      }
    }

    onApply(values, 1);
  }

  function resetFilters() {
    setValues({ ...EMPTY_FILTERS });
    setError("");
    onApply(EMPTY_FILTERS, 1);
  }

  return (
    <form onSubmit={handleSubmit} className={`${CARD} flex flex-col gap-5`}>
      {/* Filter heading */}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="search" size={22} />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="font-display !text-lg !font-extrabold !text-ink">
              Filter appointments
            </h2>

            <p className="text-xs leading-5 text-muted">
              Find appointments by status, schedule, customer, professional or
              treatment.
            </p>
          </div>
        </div>

        {activeCount > 0 && (
          <span
            className="
              rounded-full bg-brand-soft
              px-3 py-1.5 text-xs
              font-semibold text-brand-text
            "
          >
            {activeCount} active {activeCount === 1 ? "filter" : "filters"}
          </span>
        )}
      </header>

      {/* Primary filters */}

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            Appointment status
          </span>

          <span className="relative min-w-0">
            <select
              value={values.status}
              onChange={(event) => updateField("status", event.target.value)}
              className={`
                ${FIELD}
                appearance-none pr-10
                [&>option]:bg-surface
                [&>option]:text-ink
              `}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <span
              aria-hidden="true"
              className="
                pointer-events-none absolute
                inset-y-0 right-4
                flex items-center text-muted
              "
            >
              <BrandIcon name="down" size={17} />
            </span>
          </span>
        </label>

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-semibold text-ink">From date</span>

          <input
            type="date"
            value={values.from}
            max={values.to || undefined}
            onChange={(event) => updateField("from", event.target.value)}
            className={FIELD}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-semibold text-ink">To date</span>

          <input
            type="date"
            value={values.to}
            min={values.from || undefined}
            onChange={(event) => updateField("to", event.target.value)}
            className={FIELD}
          />
        </label>
      </div>

      {/* Advanced filters */}

      <details
        open={advancedActive || undefined}
        className="
          group min-w-0 rounded-card
          border border-line bg-canvas p-4
        "
      >
        <summary
          className={`
            ${FOCUS}
            flex cursor-pointer list-none
            items-center justify-between gap-3
            rounded-lg
            [&::-webkit-details-marker]:hidden
          `}
        >
          <span className="flex items-center gap-3">
            <BrandIcon name="grid" size={18} className="text-brand-text" />

            <span className="text-sm font-semibold text-ink">
              Advanced filters
            </span>
          </span>

          <span
            className="
              flex h-7 w-7 shrink-0 items-center
              justify-center rounded-full
              bg-secondary text-muted
              transition-transform duration-200
              group-open:rotate-180
              motion-reduce:transition-none
            "
          >
            <BrandIcon name="down" size={16} />
          </span>
        </summary>

        <div className="mt-4 flex min-w-0 flex-col gap-4 border-t border-line pt-4">
          <div className="grid min-w-0 gap-4 sm:grid-cols-3">
            {[
              ["customerId", "Customer ID"],
              ["staffId", "Staff profile ID"],
              ["serviceId", "Service ID"],
            ].map(([field, label]) => (
              <label key={field} className="flex min-w-0 flex-col gap-2">
                <span className="text-xs font-semibold text-ink">{label}</span>

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={values[field]}
                  onChange={(event) => updateField(field, event.target.value)}
                  placeholder="Optional"
                  className={FIELD}
                />
              </label>
            ))}
          </div>

          <p className="flex items-start gap-2 text-xs leading-5 text-muted">
            <BrandIcon
              name="info"
              size={15}
              className="mt-0.5 shrink-0 text-brand-text"
            />
            Use the staff profile ID rather than the linked user ID.
          </p>
        </div>
      </details>

      <FormError message={error} />

      {/* Filter actions */}

      <div
        className="
          flex flex-col gap-3
          border-t border-line pt-5
          sm:flex-row sm:items-center
        "
      >
        <Button type="submit">
          <BrandIcon name="search" size={17} />
          Apply filters
        </Button>

        <Button variant="secondary" onClick={resetFilters}>
          Reset filters
        </Button>
      </div>
    </form>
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
        whitespace-nowrap rounded-full
        px-2.5 py-1 text-xs font-semibold
        ${styles[status] || "bg-secondary text-muted"}
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {labels[status] || "Unavailable"}
    </span>
  );
}

// ============================================================
// APPOINTMENT STATUS GROUP
// ============================================================

function StatusGroup({ appointment, now }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <AppointmentStatus status={appointment.status} />

      {isReadyToUpdate(appointment, now) && (
        <span
          className="
            inline-flex items-center gap-1.5
            whitespace-nowrap rounded-lg
            bg-warning-soft px-2.5 py-1.5
            text-[11px] font-semibold text-warning
          "
        >
          <BrandIcon name="clock" size={12} />
          Awaiting update
        </span>
      )}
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
// DESKTOP APPOINTMENTS TABLE
// ============================================================

function AppointmentsTable({ appointments, now }) {
  return (
    <div
      className="
        hidden min-w-0 overflow-hidden
        rounded-panel border border-line
        bg-surface shadow-card lg:block
      "
    >
      <div
        role="region"
        aria-label="Appointments table"
        tabIndex={0}
        className={`${FOCUS} overflow-x-auto`}
      >
        <table className="w-full min-w-[1080px] text-left text-sm">
          <thead className="border-b border-line bg-secondary">
            <tr>
              {[
                "Appointment",
                "Customer",
                "Professional",
                "Schedule",
                "Amount",
                "Status",
                "Actions",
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
              const detailsPath = getDetailsPath(appointment);

              const customerName = getCustomerName(appointment);

              const email = getCustomerEmail(appointment);

              return (
                <tr
                  key={appointment.id}
                  className="
                    transition-colors duration-150
                    hover:bg-secondary/60
                    motion-reduce:transition-none
                  "
                >
                  {/* Appointment */}

                  <td className="px-4 py-5 align-middle">
                    <div className="flex min-w-[135px] flex-col gap-1.5">
                      <Link
                        to={detailsPath}
                        className={`
                          ${FOCUS}
                          self-start rounded
                          text-xs font-bold
                          !text-brand-text hover:underline
                        `}
                      >
                        #{appointment.id}
                      </Link>

                      <span className="font-semibold leading-5 text-ink">
                        {getServiceName(appointment)}
                      </span>

                      <span className="text-xs text-muted">
                        {formatDuration(
                          parseInteger(appointment.durationMinutes),
                        )}
                      </span>
                    </div>
                  </td>

                  {/* Customer */}

                  <td className="px-4 py-5 align-middle">
                    <div className="flex min-w-[165px] items-start gap-3">
                      <CustomerAvatar name={customerName} />

                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="font-semibold text-ink">
                          {customerName}
                        </span>

                        {email && (
                          <span className="max-w-[180px] break-all text-xs text-muted">
                            {email}
                          </span>
                        )}

                        {appointment.customerId != null && (
                          <span className="text-[11px] text-muted">
                            User #{appointment.customerId}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Assigned professional */}

                  <td className="px-4 py-5 align-middle">
                    <div className="flex min-w-[110px] flex-col gap-1.5">
                      <span className="font-semibold text-ink">
                        {getStaffName(appointment)}
                      </span>

                      {appointment.staffId != null && (
                        <span className="text-xs text-muted">
                          Staff #{appointment.staffId}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Schedule */}

                  <td className="px-4 py-5 align-middle">
                    <div className="flex min-w-[140px] flex-col gap-2">
                      <div className="flex items-start gap-2">
                        <BrandIcon
                          name="calendar"
                          size={15}
                          className="mt-0.5 text-brand-text"
                        />

                        <span className="text-xs font-semibold leading-5 text-ink">
                          {formatBookingDate(appointment.startDateTime)}
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <BrandIcon
                          name="clock"
                          size={15}
                          className="mt-0.5 text-muted"
                        />

                        <span className="text-xs leading-5 text-muted">
                          {formatSlotRange(
                            appointment.startDateTime,
                            appointment.endDateTime,
                          )}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Amount and payment status */}

                  <td className="px-4 py-5 align-middle">
                    <div className="flex flex-col items-start gap-2">
                      <span className="whitespace-nowrap font-bold tabular-nums text-ink">
                        {formatAmount(appointment.price)}
                      </span>

                      <PaymentStatus
                        status={
                          appointment.payment?.status ||
                          appointment.paymentStatus
                        }
                      />
                    </div>
                  </td>

                  {/* Appointment status */}

                  <td className="px-4 py-5 align-middle">
                    <StatusGroup appointment={appointment} now={now} />
                  </td>

                  {/* Management link */}

                  <td className="px-4 py-5 align-middle">
                    <Link
                      to={detailsPath}
                      className={MANAGE_LINK}
                      aria-label={`Manage appointment ${appointment.id}`}
                    >
                      Manage
                      <BrandIcon name="arrow" size={15} />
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
// MOBILE APPOINTMENT CARD
// ============================================================

function AppointmentCard({ appointment, now }) {
  const customerName = getCustomerName(appointment);
  const email = getCustomerEmail(appointment);

  return (
    <article className={`${CARD} flex flex-col gap-5`}>
      {/* Appointment heading */}

      <div className="flex min-w-0 items-start gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="scissors" size={22} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Link
            to={getDetailsPath(appointment)}
            className={`
              ${FOCUS}
              self-start rounded
              text-xs font-bold !text-brand-text
              hover:underline
            `}
          >
            Appointment #{appointment.id}
          </Link>

          <h3
            className="
              break-words font-display
              !text-lg !font-extrabold !text-ink
            "
          >
            {getServiceName(appointment)}
          </h3>

          <p className="text-xs text-muted">
            {formatDuration(parseInteger(appointment.durationMinutes))}
          </p>
        </div>
      </div>

      <StatusGroup appointment={appointment} now={now} />

      {/* Schedule information */}

      <div
        className="
          flex min-w-0 flex-col gap-3
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex items-start gap-3">
          <BrandIcon
            name="calendar"
            size={18}
            className="mt-0.5 text-brand-text"
          />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted">Appointment date</span>

            <span className="text-sm font-semibold text-ink">
              {formatBookingDate(appointment.startDateTime)}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-3 border-t border-line pt-3">
          <BrandIcon
            name="clock"
            size={18}
            className="mt-0.5 text-brand-text"
          />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted">Scheduled time (IST)</span>

            <span className="text-sm font-semibold text-ink">
              {formatSlotRange(
                appointment.startDateTime,
                appointment.endDateTime,
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Customer and professional */}

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <CustomerAvatar name={customerName} />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted">Customer</span>

            <span className="break-words text-sm font-semibold text-ink">
              {customerName}
            </span>

            {email && (
              <span className="break-all text-xs text-muted">{email}</span>
            )}

            {appointment.customerId != null && (
              <span className="text-[11px] text-muted">
                User #{appointment.customerId}
              </span>
            )}
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-9 w-9 shrink-0 items-center
              justify-center rounded-xl
              bg-secondary text-muted
            "
          >
            <BrandIcon name="user" size={19} />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted">Assigned professional</span>

            <span className="break-words text-sm font-semibold text-ink">
              {getStaffName(appointment)}
            </span>

            {appointment.staffId != null && (
              <span className="text-[11px] text-muted">
                Staff #{appointment.staffId}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Payment information */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
          border-t border-line pt-4
        "
      >
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted">Appointment amount</span>

          <span className="text-xl font-extrabold tabular-nums text-ink">
            {formatAmount(appointment.price)}
          </span>
        </div>

        <PaymentStatus
          status={appointment.payment?.status || appointment.paymentStatus}
        />
      </div>

      {/* Management action */}

      <Link
        to={getDetailsPath(appointment)}
        className={`
          ${FOCUS}
          inline-flex min-h-[44px] w-full
          items-center justify-center gap-2
          rounded-xl bg-brand px-4 py-3
          text-sm font-semibold !text-brand-on
          transition-colors duration-200
          hover:bg-brand-hover
          motion-reduce:transition-none
        `}
      >
        Manage appointment
        <BrandIcon name="arrow" size={17} />
      </Link>
    </article>
  );
}

// ============================================================
// RESPONSIVE APPOINTMENT LIST
// ============================================================

function AppointmentResults({ appointments, now }) {
  return (
    <>
      <AppointmentsTable appointments={appointments} now={now} />

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:hidden">
        {appointments.map((appointment) => (
          <AppointmentCard
            key={appointment.id}
            appointment={appointment}
            now={now}
          />
        ))}
      </div>
    </>
  );
}

// ============================================================
// LOADING STATE
// ============================================================

function AppointmentsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading administrator appointments"
      className="
        min-w-0 animate-pulse
        motion-reduce:animate-none
      "
    >
      {/* Desktop skeleton */}

      <div
        className="
          hidden overflow-hidden rounded-panel
          border border-line bg-surface
          shadow-card lg:block
        "
      >
        <div className="grid grid-cols-7 gap-4 border-b border-line bg-secondary p-5">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="h-3 w-3/4 rounded bg-line-strong" />
          ))}
        </div>

        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="
              grid grid-cols-7 items-center
              gap-4 border-b border-line
              p-5 last:border-b-0
            "
          >
            {Array.from({ length: 7 }, (_, column) => (
              <div key={column} className="flex min-w-0 flex-col gap-2">
                <div className="h-4 w-4/5 rounded bg-line" />

                <div className="h-3 w-3/5 rounded bg-secondary" />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Mobile skeleton */}

      <div className="grid gap-4 sm:grid-cols-2 lg:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={`${CARD} flex flex-col gap-5`}>
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 shrink-0 rounded-xl bg-secondary" />

              <div className="flex flex-1 flex-col gap-3">
                <div className="h-4 w-2/3 rounded bg-line" />
                <div className="h-3 w-1/3 rounded bg-secondary" />
              </div>
            </div>

            <div className="h-24 rounded-xl bg-secondary" />

            <div className="h-4 w-3/4 rounded bg-line" />

            <div className="h-4 w-1/2 rounded bg-secondary" />

            <div className="h-11 rounded-xl bg-brand-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ filtered, onReset }) {
  return (
    <div
      className={`
        ${CARD}
        flex flex-col items-center
        gap-4 py-14 text-center
      `}
    >
      <span
        className="
          flex h-16 w-16 items-center
          justify-center rounded-2xl
          bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name="calendar" size={30} />
      </span>

      <h2
        className="
          font-display !text-xl
          !font-extrabold !text-ink
        "
      >
        No appointments found
      </h2>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {filtered
          ? "No appointments match your current filters. Try adjusting your selection."
          : "Salon appointments will appear here as customers make bookings."}
      </p>

      {filtered && (
        <Button variant="secondary" onClick={onReset}>
          View all appointments
          <BrandIcon name="arrow" size={16} />
        </Button>
      )}
    </div>
  );
}

// ============================================================
// RESULTS TOOLBAR
// ============================================================

function ResultsToolbar({ loading, error, total, count, filtered, onReset }) {
  return (
    <div
      className="
        flex flex-wrap items-center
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
              <strong className="font-bold text-ink">{total ?? count}</strong>{" "}
              appointments {total != null ? "found" : "loaded"}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {filtered && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            <BrandIcon name="close" size={14} />
            Clear filters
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
// PAGINATION
// ============================================================

function Pagination({ page, pagination, onChange }) {
  return (
    <nav
      aria-label="Appointment pagination"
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
// MANAGEMENT INFORMATION
// ============================================================

function ManagementNotice() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-3
        rounded-card border border-line
        bg-surface p-4 sm:p-5
      "
    >
      <span
        className="
          flex h-9 w-9 shrink-0 items-center
          justify-center rounded-xl
          bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name="info" size={19} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-sm font-bold text-ink">Appointment management</p>

        <p className="text-xs leading-6 text-muted">
          Open an appointment to manage its schedule or status. Completion and
          no-show updates are available only after the scheduled service end
          time.
        </p>

        <p className="text-xs font-semibold text-warning">
          Payment amounts represent Razorpay Test Mode transactions.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// MAIN ADMIN APPOINTMENTS PAGE
// ============================================================

export default function AdminAppointmentsPage() {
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

  const fromValue = searchParams.get("from") || "";
  const toValue = searchParams.get("to") || "";

  const from = validDate(fromValue) ? fromValue : "";
  const to = validDate(toValue) ? toValue : "";

  const customerValue = searchParams.get("customerId") || "";

  const staffValue = searchParams.get("staffId") || "";

  const serviceValue = searchParams.get("serviceId") || "";

  const customerId = validId(customerValue) ? customerValue : "";

  const staffId = validId(staffValue) ? staffValue : "";

  const serviceId = validId(serviceValue) ? serviceValue : "";

  const page = parseInteger(searchParams.get("page")) || 1;

  const filters = {
    status,
    from,
    to,
    customerId,
    staffId,
    serviceId,
  };

  const filterKey = JSON.stringify(filters);

  const requestKey = JSON.stringify([filterKey, page, attempt]);

  const current = result?.key === requestKey ? result : null;

  const loading = !current;
  const error = current?.error;
  const appointments = current?.appointments || [];
  const pagination = current?.pagination;

  const filtered = Object.values(filters).some(Boolean);

  // ==========================================================
  // LOAD APPOINTMENTS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      try {
        if (from && to && from > to) {
          throw new Error("The end date must be on or after the start date.");
        }

        const data = await getAdminAppointments(
          {
            ...(status && { status }),
            ...(from && { from }),
            ...(to && { to }),

            ...(customerId && {
              customerId: Number(customerId),
            }),

            ...(staffId && {
              staffId: Number(staffId),
            }),

            ...(serviceId && {
              serviceId: Number(serviceId),
            }),

            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.appointments;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected administrator appointments response.");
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
          error:
            (error?.response ? getErrorInfo(error).message : error?.message) ||
            "Unable to load salon appointments.",
        });
      }
    }

    void loadAppointments();

    return () => controller.abort();
  }, [status, from, to, customerId, staffId, serviceId, page, requestKey]);

  // ==========================================================
  // UPDATE APPOINTMENT STATUS ELIGIBILITY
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

  function updateFilters(nextFilters, nextPage = 1) {
    const params = new URLSearchParams();

    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value) {
        params.set(key, String(value));
      }
    });

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    setSearchParams(params);
  }

  function resetFilters() {
    updateFilters(EMPTY_FILTERS, 1);
  }

  function refresh() {
    setNow(Date.now());
    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="admin-appointments-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page heading */}

      <PageHeader loading={loading} onRefresh={refresh} />

      {/* Appointment filters */}

      <AppointmentFilters
        key={filterKey}
        filters={filters}
        onApply={updateFilters}
      />

      {/* Results toolbar */}

      <ResultsToolbar
        loading={loading}
        error={error}
        total={pagination?.total}
        count={appointments.length}
        filtered={filtered}
        onReset={resetFilters}
      />

      {/* Appointment results */}

      <div aria-busy={loading} className="min-w-0">
        {loading ? (
          <AppointmentsSkeleton />
        ) : error ? (
          <div className={`${CARD} flex flex-col gap-4`}>
            <FormError message={error} />

            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={refresh}>
                Try again
              </Button>

              <Button variant="ghost" onClick={resetFilters}>
                Reset filters
              </Button>
            </div>
          </div>
        ) : appointments.length ? (
          <AppointmentResults appointments={appointments} now={now} />
        ) : (
          <EmptyState filtered={filtered || page > 1} onReset={resetFilters} />
        )}
      </div>

      {/* Server-driven pagination */}

      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <Pagination
          page={page}
          pagination={pagination}
          onChange={(nextPage) => updateFilters(filters, nextPage)}
        />
      )}

      {/* Appointment management information */}

      <ManagementNotice />
    </section>
  );
}
