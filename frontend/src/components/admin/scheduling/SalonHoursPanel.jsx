import { useEffect, useRef, useState } from "react";

import {
  getAdminSalonHours,
  updateSalonHours,
} from "../../../api/scheduling.api";

import { getErrorInfo } from "../../../api/client.api";
import { useToast } from "../../../context/ToastContext";

import BrandIcon from "../../brand/BrandIcon";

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
// EDIT INDIVIDUAL DAY
// ============================================================

function DayEditor({ record, busy, error, onSave, onCancel }) {
  const [isClosed, setIsClosed] = useState(record.isClosed);
  const [openTime, setOpenTime] = useState(normalizeTime(record.openTime));
  const [closeTime, setCloseTime] = useState(normalizeTime(record.closeTime));

  const [validationError, setValidationError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    // Closed days require explicit null opening and closing times.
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
        flex flex-col gap-4 rounded-xl border
        border-brand-accent/50 bg-brand-soft/40 p-4
      "
    >
      <h3 className="font-display !text-lg !font-extrabold text-ink">
        Edit {WEEKDAYS[record.dayOfWeek - 1]}
      </h3>

      <fieldset disabled={busy} className="flex flex-col gap-4">
        {/* Closed-day control */}
        <label
          className="
          flex items-center gap-3 rounded-xl
          border border-line bg-surface p-4
        "
        >
          <input
            type="checkbox"
            checked={isClosed}
            onChange={(event) => {
              setIsClosed(event.target.checked);
              setValidationError("");
            }}
            className="h-4 w-4 accent-brand"
          />

          <span className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-ink">Salon closed</span>

            <span className="text-xs text-muted">
              Disable booking availability for this weekday.
            </span>
          </span>
        </label>

        {/* Operating hours */}
        {!isClosed && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-ink">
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

            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-ink">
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

      <ErrorNotice message={validationError || error} />

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={PRIMARY}>
          <BrandIcon name="check" size={17} />

          {busy ? "Saving hours..." : "Save hours"}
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
// WEEKDAY ROW
// ============================================================

function DayRow({ record, disabled, onEdit }) {
  return (
    <div
      className="
      flex flex-wrap items-center justify-between gap-4
      rounded-xl border border-line bg-surface p-4
    "
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <h3 className="!text-sm !font-bold text-ink">
          {WEEKDAYS[record.dayOfWeek - 1]}
        </h3>

        <p className="text-xs font-medium text-muted">
          {record.isClosed
            ? "Closed for the day"
            : `${displayTime(record.openTime)} – ${displayTime(
                record.closeTime,
              )}`}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <span
          className={`
            rounded-full px-3 py-1.5 text-xs font-semibold
            ${
              record.isClosed
                ? "bg-danger-soft text-danger"
                : "bg-success-soft text-success"
            }
          `}
        >
          {record.isClosed ? "Closed" : "Open"}
        </span>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onEdit(record.dayOfWeek)}
          aria-label={`Edit ${WEEKDAYS[record.dayOfWeek - 1]} operating hours`}
          className={SECONDARY}
        >
          Edit
        </button>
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

  // Retrieve the seven weekday records from the backend.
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

  const openDays = hours.filter((record) => !record.isClosed).length;

  return (
    <section aria-labelledby="salon-hours-title" className={CARD}>
      {/* Panel heading */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2
            id="salon-hours-title"
            className="font-display !text-xl !font-extrabold text-ink"
          >
            Salon operating hours
          </h2>

          <p className="max-w-lg text-sm leading-6 text-muted">
            Configure weekly opening and closing times for Blissora.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || busy}
          onClick={refresh}
          className={SECONDARY}
        >
          Refresh
        </button>
      </header>

      {loading ? (
        <div
          role="status"
          aria-label="Loading salon hours"
          className="
            flex animate-pulse flex-col gap-3
            motion-reduce:animate-none
          "
        >
          {WEEKDAYS.map((day) => (
            <div key={day} className="h-20 rounded-xl bg-brand-soft" />
          ))}
        </div>
      ) : current.error ? (
        <>
          <ErrorNotice message={current.error} />

          <button
            type="button"
            onClick={refresh}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </>
      ) : (
        <>
          {/* Weekly summary */}
          <div
            className="
            grid grid-cols-2 gap-3 rounded-xl
            border border-line bg-canvas p-4
          "
          >
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted">Open days</span>

              <span className="font-display text-2xl font-extrabold text-success">
                {openDays}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted">Closed days</span>

              <span className="font-display text-2xl font-extrabold text-ink">
                {7 - openDays}
              </span>
            </div>
          </div>

          {/* Weekly operating hours */}
          <div className="flex flex-col gap-3">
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
      <div className="flex items-start gap-3 rounded-xl bg-brand-soft p-4">
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-brand">
            Scheduling information
          </p>

          <p className="text-xs leading-5 text-muted">
            All operating hours use Indian Standard Time (IST). Changes affect
            future availability calculations. Staff schedules, holidays and
            leaves are managed separately.
          </p>
        </div>
      </div>
    </section>
  );
}
