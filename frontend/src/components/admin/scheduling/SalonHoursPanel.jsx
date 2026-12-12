import { useEffect, useRef, useState } from "react";

import {
  getAdminSalonHours,
  updateSalonHours,
} from "../../../api/scheduling.api";

import { getErrorInfo } from "../../../api/client.api";
import { useToast } from "../../../context/ToastContext";

import BrandIcon from "../../brand/BrandIcon";
import Button from "../../shared/Button";
import FormError from "../../auth/FormError";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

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

function normalizeTime(value) {
  if (typeof value !== "string") return "";

  if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) {
    return "";
  }

  return value.length === 5 ? `${value}:00` : value;
}

function displayTime(value) {
  const time = normalizeTime(value);

  if (!time) return "—";

  const [hours, minutes, seconds] = time.split(":");
  const hour = Number(hours);

  return `${hour % 12 || 12}:${minutes}${
    seconds !== "00" ? `:${seconds}` : ""
  } ${hour >= 12 ? "PM" : "AM"}`;
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

// ============================================================
// STATUS BADGE
// ============================================================

function DayStatus({ isClosed }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-full px-3 py-1.5
        text-xs font-semibold
        ${
          isClosed
            ? "bg-danger-soft text-danger"
            : "bg-success-soft text-success"
        }
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {isClosed ? "Closed" : "Open"}
    </span>
  );
}

// ============================================================
// WEEKLY SUMMARY
// ============================================================

function WeeklySummary({ hours }) {
  const openDays = hours.filter((record) => !record.isClosed).length;

  const closedDays = 7 - openDays;

  return (
    <div
      className="
        flex min-w-0 flex-col gap-5
        rounded-card border border-line
        bg-canvas p-4 sm:p-5
      "
    >
      <div className="grid grid-cols-2 gap-3">
        {/* Open days */}

        <div
          className="
            flex min-w-0 flex-col gap-3
            rounded-xl border border-line
            bg-surface p-4
          "
        >
          <div
            className="
              flex h-9 w-9 items-center justify-center
              rounded-lg bg-success-soft text-success
            "
          >
            <BrandIcon name="calendar" size={19} />
          </div>

          <span className="text-xs font-medium text-muted">Open days</span>

          <span
            className="
              font-display text-3xl
              font-extrabold tracking-tight text-success
            "
          >
            {openDays}

            <span className="ml-1 text-sm font-medium text-muted">/ 7</span>
          </span>
        </div>

        {/* Closed days */}

        <div
          className="
            flex min-w-0 flex-col gap-3
            rounded-xl border border-line
            bg-surface p-4
          "
        >
          <div
            className="
              flex h-9 w-9 items-center justify-center
              rounded-lg bg-danger-soft text-danger
            "
          >
            <BrandIcon name="lock" size={19} />
          </div>

          <span className="text-xs font-medium text-muted">Closed days</span>

          <span
            className="
              font-display text-3xl
              font-extrabold tracking-tight text-ink
            "
          >
            {closedDays}

            <span className="ml-1 text-sm font-medium text-muted">/ 7</span>
          </span>
        </div>
      </div>

      {/* Weekly availability overview */}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink">
            Weekly overview
          </span>

          <span className="text-[11px] font-medium text-muted">
            Monday – Sunday
          </span>
        </div>

        <div
          className="grid grid-cols-7 gap-1.5 sm:gap-2"
          aria-label="Weekly operating schedule"
        >
          {hours.map((record) => {
            const day = WEEKDAYS[record.dayOfWeek - 1];

            return (
              <div
                key={record.dayOfWeek}
                title={`${day}: ${record.isClosed ? "Closed" : "Open"}`}
                aria-label={`${day}: ${record.isClosed ? "Closed" : "Open"}`}
                className={`
                  flex min-w-0 flex-col items-center
                  gap-2 rounded-lg border py-3
                  ${
                    record.isClosed
                      ? "border-line bg-secondary text-muted"
                      : "border-success/20 bg-success-soft text-success"
                  }
                `}
              >
                <span className="text-[10px] font-bold sm:text-xs">
                  {day.slice(0, 3)}
                </span>

                <BrandIcon
                  name={record.isClosed ? "close" : "check"}
                  size={15}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// CLOSED DAY TOGGLE
// ============================================================

function ClosedDayToggle({ checked, onChange, disabled }) {
  return (
    <label
      className={`
        flex min-w-0 items-center justify-between
        gap-4 rounded-xl border p-4
        transition-colors duration-200
        motion-reduce:transition-none
        ${
          checked ? "border-danger/20 bg-danger-soft" : "border-line bg-surface"
        }
        ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
      `}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center rounded-xl
            ${
              checked
                ? "bg-surface text-danger"
                : "bg-success-soft text-success"
            }
          `}
        >
          <BrandIcon name={checked ? "lock" : "clock"} size={20} />
        </div>

        <span className="flex min-w-0 flex-col gap-1">
          <span
            className={`
              text-sm font-semibold
              ${checked ? "text-danger" : "text-ink"}
            `}
          >
            Salon closed
          </span>

          <span className="text-xs leading-5 text-muted">
            Disable booking availability for this weekday.
          </span>
        </span>
      </div>

      {/* Accessible switch */}

      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
          aria-label="Salon closed"
        />

        <span
          aria-hidden="true"
          className="
            relative h-7 w-12 rounded-full
            bg-line-strong
            transition-colors duration-200
            peer-checked:bg-brand
            peer-focus-visible:ring-2
            peer-focus-visible:ring-brand
            peer-focus-visible:ring-offset-2
            peer-focus-visible:ring-offset-surface
            motion-reduce:transition-none
          "
        >
          <span
            className={`
              absolute left-1 top-1 h-5 w-5
              rounded-full bg-white shadow-sm
              transition-transform duration-200
              motion-reduce:transition-none
              ${checked ? "translate-x-5 !bg-black" : "translate-x-0"}
            `}
          />
        </span>
      </span>
    </label>
  );
}

// ============================================================
// EDIT INDIVIDUAL DAY
// ============================================================

function DayEditor({ record, busy, error, onSave, onCancel }) {
  const [isClosed, setIsClosed] = useState(record.isClosed);

  const [openTime, setOpenTime] = useState(normalizeTime(record.openTime));

  const [closeTime, setCloseTime] = useState(normalizeTime(record.closeTime));

  const [validationError, setValidationError] = useState("");

  const day = WEEKDAYS[record.dayOfWeek - 1];

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    // Closed days require null opening and closing times.

    if (isClosed) {
      setValidationError("");

      void onSave(record.dayOfWeek, {
        openTime: null,
        closeTime: null,
        isClosed: true,
      });

      return;
    }

    const opening = normalizeTime(openTime);
    const closing = normalizeTime(closeTime);

    if (!opening || !closing) {
      setValidationError("Enter both opening and closing times.");

      return;
    }

    if (opening >= closing) {
      setValidationError("Closing time must be later than opening time.");

      return;
    }

    setValidationError("");

    void onSave(record.dayOfWeek, {
      openTime: opening,
      closeTime: closing,
      isClosed: false,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="
        flex min-w-0 flex-col gap-5
        rounded-card border border-line-strong
        bg-canvas p-4 sm:p-5
      "
    >
      {/* Editor header */}

      <header className="flex items-start gap-4">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="clock" size={22} />
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <h3
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Edit {day}
          </h3>

          <p className="text-sm leading-6 text-muted">
            Update the salon's regular operating hours for this weekday.
          </p>
        </div>
      </header>

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5">
        {/* Open / closed configuration */}

        <ClosedDayToggle
          checked={isClosed}
          disabled={busy}
          onChange={(checked) => {
            setIsClosed(checked);
            setValidationError("");
          }}
        />

        {/* Operating hours */}

        {!isClosed && (
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">
                Opening time
              </span>

              <input
                required
                type="time"
                step="1"
                value={openTime}
                onChange={(event) => {
                  setOpenTime(event.target.value);
                  setValidationError("");
                }}
                className={FIELD}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">
                Closing time
              </span>

              <input
                required
                type="time"
                step="1"
                value={closeTime}
                onChange={(event) => {
                  setCloseTime(event.target.value);
                  setValidationError("");
                }}
                className={FIELD}
              />
            </label>
          </div>
        )}
      </fieldset>

      <FormError message={validationError || error} />

      {/* Editor actions */}

      <div
        className="
          flex flex-col gap-3
          border-t border-line pt-5
          sm:flex-row
        "
      >
        <Button type="submit" loading={busy} disabled={busy}>
          {!busy && <BrandIcon name="check" size={17} />}

          {busy ? "Saving hours..." : "Save hours"}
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
// WEEKDAY ROW
// ============================================================

function DayRow({ record, disabled, onEdit }) {
  const day = WEEKDAYS[record.dayOfWeek - 1];

  return (
    <article
      className="
        flex min-w-0 flex-wrap
        items-center justify-between gap-4
        rounded-card border border-line
        bg-canvas p-4
        transition-colors duration-200
        hover:border-line-strong
        motion-reduce:transition-none
      "
    >
      {/* Weekday details */}

      <div className="flex min-w-0 items-center gap-3.5">
        <div
          aria-hidden="true"
          className={`
            flex h-12 w-12 shrink-0
            flex-col items-center justify-center
            rounded-xl
            ${
              record.isClosed
                ? "bg-secondary text-muted"
                : "bg-brand-soft text-brand-text"
            }
          `}
        >
          <span className="text-[10px] font-bold uppercase tracking-wide">
            {day.slice(0, 3)}
          </span>

          <BrandIcon name={record.isClosed ? "lock" : "clock"} size={18} />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h3
            className="
              font-display !text-base
              !font-bold !text-ink
            "
          >
            {day}
          </h3>

          <p className="text-xs font-medium leading-5 text-muted">
            {record.isClosed
              ? "Closed for the day"
              : `${displayTime(record.openTime)} – ${displayTime(
                  record.closeTime,
                )}`}
          </p>
        </div>
      </div>

      {/* Status and action */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <DayStatus isClosed={record.isClosed} />

        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => onEdit(record.dayOfWeek)}
          aria-label={`Edit ${day} operating hours`}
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
            <path d="m14 5 5 5M4 20l5-1 12-12-5-5L4 14l-1 7 7-2" />
          </svg>
          Edit
        </Button>
      </div>
    </article>
  );
}

// ============================================================
// LOADING STATE
// ============================================================

function SalonHoursSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading salon hours"
      className="
        flex animate-pulse flex-col gap-4
        motion-reduce:animate-none
      "
    >
      {/* Summary skeleton */}

      <div
        className="
          flex flex-col gap-4 rounded-card
          border border-line bg-canvas p-4
        "
      >
        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((index) => (
            <div key={index} className="h-32 rounded-xl bg-secondary" />
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {WEEKDAYS.map((day) => (
            <div key={day} className="h-14 rounded-lg bg-secondary" />
          ))}
        </div>
      </div>

      {/* Weekday skeletons */}

      {WEEKDAYS.map((day) => (
        <div
          key={day}
          className="
            flex items-center justify-between gap-4
            rounded-card border border-line
            bg-canvas p-4
          "
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-12 w-12 shrink-0 rounded-xl bg-secondary" />

            <div className="flex flex-col gap-2">
              <div className="h-4 w-24 rounded bg-line" />

              <div className="h-3 w-28 rounded bg-secondary" />
            </div>
          </div>

          <div className="h-9 w-16 rounded-xl bg-secondary" />
        </div>
      ))}
    </div>
  );
}

// ============================================================
// SCHEDULING INFORMATION
// ============================================================

function SchedulingNotice() {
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
        <p className="text-xs font-bold text-brand-text">
          Scheduling information
        </p>

        <p className="text-xs leading-5 text-muted">
          All operating hours use Indian Standard Time (IST). Changes affect
          future availability calculations. Staff schedules, holidays and leaves
          are managed separately.
        </p>
      </div>
    </div>
  );
}

// ============================================================
// MAIN SALON HOURS PANEL
// ============================================================

export default function SalonHoursPanel() {
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [editingDay, setEditingDay] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;
  const hours = current?.hours || [];

  // ==========================================================
  // LOAD SALON OPERATING HOURS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadHours() {
      try {
        const data = await getAdminSalonHours({
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!Array.isArray(data)) {
          throw new Error("Unexpected salon hours response.");
        }

        const records = WEEKDAYS.map((_, index) => {
          const dayOfWeek = index + 1;

          const record = data.find(
            (item) => Number(item.dayOfWeek) === dayOfWeek,
          );

          if (!record || typeof record.isClosed !== "boolean") {
            throw new Error(
              "Incomplete weekday configuration returned by the backend.",
            );
          }

          if (
            !record.isClosed &&
            (!normalizeTime(record.openTime) ||
              !normalizeTime(record.closeTime))
          ) {
            throw new Error("Invalid operating hours returned by the backend.");
          }

          return {
            ...record,
            dayOfWeek,
          };
        });

        setResult({
          attempt,
          hours: records,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          attempt,
          error: errorMessage(error, "Unable to load salon operating hours."),
        });
      }
    }

    void loadHours();

    return () => controller.abort();
  }, [attempt]);

  // ==========================================================
  // EDITOR CONTROLS
  // ==========================================================

  function closeEditor() {
    if (actionLock.current) return;

    setEditingDay(null);
    setActionError("");
  }

  function openEditor(dayOfWeek) {
    if (actionLock.current) return;

    setActionError("");
    setEditingDay(dayOfWeek);
  }

  function refresh() {
    if (actionLock.current) return;

    closeEditor();
    setAttempt((value) => value + 1);
  }

  // ==========================================================
  // UPDATE OPERATING HOURS
  // ==========================================================

  async function handleSave(dayOfWeek, payload) {
    if (
      actionLock.current ||
      dayOfWeek !== editingDay ||
      !Number.isInteger(dayOfWeek) ||
      dayOfWeek < 1 ||
      dayOfWeek > 7
    ) {
      return;
    }

    actionLock.current = true;
    setBusy(true);
    setActionError("");

    try {
      await updateSalonHours(dayOfWeek, payload);

      showToast(
        `${WEEKDAYS[dayOfWeek - 1]} operating hours updated.`,
        "success",
      );

      setEditingDay(null);

      // Reload authoritative operating hours.

      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save operating hours."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section aria-labelledby="salon-hours-title" className={CARD}>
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
            id="salon-hours-title"
            className="
              font-display !text-2xl
              !font-extrabold !tracking-tight !text-ink
            "
          >
            Salon operating hours
            <span className="text-brand">.</span>
          </h2>

          <p className="max-w-lg text-sm leading-6 text-muted">
            Configure weekly opening and closing times for Blissora.
          </p>
        </div>

        <Button
          variant="secondary"
          disabled={loading || busy || editingDay !== null}
          onClick={refresh}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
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
      </header>

      {/* Loading / error / success states */}

      {loading ? (
        <SalonHoursSkeleton />
      ) : current.error ? (
        <>
          <FormError message={current.error} />

          <Button variant="secondary" onClick={refresh} className="self-start">
            Try again
          </Button>
        </>
      ) : (
        <>
          {/* Weekly overview */}

          <WeeklySummary hours={hours} />

          {/* Weekday listing heading */}

          <div className="flex items-center justify-between gap-3">
            <h3
              className="
                font-display !text-base
                !font-bold !text-ink
              "
            >
              Weekly schedule
            </h3>

            <span
              className="
                inline-flex items-center gap-1.5
                rounded-full bg-secondary
                px-3 py-1.5 text-xs
                font-medium text-muted
              "
            >
              <BrandIcon name="clock" size={14} />
              IST
            </span>
          </div>

          {/* Weekly operating hours */}

          <div className="flex min-w-0 flex-col gap-3">
            {hours.map((record) =>
              editingDay === record.dayOfWeek ? (
                <DayEditor
                  key={`edit-${record.dayOfWeek}`}
                  record={record}
                  busy={busy}
                  error={actionError}
                  onSave={handleSave}
                  onCancel={closeEditor}
                />
              ) : (
                <DayRow
                  key={record.dayOfWeek}
                  record={record}
                  disabled={busy || editingDay !== null}
                  onEdit={openEditor}
                />
              ),
            )}
          </div>
        </>
      )}

      {/* Scheduling information */}

      <SchedulingNotice />
    </section>
  );
}
