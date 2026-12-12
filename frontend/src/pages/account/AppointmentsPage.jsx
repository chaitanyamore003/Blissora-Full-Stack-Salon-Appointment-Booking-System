import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getAppointments } from "../../api/appointment.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

const PAGE_SIZE = 10;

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
  COMPLETED: "bg-brand-soft text-brand",
  PENDING_PAYMENT: "bg-warning-soft text-warning",
  CANCELLED: "bg-danger-soft text-danger",
  NO_SHOW: "bg-canvas text-muted",
  EXPIRED: "bg-canvas text-muted",
};

const PAYMENT_LABELS = {
  PAID: "Paid",
  PENDING: "Payment pending",
  EXPIRED: "Payment expired",
};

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
  motion-reduce:transition-none
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft hover:!text-brand
  disabled:cursor-not-allowed disabled:opacity-40
  motion-reduce:transition-none
`;

function parseInteger(value) {
  if (value == null || String(value).trim() === "") return null;

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

export function AppointmentStatus({ status }) {
  const label =
    STATUS_OPTIONS.find((option) => option.value === status)?.label ||
    "Unknown status";

  return (
    <span
      className={[
        "inline-flex w-fit items-center gap-1.5",
        "rounded-full px-3 py-1.5 text-xs font-semibold",
        STATUS_STYLES[status] || "bg-canvas text-muted",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {label}
    </span>
  );
}

function AppointmentCard({ appointment }) {
  const staffName =
    appointment.staff?.user?.name || appointment.staffName || "Not specified";

  const paymentStatus = appointment.payment?.status;

  return (
    <article
      className="
        overflow-hidden rounded-[18px] border border-line
        bg-surface shadow-soft transition-colors
        hover:border-brand-accent
      "
    >
      {/* Appointment identity */}
      <header
        className="
          flex flex-wrap items-center justify-between gap-3
          border-b border-line bg-canvas px-5 py-3.5
        "
      >
        <span className="text-xs font-medium text-muted">
          Appointment #{appointment.id}
        </span>

        <AppointmentStatus status={appointment.status} />
      </header>

      <div className="flex flex-col gap-5 p-5">
        {/* Treatment information */}
        <div className="flex min-w-0 items-start gap-4">
          <div
            className="
              flex h-12 w-12 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft text-brand
            "
          >
            <BrandIcon name="scissors" size={23} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2
              className="
              break-words font-display !text-lg
              !font-extrabold !tracking-tight text-ink
            "
            >
              {appointment.serviceName || "Salon appointment"}
            </h2>

            <p className="text-sm text-muted">With {staffName}</p>
          </div>

          <span
            className="
            shrink-0 font-display text-lg
            font-extrabold tracking-tight text-brand
          "
          >
            {formatPrice(appointment.price)}
          </span>
        </div>

        {/* Appointment schedule */}
        <dl
          className="
            grid grid-cols-2 gap-4 rounded-xl
            border border-line bg-canvas p-4
            sm:grid-cols-3
          "
        >
          <div className="flex flex-col gap-1.5">
            <dt className="text-xs text-muted">Date</dt>

            <dd className="text-sm font-semibold text-ink">
              {formatBookingDate(appointment.startDateTime)}
            </dd>
          </div>

          <div className="flex flex-col gap-1.5">
            <dt className="text-xs text-muted">Time (IST)</dt>

            <dd className="text-sm font-semibold text-ink">
              {formatSlotRange(
                appointment.startDateTime,
                appointment.endDateTime,
              )}
            </dd>
          </div>

          <div className="flex flex-col gap-1.5">
            <dt className="text-xs text-muted">Duration</dt>

            <dd className="text-sm font-semibold text-ink">
              {formatDuration(appointment.durationMinutes)}
            </dd>
          </div>
        </dl>

        {/* Payment information and actions */}
        <footer
          className="
          flex flex-wrap items-center justify-between
          gap-4 border-t border-line pt-4
        "
        >
          <div className="flex flex-col gap-1">
            <span
              className={[
                "text-xs font-semibold",
                paymentStatus === "PAID"
                  ? "text-success"
                  : paymentStatus === "PENDING"
                    ? "text-warning"
                    : "text-muted",
              ].join(" ")}
            >
              {PAYMENT_LABELS[paymentStatus] || "Payment status unavailable"}
            </span>

            <span className="text-xs text-muted">Razorpay Test Mode</span>
          </div>

          <Link
            to={`/account/appointments/${encodeURIComponent(appointment.id)}`}
            aria-label={`View appointment ${appointment.id} details`}
            className={SECONDARY}
          >
            View details
            <BrandIcon name="arrow" size={17} />
          </Link>
        </footer>
      </div>
    </article>
  );
}

function AppointmentsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading appointments"
      className="flex flex-col gap-4"
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="
            animate-pulse overflow-hidden rounded-[18px]
            border border-line bg-surface
            motion-reduce:animate-none
          "
        >
          <div className="flex justify-between border-b border-line bg-canvas p-4">
            <div className="h-4 w-28 rounded bg-line" />
            <div className="h-6 w-24 rounded-full bg-brand-soft" />
          </div>

          <div className="space-y-5 p-5">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-brand-soft" />

              <div className="flex flex-1 flex-col gap-3">
                <div className="h-5 w-2/3 rounded bg-line" />
                <div className="h-3 w-1/2 rounded bg-brand-soft" />
              </div>
            </div>

            <div className="h-20 rounded-xl bg-brand-soft" />

            <div className="flex justify-end border-t border-line pt-4">
              <div className="h-11 w-32 rounded-xl bg-brand-soft" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AppointmentState({ error, filtered, onRetry, onClear }) {
  return (
    <div
      role={error ? "alert" : undefined}
      className="
        flex flex-col items-center gap-5 rounded-[18px]
        border border-line bg-surface p-8
        text-center shadow-soft sm:p-12
      "
    >
      <span
        className="
        flex h-16 w-16 items-center justify-center
        rounded-2xl bg-brand-soft text-brand
      "
      >
        <BrandIcon name={error ? "info" : "grid"} size={28} />
      </span>

      <div className="flex flex-col gap-2">
        <h2 className="font-display !text-xl !font-extrabold text-ink">
          {error
            ? "Unable to load appointments"
            : filtered
              ? "No matching appointments"
              : "No appointments yet"}
        </h2>

        <p className="max-w-sm text-sm leading-6 text-muted">
          {error ||
            (filtered
              ? "Try selecting a different appointment status."
              : "Your booked appointments will appear here. Explore our treatments to schedule your first visit.")}
        </p>
      </div>

      {error ? (
        <button type="button" onClick={onRetry} className={PRIMARY}>
          Try again
        </button>
      ) : filtered ? (
        <button type="button" onClick={onClear} className={SECONDARY}>
          View all appointments
        </button>
      ) : (
        <Link to="/services" className={PRIMARY}>
          Explore treatments
          <BrandIcon name="arrow" size={17} />
        </Link>
      )}
    </div>
  );
}

export default function AppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const requestedStatus = searchParams.get("status") || "";

  const status = STATUS_OPTIONS.some(
    (option) => option.value === requestedStatus,
  )
    ? requestedStatus
    : "";

  const page = parseInteger(searchParams.get("page")) || 1;

  const requestKey = JSON.stringify([status, page, loadAttempt]);

  const current = result?.key === requestKey ? result : null;

  const loading = !current;
  const error = current?.error;
  const appointments = current?.appointments || [];
  const pagination = current?.pagination;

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
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data)
          ? data
          : (data?.appointments ?? data?.records);

        if (!Array.isArray(records)) {
          console.error("Unexpected appointment response:", data);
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
      } catch (err) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error:
            (err?.response ? getErrorInfo(err).message : err?.message) ||
            "Unable to retrieve your appointments.",
        });
      }
    }

    void loadAppointments();

    return () => controller.abort();
  }, [status, page, requestKey]);

  function updateFilters(nextStatus, nextPage = 1) {
    const params = new URLSearchParams();

    if (nextStatus) params.set("status", nextStatus);

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    setSearchParams(params);
  }

  function retry() {
    setLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <section
      aria-labelledby="appointments-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Page heading */}
      <header
        className="
        flex flex-col gap-4
        sm:flex-row sm:items-start sm:justify-between
      "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <h1
            id="appointments-title"
            className="
              font-display !text-3xl !font-extrabold
              !tracking-headline text-ink
            "
          >
            My appointments
          </h1>

          <p className="max-w-xl text-sm leading-6 text-muted">
            View your bookings, check appointment status and manage your salon
            visits.
          </p>
        </div>

        <Link to="/booking" className={`${PRIMARY} shrink-0`}>
          Book appointment
          <BrandIcon name="arrow" size={17} />
        </Link>
      </header>

      {/* Status filters */}
      <div
        className="
        flex flex-col gap-4 rounded-[18px]
        border border-line bg-surface p-4 shadow-soft
      "
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Appointment status</h2>

          <button
            type="button"
            onClick={retry}
            disabled={loading}
            className={`
              ${FOCUS}
              rounded-lg px-3 py-2 text-xs font-semibold
              text-brand hover:bg-brand-soft
              disabled:opacity-50
            `}
          >
            Refresh
          </button>
        </div>

        <div
          role="group"
          aria-label="Filter appointments by status"
          className="flex flex-wrap gap-2"
        >
          {STATUS_OPTIONS.map((option) => {
            const active = status === option.value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => updateFilters(option.value)}
                className={[
                  FOCUS,
                  "min-h-[40px] rounded-full border px-4 py-2",
                  "text-xs font-semibold transition-colors",
                  active
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-surface text-muted hover:border-brand-accent hover:bg-brand-soft hover:text-brand",
                ].join(" ")}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results summary */}
      <p role="status" aria-live="polite" className="text-sm text-muted">
        {loading
          ? "Loading your appointments…"
          : error
            ? "Appointments are currently unavailable."
            : pagination.total !== null
              ? `${pagination.total} ${
                  pagination.total === 1 ? "appointment" : "appointments"
                } found`
              : `${appointments.length} appointments on this page`}
      </p>

      {/* Appointment results */}
      <div aria-busy={loading}>
        {loading ? (
          <AppointmentsSkeleton />
        ) : error || appointments.length === 0 ? (
          <AppointmentState
            error={error}
            filtered={Boolean(status) || page > 1}
            onRetry={retry}
            onClear={() => updateFilters("")}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {appointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))}
          </div>
        )}
      </div>

      {/* Server-driven pagination */}
      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <nav
          aria-label="Appointment pagination"
          className="
              flex flex-wrap items-center justify-between
              gap-3 rounded-xl border border-line
              bg-surface p-4
            "
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => updateFilters(status, page - 1)}
            className={SECONDARY}
          >
            <span className="rotate-180">
              <BrandIcon name="arrow" size={16} />
            </span>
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
            onClick={() => updateFilters(status, page + 1)}
            className={SECONDARY}
          >
            Next
            <BrandIcon name="arrow" size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}
