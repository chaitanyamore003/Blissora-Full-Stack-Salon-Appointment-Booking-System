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

const TIMEZONE = "Asia/Kolkata";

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

// Convert a backend ISO datetime to an IST datetime-local value.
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

// Interpret datetime-local values explicitly as IST,
// regardless of the browser's timezone.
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
// CREATE AND EDIT LEAVE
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
        flex flex-col gap-4 rounded-xl border
        border-brand-accent/50 bg-brand-soft/40 p-4
      "
    >
      <h3 className="font-display !text-lg !font-extrabold text-ink">
        {editing ? "Edit staff leave" : "Add staff leave"}
      </h3>

      <p className="text-sm leading-6 text-muted">
        Configure an absence for{" "}
        <strong className="text-ink">{staffName}</strong>.
      </p>

      <fieldset disabled={busy} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-2">
            <span className="text-xs font-semibold text-ink">
              Leave starts (IST) *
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
            <span className="text-xs font-semibold text-ink">
              Leave ends (IST) *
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

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Leave reason (optional)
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
            className={`${FIELD} resize-y`}
          />

          <span className="self-end text-xs text-muted">
            {reason.length}/255
          </span>
        </label>
      </fieldset>

      <ErrorNotice message={validationError || error} />

      <div className="rounded-xl bg-surface p-3 text-xs leading-5 text-muted">
        Leave periods affect the selected professional's booking availability.
        Review existing appointments separately before changing a leave period.
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={PRIMARY}>
          <BrandIcon name="check" size={17} />

          {busy ? "Saving leave..." : editing ? "Save changes" : "Add leave"}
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
// LEAVE CARD
// ============================================================

function LeaveCard({ leave, disabled, onEdit, onDelete }) {
  const now = Date.now();

  const start = Date.parse(leave.startDateTime);
  const end = Date.parse(leave.endDateTime);

  const status =
    end <= now
      ? {
          label: "Past",
          color: "bg-canvas text-muted",
        }
      : start <= now
        ? {
            label: "In progress",
            color: "bg-warning-soft text-warning",
          }
        : {
            label: "Upcoming",
            color: "bg-brand-soft text-brand",
          };

  return (
    <article
      className="
      flex flex-col gap-4 rounded-xl
      border border-line bg-surface p-4
    "
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="!text-sm !font-bold text-ink">
          {leave.reason || "Staff leave"}
        </h3>

        <span
          className={`
            rounded-full px-3 py-1.5 text-xs
            font-semibold ${status.color}
          `}
        >
          {status.label}
        </span>
      </div>

      <dl className="flex flex-col gap-3 rounded-xl bg-canvas p-3">
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted">Starts</dt>

          <dd className="text-sm font-semibold text-ink">
            {formatDateTime(leave.startDateTime)}
          </dd>
        </div>

        <div className="flex flex-col gap-1 border-t border-line pt-3">
          <dt className="text-xs text-muted">Ends</dt>

          <dd className="text-sm font-semibold text-ink">
            {formatDateTime(leave.endDateTime)}
          </dd>
        </div>
      </dl>

      <p className="text-xs text-muted">Leave #{leave.id} · IST</p>

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onEdit(leave)}
          className={SECONDARY}
        >
          Edit leave
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onDelete(leave)}
          className={`${SECONDARY} !text-danger`}
        >
          Remove
        </button>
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
      flex flex-col gap-4 rounded-xl
      border border-danger/20 bg-danger-soft p-4
    "
    >
      <h3 className="font-display !text-lg !font-extrabold text-danger">
        Remove staff leave?
      </h3>

      <p className="text-sm leading-6 text-ink">
        Remove the leave period from{" "}
        <strong>{formatDateTime(leave.startDateTime)}</strong> to{" "}
        <strong>{formatDateTime(leave.endDateTime)}</strong>?
      </p>

      <p className="text-xs leading-5 text-muted">
        The professional's availability will be recalculated according to their
        regular working schedule and existing appointments.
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
          Keep leave
        </button>
      </div>
    </section>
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

  // Load professionals across available catalog pages.
  useEffect(() => {
    const controller = new AbortController();

    async function loadStaff() {
      try {
        const records = new Map();

        let nextPage = 1;
        let pages = 1;

        do {
          const data = await getAdminStaff(
            { page: nextPage, limit: 50 },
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

  // Load leave records for the selected staff profile.
  useEffect(() => {
    if (!staffId) return;

    const controller = new AbortController();

    async function loadLeaves() {
      try {
        const data = await getAdminStaffLeaves(
          staffId,
          { page, limit: PAGE_SIZE },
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
      panelRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [panel]);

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

  function refresh() {
    if (actionLock.current) return;

    closePanel();
    setAttempt((value) => value + 1);
  }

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
    if (panel?.type !== "delete" || !panel.leave) return;

    return performAction(
      () => deleteAdminStaffLeave(staffId, panel.leave.id),
      "Staff leave removed.",
      true,
    );
  }

  return (
    <section aria-labelledby="staff-leaves-title" className={CARD}>
      {/* Panel heading */}
      <header className="flex flex-col gap-2">
        <h2
          id="staff-leaves-title"
          className="font-display !text-xl !font-extrabold text-ink"
        >
          Staff leave management
        </h2>

        <p className="max-w-lg text-sm leading-6 text-muted">
          Manage professional absences, personal leave and temporary
          unavailability.
        </p>
      </header>

      {/* Professional selector */}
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
        <p className="rounded-xl bg-canvas p-5 text-sm text-muted">
          Create a staff profile before configuring leave.
        </p>
      ) : (
        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Select professional
          </span>

          <select
            value={staffId}
            disabled={busy || Boolean(panel)}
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

      {selectedStaff && (
        <>
          <div
            className="
            flex flex-wrap items-center justify-between gap-3
            rounded-xl border border-line bg-canvas p-4
          "
          >
            <div className="flex flex-col gap-1">
              <p className="text-sm font-bold text-ink">
                {selectedStaff.user?.name || "Selected professional"}
              </p>

              <p className="text-xs text-muted">
                Staff profile #{selectedStaff.id}
              </p>
            </div>

            <button
              type="button"
              disabled={busy || Boolean(panel)}
              onClick={() => openPanel("create")}
              className={PRIMARY}
            >
              <span aria-hidden="true">+</span>
              Add leave
            </button>
          </div>

          {/* Management form */}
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

          {/* Listing summary */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted">
              {!current
                ? "Loading leaves..."
                : current.error
                  ? "Leaves unavailable"
                  : current.pagination?.total != null
                    ? `${current.pagination.total} leave records`
                    : `${leaves.length} leave records loaded`}
            </p>

            <button
              type="button"
              disabled={!current || busy || Boolean(panel)}
              onClick={refresh}
              className={SECONDARY}
            >
              Refresh
            </button>
          </div>

          {/* Leave records */}
          {!current ? (
            <div
              role="status"
              aria-label="Loading staff leaves"
              className="
                grid animate-pulse gap-3 sm:grid-cols-2
                motion-reduce:animate-none
              "
            >
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="h-36 rounded-xl bg-brand-soft" />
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
          ) : leaves.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {leaves.map((leave) => (
                <LeaveCard
                  key={leave.id}
                  leave={leave}
                  disabled={busy || Boolean(panel)}
                  onEdit={(record) => openPanel("edit", record)}
                  onDelete={(record) => openPanel("delete", record)}
                />
              ))}
            </div>
          ) : (
            <div
              className="
              flex flex-col items-center gap-3 rounded-xl
              border border-dashed border-line
              bg-canvas p-8 text-center
            "
            >
              <span
                className="
                flex h-14 w-14 items-center justify-center
                rounded-2xl bg-brand-soft text-brand
              "
              >
                <BrandIcon name="user" size={25} />
              </span>

              <h3 className="font-display !text-lg !font-extrabold text-ink">
                No leave records found
              </h3>

              <p className="text-sm leading-6 text-muted">
                {page > 1
                  ? "No leave records were returned for this page."
                  : "Add a leave period to manage this professional's availability."}
              </p>

              <button
                type="button"
                disabled={busy || Boolean(panel)}
                onClick={() => (page > 1 ? setPage(1) : openPanel("create"))}
                className={PRIMARY}
              >
                {page > 1 ? "View first page" : "Add leave"}
              </button>
            </div>
          )}

          {/* Pagination */}
          {current && !current.error && (page > 1 || totalPages > 1) && (
            <nav
              aria-label="Staff leave pagination"
              className="
                  flex flex-wrap items-center justify-between
                  gap-3 border-t border-line pt-4
                "
            >
              <button
                type="button"
                disabled={busy || Boolean(panel) || page <= 1}
                onClick={() => setPage((value) => value - 1)}
                className={SECONDARY}
              >
                Previous
              </button>

              <span className="text-sm text-muted">
                Page {page}
                {totalPages !== null && ` of ${totalPages}`}
              </span>

              <button
                type="button"
                disabled={
                  busy ||
                  Boolean(panel) ||
                  totalPages === null ||
                  page >= totalPages
                }
                onClick={() => setPage((value) => value + 1)}
                className={SECONDARY}
              >
                Next
                <BrandIcon name="arrow" size={16} />
              </button>
            </nav>
          )}
        </>
      )}

      {/* Scheduling information */}
      <div className="flex items-start gap-3 rounded-xl bg-brand-soft p-4">
        <span className="shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-brand">Staff availability</p>

          <p className="text-xs leading-5 text-muted">
            Leave periods use Indian Standard Time (IST). They affect individual
            professionals rather than closing the entire salon. The backend
            determines final booking availability.
          </p>
        </div>
      </div>
    </section>
  );
}
