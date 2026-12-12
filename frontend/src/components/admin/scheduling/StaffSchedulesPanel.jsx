import { useEffect, useRef, useState } from "react";

import { getAdminStaff } from "../../../api/admin.api";

import {
  getAdminStaffSchedules,
  updateStaffSchedule,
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

// ============================================================
// PROFESSIONAL SELECTOR
// ============================================================

function ProfessionalSelector({ staff, staffId, disabled, onChange }) {
  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4 sm:p-5
      "
    >
      <div className="flex items-start gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center rounded-xl
            bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="user" size={22} />
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-display !text-base !font-bold !text-ink">
            Select professional
          </h3>

          <p className="text-xs leading-5 text-muted">
            Choose the staff member whose weekly working schedule you want to
            manage.
          </p>
        </div>
      </div>

      <div className="relative min-w-0">
        <select
          aria-label="Select professional"
          value={staffId}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className={`
            ${FIELD}
            appearance-none pr-10
            [&>option]:bg-surface
            [&>option]:text-ink
          `}
        >
          <option value="">Choose a professional</option>

          {staff.map((member) => (
            <option key={member.id} value={String(member.id)}>
              {member.user?.name || "Unnamed professional"}
              {` — Staff #${member.id}`}
              {member.isActive === false ? " (Inactive)" : ""}
            </option>
          ))}
        </select>

        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute
            inset-y-0 right-4 flex items-center
            text-muted
          "
        >
          <BrandIcon name="down" size={17} />
        </span>
      </div>
    </div>
  );
}

// ============================================================
// SELECTED PROFESSIONAL
// ============================================================

function SelectedProfessional({ staff, disabled, onRefresh }) {
  const name = staff.user?.name || "Selected professional";

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "S";

  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-4
        rounded-card border border-line
        bg-surface p-4 sm:p-5
      "
    >
      <div className="flex min-w-0 items-center gap-4">
        <div
          aria-hidden="true"
          className="
            flex h-14 w-14 shrink-0
            items-center justify-center
            rounded-xl bg-brand text-brand-on
            text-lg font-extrabold
          "
        >
          {initials}
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h3
            className="
              break-words font-display !text-base
              !font-bold !text-ink
            "
          >
            {name}
          </h3>

          <span className="text-xs text-muted">Staff profile #{staff.id}</span>

          <span
            className={`
              self-start rounded-full px-2.5 py-1
              text-[11px] font-semibold
              ${
                staff.isActive === false
                  ? "bg-secondary text-muted"
                  : "bg-success-soft text-success"
              }
            `}
          >
            {staff.isActive === false ? "Inactive" : "Professional"}
          </span>
        </div>
      </div>

      <Button
        variant="secondary"
        disabled={disabled}
        onClick={onRefresh}
        className="w-full sm:w-auto"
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
    </div>
  );
}

// ============================================================
// WEEKLY SUMMARY
// ============================================================

function WeeklySummary({ schedules }) {
  const workingDays = schedules.filter((record) => record.isWorking).length;

  const daysOff = 7 - workingDays;

  return (
    <div
      className="
        flex min-w-0 flex-col gap-5
        rounded-card border border-line
        bg-canvas p-4 sm:p-5
      "
    >
      {/* Summary cards */}

      <div className="grid grid-cols-2 gap-3">
        <div
          className="
            flex min-w-0 flex-col gap-3
            rounded-xl border border-line
            bg-surface p-4
          "
        >
          <div
            className="
              flex h-9 w-9 items-center
              justify-center rounded-lg
              bg-success-soft text-success
            "
          >
            <BrandIcon name="calendar" size={19} />
          </div>

          <span className="text-xs font-medium text-muted">Working days</span>

          <span
            className="
              font-display text-3xl font-extrabold
              tracking-tight text-success
            "
          >
            {workingDays}

            <span className="ml-1 text-sm font-medium text-muted">/ 7</span>
          </span>
        </div>

        <div
          className="
            flex min-w-0 flex-col gap-3
            rounded-xl border border-line
            bg-surface p-4
          "
        >
          <div
            className="
              flex h-9 w-9 items-center
              justify-center rounded-lg
              bg-secondary text-muted
            "
          >
            <BrandIcon name="clock" size={19} />
          </div>

          <span className="text-xs font-medium text-muted">Days off</span>

          <span
            className="
              font-display text-3xl font-extrabold
              tracking-tight text-ink
            "
          >
            {daysOff}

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

        <ul
          className="grid grid-cols-7 gap-1.5 sm:gap-2"
          aria-label="Weekly working schedule"
        >
          {schedules.map((record) => {
            const day = WEEKDAYS[record.dayOfWeek - 1];

            const status = record.isWorking ? "Working" : "Day off";

            return (
              <li
                key={record.dayOfWeek}
                title={`${day}: ${status}`}
                className={`
                  flex min-w-0 flex-col items-center
                  gap-2 rounded-lg border py-3
                  ${
                    record.isWorking
                      ? "border-success/20 bg-success-soft text-success"
                      : "border-line bg-secondary text-muted"
                  }
                `}
              >
                <span
                  aria-hidden="true"
                  className="text-[10px] font-bold sm:text-xs"
                >
                  {day.slice(0, 3)}
                </span>

                <BrandIcon
                  name={record.isWorking ? "check" : "close"}
                  size={15}
                />

                <span className="sr-only">
                  {day}: {status}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// ============================================================
// WORKING DAY TOGGLE
// ============================================================

function WorkingDayToggle({ checked, disabled, onChange }) {
  return (
    <label
      className={`
        flex min-w-0 items-center justify-between
        gap-4 rounded-xl border p-4
        transition-colors duration-200
        motion-reduce:transition-none
        ${
          checked
            ? "border-success/20 bg-success-soft"
            : "border-line bg-surface"
        }
        ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
      `}
    >
      <span className="flex min-w-0 items-start gap-3">
        <span
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center rounded-xl
            ${checked ? "bg-surface text-success" : "bg-secondary text-muted"}
          `}
        >
          <BrandIcon name={checked ? "calendar" : "clock"} size={20} />
        </span>

        <span className="flex min-w-0 flex-col gap-1">
          <span
            className={`
              text-sm font-semibold
              ${checked ? "text-success" : "text-ink"}
            `}
          >
            Working day
          </span>

          <span className="text-xs leading-5 text-muted">
            Allow this professional to receive bookings during the configured
            working hours.
          </span>
        </span>
      </span>

      {/* Accessible switch */}

      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
          aria-label="Working day"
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
              absolute left-1 top-1
              h-5 w-5 rounded-full shadow-sm
              transition-transform duration-200
              motion-reduce:transition-none
              ${checked ? "translate-x-5 bg-black" : "translate-x-0 bg-white"}
            `}
          />
        </span>
      </span>
    </label>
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

  const weekday = WEEKDAYS[record.dayOfWeek - 1];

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
        flex min-w-0 flex-col gap-5
        rounded-card border border-line-strong
        bg-canvas p-4 sm:p-5
      "
    >
      {/* Editor heading */}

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
            Edit {weekday} schedule
          </h3>

          <p className="text-sm leading-6 text-muted">
            Configure the professional's working hours or mark this weekday as a
            day off.
          </p>
        </div>
      </header>

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5">
        <WorkingDayToggle
          checked={isWorking}
          disabled={busy}
          onChange={(checked) => {
            setIsWorking(checked);
            setValidationError("");
          }}
        />

        {/* Working hours */}

        {isWorking ? (
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">Start time</span>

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

            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">End time</span>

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
        ) : (
          <div
            className="
              flex items-start gap-3
              rounded-xl bg-secondary p-4
            "
          >
            <BrandIcon name="info" size={18} className="mt-0.5 text-muted" />

            <p className="text-xs leading-5 text-muted">
              This professional will not be available for bookings on {weekday}
              s.
            </p>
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

          {busy ? "Saving schedule..." : "Save schedule"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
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
    <article
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-4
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
              record.isWorking
                ? "bg-brand-soft text-brand-text"
                : "bg-secondary text-muted"
            }
          `}
        >
          <span className="text-[10px] font-bold uppercase tracking-wide">
            {weekday.slice(0, 3)}
          </span>

          <BrandIcon name={record.isWorking ? "clock" : "calendar"} size={18} />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h3
            className="
              font-display !text-base
              !font-bold !text-ink
            "
          >
            {weekday}
          </h3>

          <p className="text-xs font-medium leading-5 text-muted">
            {record.isWorking
              ? `${displayTime(record.startTime)} – ${displayTime(
                  record.endTime,
                )}`
              : "Non-working day"}
          </p>
        </div>
      </div>

      {/* Status and management action */}

      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`
            inline-flex items-center gap-1.5
            rounded-full px-3 py-1.5
            text-xs font-semibold
            ${
              record.isWorking
                ? "bg-success-soft text-success"
                : "bg-secondary text-muted"
            }
          `}
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-current"
          />

          {record.isWorking ? "Working" : "Day off"}
        </span>

        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          aria-label={`Edit ${weekday} working schedule`}
          onClick={() => onEdit(record.dayOfWeek)}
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

function ScheduleSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading weekly schedule"
      className="
        flex animate-pulse flex-col gap-4
        motion-reduce:animate-none
      "
    >
      <div
        className="
          flex flex-col gap-4
          rounded-card border border-line
          bg-canvas p-4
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

            <div className="flex min-w-0 flex-col gap-2">
              <div className="h-4 w-20 rounded bg-line" />

              <div className="h-3 w-24 rounded bg-secondary" />
            </div>
          </div>

          <div className="h-9 w-16 shrink-0 rounded-xl bg-secondary" />
        </div>
      ))}
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ noStaff = false }) {
  return (
    <div
      className="
        flex flex-col items-center gap-4
        rounded-card border border-dashed
        border-line-strong bg-canvas
        px-5 py-10 text-center
      "
    >
      <div
        className="
          flex h-14 w-14 items-center
          justify-center rounded-2xl
          bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name={noStaff ? "user" : "calendar"} size={26} />
      </div>

      <h3
        className="
          font-display !text-lg
          !font-extrabold !text-ink
        "
      >
        {noStaff
          ? "No professionals available"
          : "Select a professional to continue"}
      </h3>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {noStaff
          ? "Create a staff profile before configuring working schedules."
          : "The selected professional's weekly schedule and management options will appear here."}
      </p>
    </div>
  );
}

// ============================================================
// SCHEDULING RULES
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
        <p className="text-xs font-bold text-brand-text">Availability rules</p>

        <p className="text-xs leading-5 text-muted">
          All working hours use Indian Standard Time (IST). Actual booking
          availability also depends on salon operating hours, holidays, staff
          leaves, assigned treatments and existing appointments.
        </p>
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

  const controlsDisabled = busy || editingDay !== null;

  // ==========================================================
  // LOAD PROFESSIONALS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadStaff() {
      try {
        const records = new Map();

        let page = 1;
        let totalPages = 1;

        do {
          const data = await getAdminStaff(
            {
              page,
              limit: 50,
            },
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

  // ==========================================================
  // LOAD WEEKLY SCHEDULE
  // ==========================================================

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

  // ==========================================================
  // EDITOR CONTROLS
  // ==========================================================

  function closeEditor() {
    if (actionLock.current) return;

    setEditingDay(null);
    setActionError("");
  }

  function openEditor(dayOfWeek) {
    if (actionLock.current || editingDay !== null || !selectedStaff) {
      return;
    }

    setActionError("");
    setEditingDay(dayOfWeek);
  }

  function changeStaff(nextStaffId) {
    if (actionLock.current || editingDay !== null) {
      return;
    }

    closeEditor();

    setStaffId(nextStaffId);
    setScheduleAttempt((value) => value + 1);
  }

  function refreshSchedules() {
    if (actionLock.current || editingDay !== null) {
      return;
    }

    closeEditor();
    setScheduleAttempt((value) => value + 1);
  }

  // ==========================================================
  // SAVE WEEKDAY SCHEDULE
  // ==========================================================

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

      // Reload authoritative schedule from the backend.

      setScheduleAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save working schedule."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section aria-labelledby="staff-schedules-title" className={CARD}>
      {/* Panel heading */}

      <header className="flex min-w-0 flex-col gap-2">
        <span
          className="
            text-[10px] font-bold uppercase
            tracking-[0.14em] text-brand-text
          "
        >
          SALON SCHEDULING
        </span>

        <h2
          id="staff-schedules-title"
          className="
            font-display !text-2xl
            !font-extrabold !tracking-tight !text-ink
          "
        >
          Staff working schedules
          <span className="text-brand">.</span>
        </h2>

        <p className="max-w-lg text-sm leading-6 text-muted">
          Configure weekly working hours and days off for individual salon
          professionals.
        </p>
      </header>

      {/* Professional selection */}

      {!currentStaff ? (
        <div
          role="status"
          aria-label="Loading professionals"
          className="
            flex animate-pulse flex-col gap-4
            rounded-card border border-line
            bg-canvas p-5
            motion-reduce:animate-none
          "
        >
          <div className="h-5 w-40 rounded-lg bg-line" />

          <div className="h-12 rounded-xl bg-secondary" />
        </div>
      ) : currentStaff.error ? (
        <>
          <FormError message={currentStaff.error} />

          <Button
            variant="secondary"
            onClick={() => setStaffAttempt((value) => value + 1)}
            className="self-start"
          >
            Try again
          </Button>
        </>
      ) : !staff.length ? (
        <EmptyState noStaff />
      ) : (
        <ProfessionalSelector
          staff={staff}
          staffId={staffId}
          disabled={controlsDisabled}
          onChange={changeStaff}
        />
      )}

      {/* No professional selected */}

      {staff.length > 0 && !selectedStaff && <EmptyState />}

      {/* Selected professional */}

      {selectedStaff && (
        <>
          <SelectedProfessional
            staff={selectedStaff}
            disabled={controlsDisabled || !currentSchedule}
            onRefresh={refreshSchedules}
          />

          {/* Weekly schedule states */}

          {!currentSchedule ? (
            <ScheduleSkeleton />
          ) : currentSchedule.error ? (
            <>
              <FormError message={currentSchedule.error} />

              <Button
                variant="secondary"
                onClick={refreshSchedules}
                className="self-start"
              >
                Try again
              </Button>
            </>
          ) : (
            <>
              {/* Weekly overview */}

              <WeeklySummary schedules={schedules} />

              {/* Weekly schedule heading */}

              <div className="flex flex-wrap items-center justify-between gap-3">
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

              {/* Weekday records */}

              <div className="flex min-w-0 flex-col gap-3">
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
                      disabled={controlsDisabled}
                      onEdit={openEditor}
                    />
                  ),
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Scheduling information */}

      <SchedulingNotice />
    </section>
  );
}
