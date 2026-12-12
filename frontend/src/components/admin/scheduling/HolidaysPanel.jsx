import { useEffect, useRef, useState } from "react";

import {
  getAdminHolidays,
  createAdminHoliday,
  updateAdminHoliday,
  deleteAdminHoliday,
} from "../../../api/scheduling.api";

import { getErrorInfo } from "../../../api/client.api";
import { useToast } from "../../../context/ToastContext";

import BrandIcon from "../../brand/BrandIcon";
import Button from "../../shared/Button";
import FormError from "../../auth/FormError";

import { formatBookingDate, getSalonDate } from "../../../utils/booking";

const PAGE_SIZE = 10;

const CARD = `
  flex min-w-0 flex-col gap-6
  rounded-panel border border-line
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
  disabled:cursor-not-allowed
  disabled:opacity-50
  motion-reduce:transition-none
`;

// ============================================================
// HELPERS
// ============================================================

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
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

// ============================================================
// INFORMATION NOTICE
// ============================================================

function InformationNotice({ title, children }) {
  return (
    <div
      className="
        flex items-start gap-3
        rounded-xl border border-brand/10
        bg-brand-soft p-4
      "
    >
      <BrandIcon
        name="info"
        size={19}
        className="mt-0.5 shrink-0 text-brand-text"
      />

      <div className="flex min-w-0 flex-col gap-1">
        {title && <p className="text-xs font-bold text-brand-text">{title}</p>}

        <p className="text-xs leading-5 text-muted">{children}</p>
      </div>
    </div>
  );
}

// ============================================================
// CREATE / EDIT HOLIDAY
// ============================================================

function HolidayForm({ holiday, busy, error, onSave, onCancel }) {
  const editing = Boolean(holiday);

  const [date, setDate] = useState(holiday?.date || getSalonDate());

  const [reason, setReason] = useState(holiday?.reason || "");

  const [validationError, setValidationError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    if (!validDate(date)) {
      setValidationError("Select a valid holiday date.");
      return;
    }

    if (reason.trim().length > 255) {
      setValidationError("The reason cannot exceed 255 characters.");

      return;
    }

    setValidationError("");

    void onSave({
      date,
      reason: reason.trim() || null,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="
        flex min-w-0 flex-col gap-5
        rounded-card border border-line-strong
        bg-canvas p-5 sm:p-6
      "
    >
      {/* Form heading */}

      <header className="flex items-start gap-4">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="calendar" size={22} />
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <h3
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            {editing ? "Edit salon holiday" : "Add salon holiday"}
          </h3>

          <p className="text-sm leading-6 text-muted">
            Configure a date on which the salon will be closed.
          </p>
        </div>
      </header>

      {/* Form fields */}

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            Holiday date
            <span className="ml-1 text-brand-text">*</span>
          </span>

          <input
            type="date"
            required
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setValidationError("");
            }}
            className={FIELD}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-2">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">
              Closure reason
            </span>

            <span className="text-xs text-muted">Optional</span>
          </span>

          <textarea
            rows={3}
            maxLength={255}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setValidationError("");
            }}
            placeholder="Public holiday, festival or salon maintenance..."
            className={`${FIELD} resize-y leading-6`}
          />

          <span className="self-end text-xs tabular-nums text-muted">
            {reason.length} / 255
          </span>
        </label>
      </fieldset>

      <FormError message={validationError || error} />

      <InformationNotice title="Appointment availability">
        New bookings will be unavailable on this date. Review existing
        appointments separately before changing salon closures.
      </InformationNotice>

      {/* Form actions */}

      <div
        className="
          flex flex-col gap-3
          border-t border-line pt-5
          sm:flex-row
        "
      >
        <Button type="submit" loading={busy} disabled={busy}>
          {!busy && <BrandIcon name="check" size={17} />}

          {busy
            ? "Saving holiday..."
            : editing
              ? "Save changes"
              : "Add holiday"}
        </Button>

        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

// ============================================================
// DELETE CONFIRMATION
// ============================================================

function DeleteConfirmation({ holiday, busy, error, onConfirm, onCancel }) {
  return (
    <section
      className="
        flex min-w-0 flex-col gap-5
        rounded-card border border-danger/20
        bg-danger-soft p-5
      "
    >
      <div className="flex items-start gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-surface text-danger
          "
        >
          <BrandIcon name="info" size={22} />
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <h3
            className="
              font-display !text-lg
              !font-extrabold !text-danger
            "
          >
            Remove salon holiday?
          </h3>

          <p className="text-sm leading-6 text-ink">
            Remove the configured salon closure for{" "}
            <strong>{formatBookingDate(holiday.date)}</strong>?
          </p>

          <p className="text-xs leading-5 text-muted">
            Booking availability will again depend on regular operating hours,
            staff schedules and existing appointments.
          </p>
        </div>
      </div>

      <FormError message={error} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="danger"
          loading={busy}
          disabled={busy}
          onClick={onConfirm}
          className="!border-danger"
        >
          {busy ? "Removing..." : "Confirm removal"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Keep holiday
        </Button>
      </div>
    </section>
  );
}

// ============================================================
// HOLIDAY CARD
// ============================================================

function HolidayCard({ holiday, disabled, onEdit, onDelete }) {
  const today = getSalonDate();

  const upcoming = holiday.date >= today;

  const status =
    holiday.date === today ? "Today" : upcoming ? "Upcoming" : "Past";

  const month = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${holiday.date}T00:00:00Z`));

  return (
    <article
      className="
        flex min-w-0 flex-col gap-5
        rounded-card border border-line
        bg-canvas p-4
        transition-colors duration-200
        hover:border-line-strong
        motion-reduce:transition-none
      "
    >
      {/* Holiday details */}

      <div className="flex items-start gap-4">
        {/* Calendar date */}

        <div
          aria-hidden="true"
          className="
            flex h-[68px] w-[58px] shrink-0
            flex-col items-center justify-center
            overflow-hidden rounded-xl
            border border-line bg-surface
          "
        >
          <span
            className="
              w-full bg-brand py-1
              text-center text-[10px]
              font-bold uppercase tracking-wider
              text-brand-on
            "
          >
            {month}
          </span>

          <span
            className="
              flex flex-1 items-center
              font-display text-2xl
              font-extrabold tracking-tight text-ink
            "
          >
            {holiday.date.slice(8, 10)}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h3
            className="
              font-display !text-base
              !font-bold !text-ink
            "
          >
            {formatBookingDate(holiday.date)}
          </h3>

          <p
            className="
              whitespace-pre-line break-words
              text-sm leading-6 text-muted
            "
          >
            {holiday.reason || "Salon holiday"}
          </p>

          {/* Holiday status */}

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="
                inline-flex items-center gap-1.5
                rounded-full bg-danger-soft
                px-2.5 py-1
                text-[11px] font-semibold text-danger
              "
            >
              <BrandIcon name="lock" size={12} />
              Salon closed
            </span>

            <span
              className={`
                rounded-full px-2.5 py-1
                text-[11px] font-semibold
                ${
                  upcoming
                    ? "bg-brand-soft text-brand-text"
                    : "bg-secondary text-muted"
                }
              `}
            >
              {status}
            </span>
          </div>
        </div>
      </div>

      {/* Management actions */}

      <div
        className="
          mt-auto flex flex-wrap gap-2
          border-t border-line pt-4
        "
      >
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => onEdit(holiday)}
        >
          Edit holiday
        </Button>

        <Button
          variant="danger"
          size="sm"
          disabled={disabled}
          onClick={() => onDelete(holiday)}
        >
          Remove
        </Button>
      </div>
    </article>
  );
}

// ============================================================
// LOADING STATE
// ============================================================

function HolidaySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading salon holidays"
      className="
        grid animate-pulse gap-4
        motion-reduce:animate-none
        sm:grid-cols-2
      "
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="
            flex flex-col gap-5 rounded-card
            border border-line bg-canvas p-4
          "
        >
          <div className="flex items-start gap-4">
            <div className="h-[68px] w-[58px] shrink-0 rounded-xl bg-secondary" />

            <div className="flex flex-1 flex-col gap-3">
              <div className="h-5 w-3/4 rounded-lg bg-line" />

              <div className="h-4 w-full rounded-lg bg-secondary" />

              <div className="h-5 w-24 rounded-full bg-brand-soft" />
            </div>
          </div>

          <div className="flex gap-2 border-t border-line pt-4">
            <div className="h-9 w-24 rounded-xl bg-secondary" />

            <div className="h-9 w-20 rounded-xl bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function HolidayEmptyState({ page, disabled, onAction }) {
  return (
    <div
      className="
        flex flex-col items-center gap-4
        rounded-card border border-dashed
        border-line-strong bg-canvas
        px-5 py-12 text-center
      "
    >
      <div
        className="
          flex h-16 w-16 items-center
          justify-center rounded-2xl
          bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name="calendar" size={28} />
      </div>

      <div className="flex flex-col gap-2">
        <h3
          className="
            font-display !text-xl
            !font-extrabold !text-ink
          "
        >
          No holidays found
        </h3>

        <p className="max-w-sm text-sm leading-6 text-muted">
          {page > 1
            ? "No holiday records were returned for this page."
            : "Add closure dates to manage special salon holidays and temporary closures."}
        </p>
      </div>

      <Button disabled={disabled} onClick={onAction}>
        {page === 1 && <BrandIcon name="plus" size={17} />}

        {page > 1 ? "View first page" : "Add holiday"}
      </Button>
    </div>
  );
}

// ============================================================
// MAIN HOLIDAYS PANEL
// ============================================================

export default function HolidaysPanel() {
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const panelRef = useRef(null);

  const requestKey = `${page}:${attempt}`;

  const current = result?.key === requestKey ? result : null;

  const loading = !current;
  const holidays = current?.holidays || [];
  const pagination = current?.pagination;

  const controlsDisabled = busy || Boolean(panel);

  // ==========================================================
  // LOAD HOLIDAYS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadHolidays() {
      try {
        const data = await getAdminHolidays(
          {
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        if (
          !Array.isArray(data?.holidays) ||
          !data.pagination ||
          data.holidays.some(
            (holiday) => holiday.id == null || !validDate(holiday.date),
          )
        ) {
          throw new Error("Unexpected holiday listing response.");
        }

        setResult({
          key: requestKey,
          holidays: data.holidays,
          pagination: data.pagination,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error: errorMessage(error, "Unable to load salon holidays."),
        });
      }
    }

    void loadHolidays();

    return () => controller.abort();
  }, [page, requestKey]);

  useEffect(() => {
    if (panel) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [panel]);

  // ==========================================================
  // PANEL CONTROLS
  // ==========================================================

  function openPanel(type, holiday = null) {
    if (actionLock.current) return;

    setActionError("");
    setPanel({ type, holiday });
  }

  function closePanel() {
    if (actionLock.current) return;

    setPanel(null);
    setActionError("");
  }

  function refresh() {
    if (actionLock.current) return;

    closePanel();
    setAttempt((value) => value + 1);
  }

  function changePage(nextPage) {
    if (actionLock.current || nextPage < 1) return;

    closePanel();
    setPage(nextPage);
  }

  // ==========================================================
  // HOLIDAY MUTATIONS
  // ==========================================================

  async function performAction(action, message, deleting = false) {
    if (actionLock.current) return;

    actionLock.current = true;
    setBusy(true);
    setActionError("");

    try {
      await action();

      showToast(message, "success");

      setPanel(null);

      if (deleting && holidays.length === 1 && page > 1) {
        setPage((value) => value - 1);
      }

      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save holiday changes."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  function handleSave(payload) {
    if (panel?.type === "create") {
      return performAction(
        () => createAdminHoliday(payload),
        "Salon holiday added.",
      );
    }

    if (panel?.type === "edit") {
      return performAction(
        () => updateAdminHoliday(panel.holiday.id, payload),
        "Salon holiday updated.",
      );
    }
  }

  function handleDelete() {
    if (panel?.type !== "delete" || !panel.holiday) {
      return;
    }

    return performAction(
      () => deleteAdminHoliday(panel.holiday.id),
      "Salon holiday removed.",
      true,
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section aria-labelledby="holidays-title" className={CARD}>
      {/* Panel heading */}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.14em] text-brand-text
            "
          >
            SALON SCHEDULING
          </span>

          <h2
            id="holidays-title"
            className="
              font-display !text-2xl
              !font-extrabold !tracking-tight !text-ink
            "
          >
            Salon holidays
            <span className="text-brand">.</span>
          </h2>

          <p className="max-w-lg text-sm leading-6 text-muted">
            Manage special closure dates, public holidays and temporary salon
            closures.
          </p>
        </div>

        <Button disabled={controlsDisabled} onClick={() => openPanel("create")}>
          <BrandIcon name="plus" size={18} />
          Add holiday
        </Button>
      </header>

      {/* Create, edit and delete panels */}

      {panel && (
        <div ref={panelRef} className="scroll-mt-28">
          {panel.type === "delete" ? (
            <DeleteConfirmation
              holiday={panel.holiday}
              busy={busy}
              error={actionError}
              onConfirm={handleDelete}
              onCancel={closePanel}
            />
          ) : (
            <HolidayForm
              key={panel.holiday?.id ?? "create"}
              holiday={panel.holiday}
              busy={busy}
              error={actionError}
              onSave={handleSave}
              onCancel={closePanel}
            />
          )}
        </div>
      )}

      {/* Listing toolbar */}

      <div
        className="
          flex flex-wrap items-center justify-between gap-3
          rounded-xl border border-line
          bg-secondary px-4 py-3
        "
      >
        <div className="flex items-center gap-3">
          <BrandIcon name="calendar" size={19} className="text-muted" />

          <p role="status" className="text-sm text-muted">
            {loading ? (
              "Loading holidays..."
            ) : current.error ? (
              "Holidays unavailable"
            ) : (
              <>
                <strong className="font-semibold text-ink">
                  {pagination.total}
                </strong>{" "}
                configured holidays
              </>
            )}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={loading || controlsDisabled}
          onClick={refresh}
        >
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 11a8 8 0 1 0-2 6" />

            <path d="M20 4v7h-7" />
          </svg>
          Refresh
        </Button>
      </div>

      {/* Holiday records */}

      {loading ? (
        <HolidaySkeleton />
      ) : current.error ? (
        <>
          <FormError message={current.error} />

          <Button
            variant="secondary"
            disabled={controlsDisabled}
            onClick={refresh}
            className="self-start"
          >
            Try again
          </Button>
        </>
      ) : holidays.length ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {holidays.map((holiday) => (
            <HolidayCard
              key={holiday.id}
              holiday={holiday}
              disabled={controlsDisabled}
              onEdit={(record) => openPanel("edit", record)}
              onDelete={(record) => openPanel("delete", record)}
            />
          ))}
        </div>
      ) : (
        <HolidayEmptyState
          page={page}
          disabled={controlsDisabled}
          onAction={() => (page > 1 ? changePage(1) : openPanel("create"))}
        />
      )}

      {/* Pagination */}

      {!loading &&
        !current.error &&
        (page > 1 || Number(pagination.totalPages) > 1) && (
          <nav
            aria-label="Holiday pagination"
            className="
              flex flex-wrap items-center
              justify-between gap-3
              border-t border-line pt-5
            "
          >
            <Button
              variant="secondary"
              size="sm"
              disabled={controlsDisabled || page <= 1}
              onClick={() => changePage(page - 1)}
            >
              <span className="rotate-180">
                <BrandIcon name="arrow" size={16} />
              </span>
              Previous
            </Button>

            <span className="text-xs font-medium tabular-nums text-muted">
              Page <strong className="text-ink">{page}</strong> of{" "}
              {Math.max(1, Number(pagination.totalPages) || 1)}
            </span>

            <Button
              variant="secondary"
              size="sm"
              disabled={
                controlsDisabled || !(page < Number(pagination.totalPages))
              }
              onClick={() => changePage(page + 1)}
            >
              Next
              <BrandIcon name="arrow" size={16} />
            </Button>
          </nav>
        )}

      {/* Scheduling information */}

      <InformationNotice title="Holiday availability">
        Salon holidays override regular weekly operating hours. Individual
        professional absences should be configured through staff leave
        management. All holiday dates follow the salon's IST timezone.
      </InformationNotice>
    </section>
  );
}
