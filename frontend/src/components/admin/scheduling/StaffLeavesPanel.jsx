import { useEffect, useRef, useState } from "react";

import { getAdminStaff } from "../../../api/admin.api";

import {
  getAdminStaffLeaves,
  createAdminStaffLeave,
  updateAdminStaffLeave,
  deleteAdminStaffLeave,
} from "../../../api/scheduling.api";

import { getErrorInfo } from "../../../api/client.api";
import { useToast } from "../../../context/ToastContext";

import BrandIcon from "../../brand/BrandIcon";
import Button from "../../shared/Button";
import FormError from "../../auth/FormError";

const PAGE_SIZE = 10;
const TIMEZONE = "Asia/Kolkata";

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
// DATE AND TIME FORMATTERS
// ============================================================

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: TIMEZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const inputFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

// ============================================================
// HELPERS
// ============================================================

function formatDateTime(value) {
  const date = new Date(value);

  return Number.isFinite(date.getTime()) ? dateTimeFormatter.format(date) : "—";
}

// Convert backend ISO datetime to IST datetime-local.

function toInputDateTime(value) {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return "";

  const parts = Object.fromEntries(
    inputFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );

  return (
    `${parts.year}-${parts.month}-${parts.day}` +
    `T${parts.hour}:${parts.minute}:${parts.second}`
  );
}

// Interpret datetime-local values explicitly as IST.

function toISOString(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) {
    return null;
  }

  const normalized = value.length === 16 ? `${value}:00` : value;

  const date = new Date(`${normalized}+05:30`);

  if (
    !Number.isFinite(date.getTime()) ||
    toInputDateTime(date) !== normalized
  ) {
    return null;
  }

  return date.toISOString();
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function getTotalPages(pagination, limit = PAGE_SIZE) {
  const pages = Number(pagination?.totalPages);

  if (Number.isSafeInteger(pages) && pages > 0) {
    return pages;
  }

  if (pagination?.total != null) {
    const total = Number(pagination.total);
    const pageSize = Number(pagination.limit) || limit;

    if (Number.isFinite(total) && total >= 0) {
      return Math.max(1, Math.ceil(total / pageSize));
    }
  }

  return null;
}

function getLeaveStatus(leave) {
  const now = Date.now();

  const start = Date.parse(leave.startDateTime);
  const end = Date.parse(leave.endDateTime);

  if (end <= now) {
    return {
      label: "Past",
      color: "bg-secondary text-muted",
    };
  }

  if (start <= now) {
    return {
      label: "In progress",
      color: "bg-warning-soft text-warning",
    };
  }

  return {
    label: "Upcoming",
    color: "bg-brand-soft text-brand-text",
  };
}

// ============================================================
// INFORMATION NOTICE
// ============================================================

function InformationNotice({ title, children }) {
  return (
    <div
      className="
        flex items-start gap-3 rounded-xl
        border border-brand/10 bg-brand-soft p-4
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
            Choose the staff member whose leave periods you want to manage.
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

function SelectedProfessional({ staff, disabled, onAdd }) {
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

      <Button disabled={disabled} onClick={onAdd} className="w-full sm:w-auto">
        <BrandIcon name="plus" size={18} />
        Add leave
      </Button>
    </div>
  );
}

// ============================================================
// CREATE / EDIT LEAVE
// ============================================================

function LeaveForm({ leave, staffName, busy, error, onSave, onCancel }) {
  const editing = Boolean(leave);

  const [start, setStart] = useState(
    leave ? toInputDateTime(leave.startDateTime) : "",
  );

  const [end, setEnd] = useState(
    leave ? toInputDateTime(leave.endDateTime) : "",
  );

  const [reason, setReason] = useState(leave?.reason ?? "");

  const [validationError, setValidationError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    const startDateTime = toISOString(start);
    const endDateTime = toISOString(end);

    if (!startDateTime || !endDateTime) {
      setValidationError("Enter valid start and end dates and times.");

      return;
    }

    if (Date.parse(startDateTime) >= Date.parse(endDateTime)) {
      setValidationError("The leave end must be later than its start.");

      return;
    }

    if (reason.trim().length > 255) {
      setValidationError("The reason cannot exceed 255 characters.");

      return;
    }

    setValidationError("");

    void onSave({
      startDateTime,
      endDateTime,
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
            {editing ? "Edit staff leave" : "Add staff leave"}
          </h3>

          <p className="text-sm leading-6 text-muted">
            Configure an absence for{" "}
            <strong className="text-ink">{staffName}</strong>.
          </p>
        </div>
      </header>

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5">
        {/* Leave period */}

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-ink">Leave period</span>

          <span
            className="
              inline-flex items-center gap-1.5
              rounded-full bg-secondary
              px-3 py-1.5 text-xs font-medium text-muted
            "
          >
            <BrandIcon name="clock" size={14} />
            IST
          </span>
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              Leave starts
              <span className="ml-1 text-brand-text">*</span>
            </span>

            <input
              type="datetime-local"
              required
              step="1"
              value={start}
              onChange={(event) => {
                setStart(event.target.value);
                setValidationError("");
              }}
              className={FIELD}
            />
          </label>

          <label className="flex min-w-0 flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              Leave ends
              <span className="ml-1 text-brand-text">*</span>
            </span>

            <input
              type="datetime-local"
              required
              step="1"
              min={start || undefined}
              value={end}
              onChange={(event) => {
                setEnd(event.target.value);
                setValidationError("");
              }}
              className={FIELD}
            />
          </label>
        </div>

        {/* Leave reason */}

        <label className="flex min-w-0 flex-col gap-2">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Leave reason</span>

            <span className="text-xs text-muted">Optional</span>
          </span>

          <textarea
            rows={4}
            maxLength={255}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setValidationError("");
            }}
            placeholder="Annual leave, personal leave or other absence..."
            className={`${FIELD} resize-y leading-6`}
          />

          <span className="self-end text-xs tabular-nums text-muted">
            {reason.length} / 255
          </span>
        </label>
      </fieldset>

      <FormError message={validationError || error} />

      <InformationNotice title="Appointment availability">
        Leave periods affect the selected professional's booking availability.
        Review existing appointments separately before changing a leave period.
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

          {busy ? "Saving leave..." : editing ? "Save changes" : "Add leave"}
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
// LEAVE CARD
// ============================================================

function LeaveCard({ leave, disabled, onEdit, onDelete }) {
  const status = getLeaveStatus(leave);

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
      {/* Leave heading */}

      <div className="flex min-w-0 items-start gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="calendar" size={21} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h3
            className="
              break-words font-display !text-base
              !font-bold !text-ink
            "
          >
            {leave.reason || "Staff leave"}
          </h3>

          <span
            className={`
              inline-flex self-start items-center gap-1.5
              rounded-full px-2.5 py-1
              text-[11px] font-semibold
              ${status.color}
            `}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-current"
            />

            {status.label}
          </span>
        </div>
      </div>

      {/* Leave timeline */}

      <dl
        className="
          flex min-w-0 flex-col gap-4
          rounded-xl border border-line
          bg-surface p-4
        "
      >
        <div className="flex items-start gap-3">
          <div
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-lg bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="calendar" size={16} />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-xs font-medium text-muted">Leave starts</dt>

            <dd className="break-words text-sm font-semibold text-ink">
              {formatDateTime(leave.startDateTime)}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-3 border-t border-line pt-4">
          <div
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-lg bg-secondary text-muted
            "
          >
            <BrandIcon name="clock" size={16} />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-xs font-medium text-muted">Leave ends</dt>

            <dd className="break-words text-sm font-semibold text-ink">
              {formatDateTime(leave.endDateTime)}
            </dd>
          </div>
        </div>
      </dl>

      {/* Record information */}

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs tabular-nums text-muted">
          Leave #{leave.id}
        </span>

        <span className="text-xs font-medium text-muted">IST</span>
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
          onClick={() => onEdit(leave)}
        >
          Edit leave
        </Button>

        <Button
          variant="danger"
          size="sm"
          disabled={disabled}
          onClick={() => onDelete(leave)}
        >
          Remove
        </Button>
      </div>
    </article>
  );
}

// ============================================================
// DELETE CONFIRMATION
// ============================================================

function DeleteConfirmation({ leave, busy, error, onConfirm, onCancel }) {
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
            Remove staff leave?
          </h3>

          <p className="text-sm leading-6 text-ink">
            Remove the leave period from{" "}
            <strong>{formatDateTime(leave.startDateTime)}</strong> to{" "}
            <strong>{formatDateTime(leave.endDateTime)}</strong>?
          </p>

          <p className="text-xs leading-5 text-muted">
            The professional's availability will be recalculated according to
            their regular working schedule and existing appointments.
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
          Keep leave
        </Button>
      </div>
    </section>
  );
}

// ============================================================
// LOADING STATE
// ============================================================

function LeaveSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading staff leaves"
      className="
        grid animate-pulse gap-4
        sm:grid-cols-2 motion-reduce:animate-none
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
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-secondary" />

            <div className="flex flex-1 flex-col gap-3">
              <div className="h-5 w-3/4 rounded-lg bg-line" />

              <div className="h-5 w-24 rounded-full bg-brand-soft" />
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl bg-surface p-4">
            <div className="h-3 w-20 rounded bg-secondary" />

            <div className="h-4 w-3/4 rounded bg-line" />

            <div className="h-3 w-20 rounded bg-secondary" />

            <div className="h-4 w-3/4 rounded bg-line" />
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

function LeaveEmptyState({ page, disabled, onAction }) {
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
          flex h-16 w-16 items-center justify-center
          rounded-2xl bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name="calendar" size={28} />
      </div>

      <h3
        className="
          font-display !text-xl
          !font-extrabold !text-ink
        "
      >
        No leave records found
      </h3>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {page > 1
          ? "No leave records were returned for this page."
          : "Add a leave period to manage this professional's availability."}
      </p>

      <Button disabled={disabled} onClick={onAction}>
        {page === 1 && <BrandIcon name="plus" size={17} />}

        {page > 1 ? "View first page" : "Add leave"}
      </Button>
    </div>
  );
}

// ============================================================
// MAIN STAFF LEAVES PANEL
// ============================================================

export default function StaffLeavesPanel() {
  const { showToast } = useToast();

  const [staffResult, setStaffResult] = useState(null);
  const [staffAttempt, setStaffAttempt] = useState(0);

  const [staffId, setStaffId] = useState("");
  const [page, setPage] = useState(1);

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const panelRef = useRef(null);

  const currentStaff =
    staffResult?.attempt === staffAttempt ? staffResult : null;

  const staff = currentStaff?.staff || [];

  const selectedStaff = staff.find((member) => String(member.id) === staffId);

  const requestKey = JSON.stringify([staffId, page, attempt]);

  const current = result?.key === requestKey ? result : null;

  const leaves = current?.leaves || [];

  const totalPages = getTotalPages(current?.pagination);

  const controlsDisabled = busy || Boolean(panel);

  // ==========================================================
  // LOAD PROFESSIONALS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadStaff() {
      try {
        const records = new Map();

        let nextPage = 1;
        let pages = 1;

        do {
          const data = await getAdminStaff(
            {
              page: nextPage,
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

          pages = getTotalPages(data?.pagination, 50) ?? 1;

          nextPage += 1;
        } while (nextPage <= pages);

        setStaffResult({
          attempt: staffAttempt,
          staff: [...records.values()].sort((a, b) =>
            (a.user?.name || "").localeCompare(b.user?.name || ""),
          ),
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
  // LOAD STAFF LEAVES
  // ==========================================================

  useEffect(() => {
    if (!staffId) return;

    const controller = new AbortController();

    async function loadLeaves() {
      try {
        const data = await getAdminStaffLeaves(
          staffId,
          {
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.leaves;

        if (
          !Array.isArray(records) ||
          (data?.staffId != null && String(data.staffId) !== staffId) ||
          records.some(
            (leave) =>
              leave.id == null ||
              !Number.isFinite(Date.parse(leave.startDateTime)) ||
              !Number.isFinite(Date.parse(leave.endDateTime)) ||
              Date.parse(leave.startDateTime) >= Date.parse(leave.endDateTime),
          )
        ) {
          throw new Error("Unexpected staff leave response.");
        }

        setResult({
          key: requestKey,
          leaves: records,
          pagination: data?.pagination,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error: errorMessage(error, "Unable to load staff leaves."),
        });
      }
    }

    void loadLeaves();

    return () => controller.abort();
  }, [staffId, page, requestKey]);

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

  function closePanel() {
    if (actionLock.current) return;

    setPanel(null);
    setActionError("");
  }

  function openPanel(type, leave = null) {
    if (actionLock.current || !selectedStaff) return;

    setActionError("");
    setPanel({ type, leave });
  }

  function changeStaff(nextStaffId) {
    if (actionLock.current || panel) return;

    closePanel();

    setStaffId(nextStaffId);
    setPage(1);
    setAttempt((value) => value + 1);
  }

  function changePage(nextPage) {
    if (actionLock.current || panel || nextPage < 1) {
      return;
    }

    setPage(nextPage);
  }

  function refresh() {
    if (actionLock.current) return;

    closePanel();
    setAttempt((value) => value + 1);
  }

  // ==========================================================
  // LEAVE MUTATIONS
  // ==========================================================

  async function performAction(action, message, deleting = false) {
    if (actionLock.current || !selectedStaff) return;

    actionLock.current = true;

    setBusy(true);
    setActionError("");

    try {
      await action();

      showToast(message, "success");

      setPanel(null);

      if (deleting && leaves.length === 1 && page > 1) {
        setPage((value) => value - 1);
      }

      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save leave changes."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  function handleSave(payload) {
    if (panel?.type === "create") {
      return performAction(
        () => createAdminStaffLeave(staffId, payload),
        "Staff leave added.",
      );
    }

    if (panel?.type === "edit") {
      return performAction(
        () => updateAdminStaffLeave(staffId, panel.leave.id, payload),
        "Staff leave updated.",
      );
    }
  }

  function handleDelete() {
    if (panel?.type !== "delete" || !panel.leave) {
      return;
    }

    return performAction(
      () => deleteAdminStaffLeave(staffId, panel.leave.id),
      "Staff leave removed.",
      true,
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section aria-labelledby="staff-leaves-title" className={CARD}>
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
          id="staff-leaves-title"
          className="
            font-display !text-2xl
            !font-extrabold !tracking-tight !text-ink
          "
        >
          Staff leave management
          <span className="text-brand">.</span>
        </h2>

        <p className="max-w-lg text-sm leading-6 text-muted">
          Manage professional absences, personal leave and temporary
          unavailability.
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
        <div
          className="
            flex flex-col items-center gap-4
            rounded-card border border-dashed
            border-line-strong bg-canvas
            p-8 text-center
          "
        >
          <div
            className="
              flex h-14 w-14 items-center
              justify-center rounded-2xl
              bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="user" size={25} />
          </div>

          <h3 className="font-display !text-lg !font-bold !text-ink">
            No professionals available
          </h3>

          <p className="text-sm leading-6 text-muted">
            Create a staff profile before configuring leave.
          </p>
        </div>
      ) : (
        <ProfessionalSelector
          staff={staff}
          staffId={staffId}
          disabled={controlsDisabled}
          onChange={changeStaff}
        />
      )}

      {/* No professional selected */}

      {staff.length > 0 && !selectedStaff && (
        <div
          className="
            flex flex-col items-center gap-3
            rounded-card border border-dashed
            border-line bg-canvas
            px-5 py-10 text-center
          "
        >
          <BrandIcon name="calendar" size={30} className="text-muted" />

          <h3 className="font-display !text-base !font-bold !text-ink">
            Select a professional to continue
          </h3>

          <p className="max-w-xs text-sm leading-6 text-muted">
            Leave records and management options will appear here after
            selecting a staff member.
          </p>
        </div>
      )}

      {/* Selected professional */}

      {selectedStaff && (
        <>
          <SelectedProfessional
            staff={selectedStaff}
            disabled={controlsDisabled}
            onAdd={() => openPanel("create")}
          />

          {/* Create, edit and remove forms */}

          {panel && (
            <div ref={panelRef} className="scroll-mt-28">
              {panel.type === "delete" ? (
                <DeleteConfirmation
                  leave={panel.leave}
                  busy={busy}
                  error={actionError}
                  onConfirm={handleDelete}
                  onCancel={closePanel}
                />
              ) : (
                <LeaveForm
                  key={panel.leave?.id ?? "create"}
                  leave={panel.leave}
                  staffName={
                    selectedStaff.user?.name || "Selected professional"
                  }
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
              flex flex-wrap items-center
              justify-between gap-3
              rounded-xl border border-line
              bg-secondary px-4 py-3
            "
          >
            <div className="flex items-center gap-3">
              <BrandIcon name="calendar" size={19} className="text-muted" />

              <p role="status" className="text-sm text-muted">
                {!current
                  ? "Loading leaves..."
                  : current.error
                    ? "Leaves unavailable"
                    : current.pagination?.total != null
                      ? `${current.pagination.total} leave records`
                      : `${leaves.length} leave records loaded`}
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              disabled={!current || controlsDisabled}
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

          {/* Leave records */}

          {!current ? (
            <LeaveSkeleton />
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
          ) : leaves.length ? (
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              {leaves.map((leave) => (
                <LeaveCard
                  key={leave.id}
                  leave={leave}
                  disabled={controlsDisabled}
                  onEdit={(record) => openPanel("edit", record)}
                  onDelete={(record) => openPanel("delete", record)}
                />
              ))}
            </div>
          ) : (
            <LeaveEmptyState
              page={page}
              disabled={controlsDisabled}
              onAction={() => (page > 1 ? changePage(1) : openPanel("create"))}
            />
          )}

          {/* Pagination */}

          {current && !current.error && (page > 1 || totalPages > 1) && (
            <nav
              aria-label="Staff leave pagination"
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
                Page <strong className="text-ink">{page}</strong>
                {totalPages !== null && ` of ${totalPages}`}
              </span>

              <Button
                variant="secondary"
                size="sm"
                disabled={
                  controlsDisabled || totalPages === null || page >= totalPages
                }
                onClick={() => changePage(page + 1)}
              >
                Next
                <BrandIcon name="arrow" size={16} />
              </Button>
            </nav>
          )}
        </>
      )}

      {/* Scheduling information */}

      <InformationNotice title="Staff availability">
        Leave periods use Indian Standard Time (IST). They affect individual
        professionals rather than closing the entire salon. The backend
        determines final booking availability.
      </InformationNotice>
    </section>
  );
}
