import { useEffect, useRef, useState } from "react";

import { getAdminStaff } from "../../../api/admin.api";

import {
  getAdminStaffSchedules,
  updateStaffSchedule,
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
  if (
    typeof value !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)
  ) {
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
// INDIVIDUAL WEEKDAY EDITOR
// ============================================================

function ScheduleEditor({ record, busy, error, onSave, onCancel }) {
  const [isWorking, setIsWorking] = useState(record.isWorking);

  const [startTime, setStartTime] = useState(normalizeTime(record.startTime));

  const [endTime, setEndTime] = useState(normalizeTime(record.endTime));

  const [validationError, setValidationError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    // Non-working days require explicit null times.
    if (!isWorking) {
      setValidationError("");

      void onSave(record.dayOfWeek, {
        startTime: null,
        endTime: null,
        isWorking: false,
      });

      return;
    }

    const start = normalizeTime(startTime);
    const end = normalizeTime(endTime);

    if (!start || !end) {
      setValidationError("Enter both start and end times.");
      return;
    }

    if (start >= end) {
      setValidationError("The end time must be later than the start time.");
      return;
    }

    setValidationError("");

    void onSave(record.dayOfWeek, {
      startTime: start,
      endTime: end,
      isWorking: true,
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
        Edit {WEEKDAYS[record.dayOfWeek - 1]} schedule
      </h3>

      <fieldset disabled={busy} className="flex flex-col gap-4">
        <label
          className="
          flex items-start gap-3 rounded-xl
          border border-line bg-surface p-4
        "
        >
          <input
            type="checkbox"
            checked={isWorking}
            onChange={(event) => {
              setIsWorking(event.target.checked);
              setValidationError("");
            }}
            className="mt-1 h-4 w-4 accent-brand"
          />

          <span className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-ink">Working day</span>

            <span className="text-xs leading-5 text-muted">
              Allow this professional to receive bookings during the configured
              working hours.
            </span>
          </span>
        </label>

        {isWorking && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-ink">Start time</span>

              <input
                required
                type="time"
                step="1"
                value={startTime}
                onChange={(event) => {
                  setStartTime(event.target.value);
                  setValidationError("");
                }}
                className={FIELD}
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-ink">End time</span>

              <input
                required
                type="time"
                step="1"
                value={endTime}
                onChange={(event) => {
                  setEndTime(event.target.value);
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

          {busy ? "Saving schedule..." : "Save schedule"}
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
// WEEKDAY SCHEDULE ROW
// ============================================================

function ScheduleRow({ record, disabled, onEdit }) {
  const weekday = WEEKDAYS[record.dayOfWeek - 1];

  return (
    <div
      className="
      flex flex-wrap items-center justify-between gap-4
      rounded-xl border border-line bg-surface p-4
    "
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <h3 className="!text-sm !font-bold text-ink">{weekday}</h3>

        <p className="text-xs font-medium text-muted">
          {record.isWorking
            ? `${displayTime(record.startTime)} – ${displayTime(
                record.endTime,
              )}`
            : "Non-working day"}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <span
          className={`
            rounded-full px-3 py-1.5 text-xs font-semibold
            ${
              record.isWorking
                ? "bg-success-soft text-success"
                : "bg-canvas text-muted"
            }
          `}
        >
          {record.isWorking ? "Working" : "Day off"}
        </span>

        <button
          type="button"
          disabled={disabled}
          aria-label={`Edit ${weekday} working schedule`}
          onClick={() => onEdit(record.dayOfWeek)}
          className={SECONDARY}
        >
          Edit
        </button>
      </div>
    </div>
  );
}

// ============================================================
// MAIN STAFF SCHEDULES PANEL
// ============================================================

export default function StaffSchedulesPanel() {
  const { showToast } = useToast();

  const [staffResult, setStaffResult] = useState(null);
  const [staffAttempt, setStaffAttempt] = useState(0);

  const [staffId, setStaffId] = useState("");

  const [scheduleResult, setScheduleResult] = useState(null);
  const [scheduleAttempt, setScheduleAttempt] = useState(0);

  const [editingDay, setEditingDay] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);

  const currentStaff =
    staffResult?.attempt === staffAttempt ? staffResult : null;

  const staff = currentStaff?.staff || [];

  const selectedStaff = staff.find((member) => String(member.id) === staffId);

  const requestKey = JSON.stringify([staffId, scheduleAttempt]);

  const currentSchedule =
    scheduleResult?.key === requestKey ? scheduleResult : null;

  const schedules = currentSchedule?.schedules || [];

  // Load all staff profiles for the professional selector.
  useEffect(() => {
    const controller = new AbortController();

    async function loadStaff() {
      try {
        const records = new Map();

        let page = 1;
        let totalPages = 1;

        do {
          const data = await getAdminStaff(
            { page, limit: 50 },
            { signal: controller.signal },
          );

          if (controller.signal.aborted) return;

          const members = Array.isArray(data) ? data : data?.staff;

          if (!Array.isArray(members)) {
            throw new Error("Unexpected staff response.");
          }

          members.forEach((member) => {
            records.set(String(member.id), member);
          });

          const reportedPages = Number(data?.pagination?.totalPages);

          totalPages =
            Number.isSafeInteger(reportedPages) && reportedPages > 0
              ? reportedPages
              : 1;

          page += 1;
        } while (page <= totalPages);

        const sorted = [...records.values()].sort((a, b) =>
          (a.user?.name || "").localeCompare(b.user?.name || ""),
        );

        setStaffResult({
          attempt: staffAttempt,
          staff: sorted,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setStaffResult({
          attempt: staffAttempt,
          error: errorMessage(error, "Unable to load professionals."),
        });
      }
    }

    void loadStaff();

    return () => controller.abort();
  }, [staffAttempt]);

  // Load the selected professional's weekly schedule.
  useEffect(() => {
    if (!staffId) return;

    const controller = new AbortController();

    async function loadSchedules() {
      try {
        const data = await getAdminStaffSchedules(staffId, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (
          !Array.isArray(data?.schedules) ||
          String(data.staffId) !== staffId
        ) {
          throw new Error("Unexpected staff schedule response.");
        }

        const records = WEEKDAYS.map((_, index) => {
          const dayOfWeek = index + 1;

          const record = data.schedules.find(
            (item) => Number(item.dayOfWeek) === dayOfWeek,
          );

          if (!record || typeof record.isWorking !== "boolean") {
            throw new Error(
              "Incomplete weekly schedule returned by the backend.",
            );
          }

          if (record.isWorking) {
            const start = normalizeTime(record.startTime);
            const end = normalizeTime(record.endTime);

            if (!start || !end || start >= end) {
              throw new Error("Invalid working hours returned by the backend.");
            }
          }

          return {
            ...record,
            dayOfWeek,
          };
        });

        setScheduleResult({
          key: requestKey,
          schedules: records,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setScheduleResult({
          key: requestKey,
          error: errorMessage(error, "Unable to load staff schedules."),
        });
      }
    }

    void loadSchedules();

    return () => controller.abort();
  }, [staffId, requestKey]);

  function closeEditor() {
    if (actionLock.current) return;

    setEditingDay(null);
    setActionError("");
  }

  function changeStaff(nextStaffId) {
    if (actionLock.current || editingDay !== null) return;

    closeEditor();
    setStaffId(nextStaffId);
    setScheduleAttempt((value) => value + 1);
  }

  function refreshSchedules() {
    if (actionLock.current) return;

    closeEditor();
    setScheduleAttempt((value) => value + 1);
  }

  async function handleSave(dayOfWeek, payload) {
    if (
      actionLock.current ||
      !selectedStaff ||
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
      await updateStaffSchedule(staffId, dayOfWeek, payload);

      showToast(`${WEEKDAYS[dayOfWeek - 1]} schedule updated.`, "success");

      setEditingDay(null);
      setScheduleAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save working schedule."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  const workingDays = schedules.filter((record) => record.isWorking).length;

  return (
    <section aria-labelledby="staff-schedules-title" className={CARD}>
      {/* Panel heading */}
      <header className="flex flex-col gap-2">
        <h2
          id="staff-schedules-title"
          className="font-display !text-xl !font-extrabold text-ink"
        >
          Staff working schedules
        </h2>

        <p className="max-w-lg text-sm leading-6 text-muted">
          Configure weekly working hours and days off for individual salon
          professionals.
        </p>
      </header>

      {/* Professional selection */}
      {!currentStaff ? (
        <p role="status" className="text-sm text-muted">
          Loading professionals...
        </p>
      ) : currentStaff.error ? (
        <>
          <ErrorNotice message={currentStaff.error} />

          <button
            type="button"
            onClick={() => setStaffAttempt((value) => value + 1)}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </>
      ) : !staff.length ? (
        <div className="rounded-xl border border-line bg-canvas p-6 text-center">
          <p className="text-sm text-muted">
            Create a staff profile before configuring working schedules.
          </p>
        </div>
      ) : (
        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Select professional
          </span>

          <select
            value={staffId}
            disabled={busy || editingDay !== null}
            onChange={(event) => changeStaff(event.target.value)}
            className={FIELD}
          >
            <option value="">Choose a professional</option>

            {staff.map((member) => (
              <option key={member.id} value={String(member.id)}>
                {member.user?.name || `Staff #${member.id}`}
                {` — Staff #${member.id}`}
                {member.isActive === false ? " (Inactive)" : ""}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Selected professional */}
      {selectedStaff && (
        <>
          <div
            className="
            flex flex-wrap items-center justify-between gap-3
            rounded-xl border border-line bg-canvas p-4
          "
          >
            <div className="flex items-center gap-3">
              <span
                className="
                flex h-11 w-11 items-center justify-center
                rounded-full bg-brand-soft text-brand
              "
              >
                <BrandIcon name="user" size={22} />
              </span>

              <div className="flex flex-col gap-1">
                <p className="text-sm font-bold text-ink">
                  {selectedStaff.user?.name || "Selected professional"}
                </p>

                <p className="text-xs text-muted">
                  Staff profile #{selectedStaff.id}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={busy || !currentSchedule || editingDay !== null}
              onClick={refreshSchedules}
              className={SECONDARY}
            >
              Refresh
            </button>
          </div>

          {!currentSchedule ? (
            <div
              role="status"
              aria-label="Loading weekly schedule"
              className="
                flex animate-pulse flex-col gap-3
                motion-reduce:animate-none
              "
            >
              {WEEKDAYS.map((day) => (
                <div key={day} className="h-20 rounded-xl bg-brand-soft" />
              ))}
            </div>
          ) : currentSchedule.error ? (
            <>
              <ErrorNotice message={currentSchedule.error} />

              <button
                type="button"
                onClick={refreshSchedules}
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
                grid grid-cols-2 gap-4 rounded-xl
                border border-line bg-canvas p-4
              "
              >
                <div className="flex flex-col gap-1">
                  <p className="text-xs text-muted">Working days</p>

                  <p className="font-display !text-2xl !font-extrabold text-success">
                    {workingDays}
                  </p>
                </div>

                <div className="flex flex-col gap-1">
                  <p className="text-xs text-muted">Days off</p>

                  <p className="font-display !text-2xl !font-extrabold text-ink">
                    {7 - workingDays}
                  </p>
                </div>
              </div>

              {/* Weekly schedule */}
              <div className="flex flex-col gap-3">
                {schedules.map((record) =>
                  editingDay === record.dayOfWeek ? (
                    <ScheduleEditor
                      key={`edit-${staffId}-${record.dayOfWeek}`}
                      record={record}
                      busy={busy}
                      error={actionError}
                      onSave={handleSave}
                      onCancel={closeEditor}
                    />
                  ) : (
                    <ScheduleRow
                      key={record.dayOfWeek}
                      record={record}
                      disabled={busy || editingDay !== null}
                      onEdit={(dayOfWeek) => {
                        setActionError("");
                        setEditingDay(dayOfWeek);
                      }}
                    />
                  ),
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Scheduling rules */}
      <div className="flex items-start gap-3 rounded-xl bg-brand-soft p-4">
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-brand">Availability rules</p>

          <p className="text-xs leading-5 text-muted">
            All working hours use IST. Actual booking availability also depends
            on salon operating hours, holidays, staff leaves, assigned
            treatments and existing appointments.
          </p>
        </div>
      </div>
    </section>
  );
}
