import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getStaffAppointments } from "../../api/staffWorkspace.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import { AppointmentStatus } from "../account/AppointmentsPage";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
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

const CARD = `
  rounded-card border border-line
  bg-surface p-5 shadow-soft
`;

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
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

function AppointmentCard({ appointment, now }) {
  const endTime = Date.parse(appointment.endDateTime);

  const readyToUpdate =
    appointment.status === "CONFIRMED" &&
    Number.isFinite(endTime) &&
    endTime <= now;

  const customerName = getCustomerName(appointment);

  return (
    <article
      className="
        overflow-hidden rounded-card border border-line
        bg-surface shadow-soft transition-colors
        hover:border-brand-accent
      "
    >
      {/* Appointment header */}
      <header
        className="
          flex flex-wrap items-center justify-between gap-3
          border-b border-line bg-canvas px-5 py-3
        "
      >
        <span className="text-xs font-medium text-muted">
          Appointment #{appointment.id}
        </span>

        <AppointmentStatus status={appointment.status} />
      </header>

      <div className="flex flex-col gap-5 p-5">
        {/* Treatment and customer */}
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="
              flex h-12 w-12 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft text-brand
            "
          >
            <BrandIcon name="scissors" size={23} />
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2
              className="
                break-words font-display !text-lg
                !font-extrabold !tracking-tight text-ink
              "
            >
              {appointment.serviceName || "Salon appointment"}
            </h2>

            <p className="flex items-center gap-2 text-sm text-muted">
              <BrandIcon name="user" size={16} />
              {customerName}
            </p>
          </div>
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

        {/* Status update eligibility */}
        {readyToUpdate && (
          <div
            className="
              flex items-start gap-3 rounded-xl
              bg-warning-soft p-3 text-warning
            "
          >
            <span className="mt-0.5 shrink-0">
              <BrandIcon name="info" size={18} />
            </span>

            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold">Awaiting status update</p>

              <p className="text-xs leading-5">
                The scheduled service time has ended. Mark this appointment
                completed or no-show from its details page.
              </p>
            </div>
          </div>
        )}

        {/* Appointment actions */}
        <footer
          className="
            flex flex-wrap items-center justify-between
            gap-3 border-t border-line pt-4
          "
        >
          <span className="text-xs text-muted">Assigned appointment</span>

          <Link
            to={`/staff/appointments/${encodeURIComponent(appointment.id)}`}
            className={
              readyToUpdate
                ? `
                  ${FOCUS}
                  inline-flex min-h-[44px] items-center
                  justify-center gap-2 rounded-xl bg-brand
                  px-4 py-2.5 text-sm font-semibold
                  !text-white hover:bg-brand-hover
                `
                : SECONDARY
            }
          >
            {readyToUpdate ? "Update status" : "View details"}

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
      aria-label="Loading assigned appointments"
      className="flex flex-col gap-4"
    >
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className={`
            ${CARD}
            flex animate-pulse flex-col gap-5
            motion-reduce:animate-none
          `}
        >
          <div className="flex justify-between gap-3">
            <div className="h-4 w-28 rounded bg-line" />
            <div className="h-6 w-24 rounded-full bg-brand-soft" />
          </div>

          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-brand-soft" />

            <div className="flex flex-1 flex-col gap-3">
              <div className="h-5 w-2/3 rounded bg-line" />
              <div className="h-3 w-1/2 rounded bg-brand-soft" />
            </div>
          </div>

          <div className="h-20 rounded-xl bg-brand-soft" />
          <div className="ml-auto h-11 w-32 rounded-xl bg-line" />
        </div>
      ))}
    </div>
  );
}

function AppointmentState({ error, filtered, onRetry, onClear }) {
  return (
    <div
      role={error ? "alert" : undefined}
      className={`
        ${CARD}
        flex flex-col items-center gap-4
        py-10 text-center
      `}
    >
      <span
        className="
          flex h-14 w-14 items-center justify-center
          rounded-2xl bg-brand-soft text-brand
        "
      >
        <BrandIcon name={error ? "info" : "grid"} size={26} />
      </span>

      <h2 className="font-display !text-xl !font-extrabold text-ink">
        {error
          ? "Unable to load appointments"
          : filtered
            ? "No matching appointments"
            : "No assigned appointments"}
      </h2>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {error ||
          (filtered
            ? "Try selecting another appointment status."
            : "Your assigned salon appointments will appear here.")}
      </p>

      {error ? (
        <button type="button" onClick={onRetry} className={SECONDARY}>
          Try again
        </button>
      ) : filtered ? (
        <button type="button" onClick={onClear} className={SECONDARY}>
          View all appointments
        </button>
      ) : (
        <Link to="/staff/dashboard" className={SECONDARY}>
          Back to dashboard
        </Link>
      )}
    </div>
  );
}

export default function StaffAppointmentsPage() {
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

  const page = parseInteger(searchParams.get("page")) || 1;

  const requestKey = JSON.stringify([status, page, attempt]);

  const current = result?.key === requestKey ? result : null;

  const loading = !current;
  const error = current?.error;
  const appointments = current?.appointments || [];
  const pagination = current?.pagination;

  // Load appointments assigned to the authenticated staff member.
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
          error:
            (error?.response ? getErrorInfo(error).message : error?.message) ||
            "Unable to load your assigned appointments.",
        });
      }
    }

    void loadAppointments();

    return () => controller.abort();
  }, [status, page, requestKey]);

  // Refresh time-based status eligibility every 30 seconds.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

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

  function refresh() {
    setNow(Date.now());
    setAttempt((previous) => previous + 1);
  }

  return (
    <section
      aria-labelledby="staff-appointments-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Page heading */}
      <header
        className="
          flex flex-col gap-4 sm:flex-row
          sm:items-start sm:justify-between
        "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <h1
            id="staff-appointments-title"
            className="
              font-display !text-3xl !font-extrabold
              !tracking-headline text-ink
            "
          >
            My appointments
          </h1>

          <p className="max-w-xl text-sm leading-6 text-muted">
            View your assigned bookings and manage appointment statuses after
            each salon visit.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refresh}
          className={`${SECONDARY} shrink-0 self-start`}
        >
          Refresh
        </button>
      </header>

      {/* Appointment filters */}
      <section className={`${CARD} flex flex-col gap-4`}>
        <h2 className="text-sm font-semibold text-ink">Filter by status</h2>

        <div
          role="group"
          aria-label="Appointment status filters"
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
                  "motion-reduce:transition-none",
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
      </section>

      {/* Results summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {loading
            ? "Loading appointments…"
            : error
              ? "Appointments unavailable"
              : pagination?.total != null
                ? `${pagination.total} ${
                    pagination.total === 1 ? "appointment" : "appointments"
                  } found`
                : `${appointments.length} appointments loaded`}
        </p>

        <span className="text-xs font-medium text-muted">All times in IST</span>
      </div>

      {/* Appointment results */}
      <div aria-busy={loading}>
        {loading ? (
          <AppointmentsSkeleton />
        ) : error || appointments.length === 0 ? (
          <AppointmentState
            error={error}
            filtered={Boolean(status) || page > 1}
            onRetry={refresh}
            onClear={() => updateFilters("")}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {appointments.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                now={now}
              />
            ))}
          </div>
        )}
      </div>

      {/* Server-driven pagination */}
      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <nav
          aria-label="Staff appointment pagination"
          className={`
              ${CARD}
              flex flex-wrap items-center
              justify-between gap-3
            `}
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
