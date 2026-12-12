import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getAdminAppointments } from "../../api/admin.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

const PAGE_SIZE = 10;

const CARD = `
  min-w-0 rounded-card border border-line
  bg-surface p-5 shadow-soft
`;

const FIELD = `
  min-h-[44px] w-full rounded-xl border border-line
  bg-surface px-3 py-2.5 text-sm text-ink
  outline-none transition-colors
  focus:border-brand focus:ring-2 focus:ring-brand-accent/30
`;

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const PRIMARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl bg-brand px-4 py-2.5
  text-sm font-semibold !text-white
  transition-colors hover:bg-brand-hover
  disabled:opacity-50
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:cursor-not-allowed
  disabled:opacity-50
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

function formatAmount(value) {
  if (value == null || String(value).trim() === "") {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? formatPrice(amount) : "—";
}

// ============================================================
// APPOINTMENT FILTERS
// ============================================================

function AppointmentFilters({ filters, onApply }) {
  const [values, setValues] = useState(filters);
  const [error, setError] = useState("");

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
      <header className="flex flex-col gap-1">
        <h2 className="!text-sm !font-bold text-ink">Filter appointments</h2>

        <p className="text-xs leading-5 text-muted">
          Find appointments by status, schedule, customer, professional or
          treatment.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Appointment status
          </span>

          <select
            value={values.status}
            onChange={(event) => updateField("status", event.target.value)}
            className={FIELD}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-semibold text-ink">From date</span>

          <input
            type="date"
            value={values.from}
            max={values.to || undefined}
            onChange={(event) => updateField("from", event.target.value)}
            className={FIELD}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-semibold text-ink">To date</span>

          <input
            type="date"
            value={values.to}
            min={values.from || undefined}
            onChange={(event) => updateField("to", event.target.value)}
            className={FIELD}
          />
        </label>
      </div>

      {/* Optional identifier filters */}
      <details className="rounded-xl border border-line bg-canvas p-4">
        <summary className="cursor-pointer text-sm font-semibold text-ink">
          Advanced filters
        </summary>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["customerId", "Customer ID"],
            ["staffId", "Staff profile ID"],
            ["serviceId", "Service ID"],
          ].map(([field, label]) => (
            <label key={field} className="flex flex-col gap-2">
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

        <p className="mt-3 text-xs leading-5 text-muted">
          Use the staff profile ID rather than the linked user ID.
        </p>
      </details>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className={PRIMARY}>
          <BrandIcon name="search" size={17} />
          Apply filters
        </button>

        <button type="button" onClick={resetFilters} className={SECONDARY}>
          Reset filters
        </button>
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
    EXPIRED: "bg-canvas text-muted",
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
        inline-flex whitespace-nowrap rounded-full
        px-2.5 py-1 text-xs font-semibold
        ${styles[status] || "bg-canvas text-muted"}
      `}
    >
      {labels[status] || "Unavailable"}
    </span>
  );
}

// ============================================================
// APPOINTMENT TABLE
// ============================================================

function AppointmentsTable({ appointments, now }) {
  return (
    <div
      className="
        overflow-hidden rounded-card border border-line
        bg-surface shadow-soft
      "
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="border-b border-line bg-canvas">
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
                  className="px-4 py-4 text-xs font-semibold text-muted"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {appointments.map((appointment) => {
              const endTime = Date.parse(appointment.endDateTime);

              const readyToUpdate =
                appointment.status === "CONFIRMED" &&
                Number.isFinite(endTime) &&
                endTime <= now;

              const detailsPath = `/admin/appointments/${encodeURIComponent(
                appointment.id,
              )}`;

              return (
                <tr
                  key={appointment.id}
                  className="transition-colors hover:bg-brand-soft/30"
                >
                  {/* Appointment reference and treatment */}
                  <td className="px-4 py-4">
                    <div className="flex min-w-[130px] flex-col gap-1.5">
                      <Link
                        to={detailsPath}
                        className="font-semibold !text-brand hover:underline"
                      >
                        #{appointment.id}
                      </Link>

                      <span className="font-medium text-ink">
                        {appointment.serviceName || "Salon appointment"}
                      </span>

                      <span className="text-xs text-muted">
                        {formatDuration(
                          parseInteger(appointment.durationMinutes),
                        )}
                      </span>
                    </div>
                  </td>

                  {/* Customer */}
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium text-ink">
                        {getCustomerName(appointment)}
                      </span>

                      {appointment.customer?.email && (
                        <span className="break-all text-xs text-muted">
                          {appointment.customer.email}
                        </span>
                      )}

                      {appointment.customerId != null && (
                        <span className="text-[11px] text-muted">
                          User #{appointment.customerId}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Assigned professional */}
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium text-ink">
                        {getStaffName(appointment)}
                      </span>

                      {appointment.staffId != null && (
                        <span className="text-xs text-muted">
                          Staff #{appointment.staffId}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Appointment date and time */}
                  <td className="px-4 py-4">
                    <div className="flex min-w-[135px] flex-col gap-1">
                      <span className="text-xs font-semibold text-ink">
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

                  {/* Stored appointment price and payment */}
                  <td className="px-4 py-4">
                    <div className="flex flex-col items-start gap-2">
                      <span className="whitespace-nowrap font-bold text-ink">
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
                  <td className="px-4 py-4">
                    <div className="flex flex-col items-start gap-2">
                      <AppointmentStatus status={appointment.status} />

                      {readyToUpdate && (
                        <span
                          className="
                          rounded-lg bg-warning-soft
                          px-2 py-1 text-[11px]
                          font-medium text-warning
                        "
                        >
                          Awaiting update
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Management actions */}
                  <td className="px-4 py-4">
                    <Link
                      to={detailsPath}
                      className={`
                        ${FOCUS}
                        inline-flex items-center gap-2
                        whitespace-nowrap rounded-lg border
                        border-line px-3 py-2.5 text-xs
                        font-semibold !text-brand
                        hover:bg-brand-soft
                      `}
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
// LOADING AND EMPTY STATES
// ============================================================

function AppointmentsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading administrator appointments"
      className={`${CARD} animate-pulse motion-reduce:animate-none`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="
            flex items-center gap-4 border-b
            border-line py-5 last:border-b-0
          "
        >
          <div className="h-11 w-11 shrink-0 rounded-xl bg-brand-soft" />

          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/3 rounded bg-line" />
            <div className="h-3 w-1/2 rounded bg-brand-soft" />
          </div>

          <div className="h-7 w-24 rounded-full bg-brand-soft" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ filtered, onReset }) {
  return (
    <div
      className={`
        ${CARD}
        flex flex-col items-center gap-4
        py-12 text-center
      `}
    >
      <span
        className="
        flex h-14 w-14 items-center justify-center
        rounded-2xl bg-brand-soft text-brand
      "
      >
        <BrandIcon name="grid" size={26} />
      </span>

      <h2 className="font-display !text-xl !font-extrabold text-ink">
        No appointments found
      </h2>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {filtered
          ? "No appointments match your current filters. Try adjusting your selection."
          : "Salon appointments will appear here as customers make bookings."}
      </p>

      {filtered && (
        <button type="button" onClick={onReset} className={SECONDARY}>
          View all appointments
        </button>
      )}
    </div>
  );
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function AdminAppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);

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

  // Load appointments using documented admin filters.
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

  // Keep appointment status eligibility updated.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  function updateFilters(nextFilters, nextPage = 1) {
    const params = new URLSearchParams();

    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value) params.set(key, String(value));
    });

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    setSearchParams(params);
  }

  function refresh() {
    setNow(Date.now());
    setAttempt((previous) => previous + 1);
  }

  return (
    <section className="flex min-w-0 flex-col gap-6">
      {/* Page heading */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1
            className="
            font-display !text-3xl !font-extrabold
            !tracking-headline text-ink
          "
          >
            Appointment management
          </h1>

          <p className="max-w-xl text-sm leading-6 text-muted">
            Monitor salon bookings, customer visits, appointment schedules and
            service outcomes.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refresh}
          className={SECONDARY}
        >
          Refresh appointments
        </button>
      </header>

      {/* Appointment filters */}
      <AppointmentFilters
        key={filterKey}
        filters={filters}
        onApply={updateFilters}
      />

      {/* Results summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {loading
            ? "Loading appointments..."
            : error
              ? "Appointments unavailable"
              : pagination?.total != null
                ? `${pagination.total} appointments found`
                : `${appointments.length} appointments loaded`}
        </p>

        <span className="text-xs font-medium text-muted">
          All appointment times in IST
        </span>
      </div>

      {/* Appointment results */}
      <div aria-busy={loading}>
        {loading ? (
          <AppointmentsSkeleton />
        ) : error ? (
          <div className={`${CARD} flex flex-col gap-4`}>
            <p
              role="alert"
              className="rounded-xl bg-danger-soft p-4 text-sm text-danger"
            >
              {error}
            </p>

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={refresh} className={SECONDARY}>
                Try again
              </button>

              <button
                type="button"
                onClick={() => updateFilters(EMPTY_FILTERS)}
                className={SECONDARY}
              >
                Reset filters
              </button>
            </div>
          </div>
        ) : appointments.length ? (
          <AppointmentsTable appointments={appointments} now={now} />
        ) : (
          <EmptyState
            filtered={filtered || page > 1}
            onReset={() => updateFilters(EMPTY_FILTERS)}
          />
        )}
      </div>

      {/* Server-driven pagination */}
      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <nav
          aria-label="Appointment pagination"
          className={`
              ${CARD}
              flex flex-wrap items-center
              justify-between gap-3
            `}
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => updateFilters(filters, page - 1)}
            className={SECONDARY}
          >
            Previous
          </button>

          <span className="text-sm font-medium text-muted">
            Page {pagination.page}
            {pagination.totalPages !== null &&
              ` of ${Math.max(1, pagination.totalPages)}`}
          </span>

          <button
            type="button"
            disabled={
              pagination.totalPages === null || page >= pagination.totalPages
            }
            onClick={() => updateFilters(filters, page + 1)}
            className={SECONDARY}
          >
            Next
            <BrandIcon name="arrow" size={16} />
          </button>
        </nav>
      )}

      {/* Management and payment information */}
      <div
        className="
        flex items-start gap-3 rounded-xl
        border border-brand-accent/30 bg-brand-soft p-4
      "
      >
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={19} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-brand">
            Appointment management
          </p>

          <p className="text-xs leading-5 text-muted">
            Open an appointment to manage its schedule or status. Completion and
            no-show updates are available only after the scheduled service end
            time. Payment amounts represent Razorpay Test Mode transactions.
          </p>
        </div>
      </div>
    </section>
  );
}
