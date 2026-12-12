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

import { formatBookingDate, getSalonDate } from "../../../utils/booking";

const PAGE_SIZE = 10;

const CARD = `
  flex min-w-0 flex-col gap-4 rounded-card
  border border-line bg-surface p-5 shadow-soft
`;

const FIELD = `
  min-h-[44px] w-full rounded-xl border border-line
  bg-surface px-3 py-2.5 text-sm text-ink
  outline-none focus:border-brand
  focus:ring-2 focus:ring-brand-accent/30
  disabled:opacity-50
`;

const PRIMARY = `
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl bg-brand px-4 py-2.5
  text-sm font-semibold !text-white
  transition-colors hover:bg-brand-hover
  disabled:cursor-not-allowed disabled:opacity-50
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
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

const DANGER = `${PRIMARY} !bg-danger hover:opacity-90`;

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

function ErrorNotice({ message }) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="rounded-xl bg-danger-soft p-4 text-sm text-danger"
    >
      {message}
    </p>
  );
}

// ============================================================
// CREATE AND EDIT HOLIDAY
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
        flex flex-col gap-4 rounded-xl border
        border-brand-accent/50 bg-brand-soft/40 p-4
      "
    >
      <div className="flex flex-col gap-2">
        <h3 className="font-display !text-lg !font-extrabold text-ink">
          {editing ? "Edit salon holiday" : "Add salon holiday"}
        </h3>

        <p className="text-sm leading-6 text-muted">
          Configure a date on which the salon will be closed.
        </p>
      </div>

      <fieldset disabled={busy} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Holiday date *</span>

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

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Closure reason (optional)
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
            className={`${FIELD} resize-y`}
          />

          <span className="self-end text-xs text-muted">
            {reason.length}/255
          </span>
        </label>
      </fieldset>

      <ErrorNotice message={validationError || error} />

      <div className="flex items-start gap-2 rounded-xl bg-surface p-3">
        <span className="shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <p className="text-xs leading-5 text-muted">
          New bookings will be unavailable on this date. Review existing
          appointments separately before changing salon closures.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={PRIMARY}>
          <BrandIcon name="check" size={17} />

          {busy
            ? "Saving holiday..."
            : editing
              ? "Save changes"
              : "Add holiday"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={SECONDARY}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ============================================================
// HOLIDAY REMOVAL CONFIRMATION
// ============================================================

function DeleteConfirmation({ holiday, busy, error, onConfirm, onCancel }) {
  return (
    <section
      className="
      flex flex-col gap-4 rounded-xl
      border border-danger/20 bg-danger-soft p-4
    "
    >
      <h3 className="font-display !text-lg !font-extrabold text-danger">
        Remove salon holiday?
      </h3>

      <p className="text-sm leading-6 text-ink">
        Remove the configured salon closure for{" "}
        <strong>{formatBookingDate(holiday.date)}</strong>?
      </p>

      <p className="text-xs leading-5 text-muted">
        Booking availability will again depend on regular operating hours, staff
        schedules and existing appointments.
      </p>

      <ErrorNotice message={error} />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={DANGER}
        >
          {busy ? "Removing..." : "Confirm removal"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={SECONDARY}
        >
          Keep holiday
        </button>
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

  return (
    <article
      className="
      flex flex-col gap-4 rounded-xl
      border border-line bg-surface p-4
    "
    >
      <div className="flex items-start gap-3">
        <div
          className="
          flex h-12 w-12 shrink-0 flex-col
          items-center justify-center
          rounded-xl bg-brand-soft text-brand
        "
        >
          <span className="font-display text-lg font-extrabold">
            {holiday.date.slice(8, 10)}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="!text-sm !font-bold text-ink">
            {formatBookingDate(holiday.date)}
          </h3>

          <p className="break-words text-sm leading-6 text-muted">
            {holiday.reason || "Salon holiday"}
          </p>

          <div className="flex flex-wrap gap-2">
            <span
              className="
              rounded-full bg-danger-soft
              px-2.5 py-1 text-xs font-semibold text-danger
            "
            >
              Salon closed
            </span>

            <span
              className={`
                rounded-full px-2.5 py-1
                text-xs font-semibold
                ${
                  upcoming ? "bg-brand-soft text-brand" : "bg-canvas text-muted"
                }
              `}
            >
              {holiday.date === today
                ? "Today"
                : upcoming
                  ? "Upcoming"
                  : "Past"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onEdit(holiday)}
          className={SECONDARY}
        >
          Edit holiday
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onDelete(holiday)}
          className={`${SECONDARY} !text-danger`}
        >
          Remove
        </button>
      </div>
    </article>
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

  // Load holiday records with server-side pagination.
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
    if (panel?.type !== "delete" || !panel.holiday) return;

    return performAction(
      () => deleteAdminHoliday(panel.holiday.id),
      "Salon holiday removed.",
      true,
    );
  }

  return (
    <section aria-labelledby="holidays-title" className={CARD}>
      {/* Panel heading */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2
            id="holidays-title"
            className="font-display !text-xl !font-extrabold text-ink"
          >
            Salon holidays
          </h2>

          <p className="max-w-lg text-sm leading-6 text-muted">
            Manage special closure dates, public holidays and temporary salon
            closures.
          </p>
        </div>

        <button
          type="button"
          disabled={busy || Boolean(panel)}
          onClick={() => openPanel("create")}
          className={PRIMARY}
        >
          <span aria-hidden="true" className="text-lg">
            +
          </span>
          Add holiday
        </button>
      </header>

      {/* Create, edit and removal panels */}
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

      {/* Listing summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {loading
            ? "Loading holidays..."
            : current.error
              ? "Holidays unavailable"
              : `${pagination.total} configured holidays`}
        </p>

        <button
          type="button"
          disabled={loading || busy || Boolean(panel)}
          onClick={refresh}
          className={SECONDARY}
        >
          Refresh
        </button>
      </div>

      {/* Holiday listing */}
      {loading ? (
        <div
          role="status"
          aria-label="Loading salon holidays"
          className="
            grid animate-pulse gap-3
            motion-reduce:animate-none sm:grid-cols-2
          "
        >
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-32 rounded-xl bg-brand-soft" />
          ))}
        </div>
      ) : current.error ? (
        <>
          <ErrorNotice message={current.error} />

          <button
            type="button"
            disabled={busy || Boolean(panel)}
            onClick={refresh}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </>
      ) : holidays.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {holidays.map((holiday) => (
            <HolidayCard
              key={holiday.id}
              holiday={holiday}
              disabled={busy || Boolean(panel)}
              onEdit={(record) => openPanel("edit", record)}
              onDelete={(record) => openPanel("delete", record)}
            />
          ))}
        </div>
      ) : (
        <div
          className="
          flex flex-col items-center gap-4
          rounded-xl border border-dashed
          border-line bg-canvas p-8 text-center
        "
        >
          <span
            className="
            flex h-14 w-14 items-center justify-center
            rounded-2xl bg-brand-soft text-brand
          "
          >
            <BrandIcon name="grid" size={25} />
          </span>

          <h3 className="font-display !text-lg !font-extrabold text-ink">
            No holidays found
          </h3>

          <p className="text-sm leading-6 text-muted">
            {page > 1
              ? "No holiday records were returned for this page."
              : "Add closure dates to manage special salon holidays."}
          </p>

          <button
            type="button"
            disabled={busy || Boolean(panel)}
            onClick={() => (page > 1 ? changePage(1) : openPanel("create"))}
            className={PRIMARY}
          >
            {page > 1 ? "View first page" : "Add holiday"}
          </button>
        </div>
      )}

      {/* Pagination */}
      {!loading &&
        !current.error &&
        (page > 1 || Number(pagination.totalPages) > 1) && (
          <nav
            aria-label="Holiday pagination"
            className="
              flex flex-wrap items-center justify-between
              gap-3 border-t border-line pt-4
            "
          >
            <button
              type="button"
              disabled={busy || Boolean(panel) || page <= 1}
              onClick={() => changePage(page - 1)}
              className={SECONDARY}
            >
              Previous
            </button>

            <span className="text-sm text-muted">
              Page {page} of {Math.max(1, Number(pagination.totalPages) || 1)}
            </span>

            <button
              type="button"
              disabled={
                busy ||
                Boolean(panel) ||
                !(page < Number(pagination.totalPages))
              }
              onClick={() => changePage(page + 1)}
              className={SECONDARY}
            >
              Next
              <BrandIcon name="arrow" size={16} />
            </button>
          </nav>
        )}

      {/* Scheduling information */}
      <div className="flex items-start gap-3 rounded-xl bg-brand-soft p-4">
        <span className="shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-brand">
            Holiday availability
          </p>

          <p className="text-xs leading-5 text-muted">
            Salon holidays override regular weekly operating hours. Individual
            professional absences should be configured through staff leave
            management. All holiday dates follow the salon's IST timezone.
          </p>
        </div>
      </div>
    </section>
  );
}
