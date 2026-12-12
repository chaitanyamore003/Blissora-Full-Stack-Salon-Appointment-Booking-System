import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  getAdminStaff,
  createAdminStaff,
  updateAdminStaff,
  updateAdminStaffServices,
  getAdminServices,
  getAdminUserById,
} from "../../api/admin.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";
import BrandIcon from "../../components/brand/BrandIcon";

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
  disabled:cursor-not-allowed disabled:opacity-50
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:opacity-50
`;

function parseInteger(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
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

function StatusBadge({ active, prefix }) {
  return (
    <span
      className={`
        inline-flex rounded-full px-3 py-1.5
        text-xs font-semibold
        ${
          active === true
            ? "bg-success-soft text-success"
            : active === false
              ? "bg-danger-soft text-danger"
              : "bg-canvas text-muted"
        }
      `}
    >
      {prefix}:{" "}
      {active === true ? "Active" : active === false ? "Inactive" : "Unknown"}
    </span>
  );
}

// ============================================================
// STAFF PROFILE FORM
// ============================================================

function StaffForm({ staff, busy, error, onSave, onCancel }) {
  const editing = Boolean(staff);

  const [userId, setUserId] = useState(String(staff?.userId ?? ""));

  const [bio, setBio] = useState(staff?.bio ?? "");

  const [experience, setExperience] = useState(
    String(staff?.experienceYears ?? 0),
  );

  const [verifiedUser, setVerifiedUser] = useState(null);
  const [checkingUser, setCheckingUser] = useState(false);
  const [validationError, setValidationError] = useState("");

  const lookupController = useRef(null);

  useEffect(() => {
    return () => lookupController.current?.abort();
  }, []);

  async function verifyUser() {
    const id = parseInteger(userId);

    if (!id) {
      setValidationError("Enter a valid existing user ID.");
      return;
    }

    lookupController.current?.abort();

    const controller = new AbortController();
    lookupController.current = controller;

    setCheckingUser(true);
    setVerifiedUser(null);
    setValidationError("");

    try {
      const data = await getAdminUserById(id, {
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      const user = data?.user || data;

      if (!user || String(user.id) !== String(id)) {
        throw new Error("Unexpected user response.");
      }

      if (!["CUSTOMER", "STAFF"].includes(user.role)) {
        throw new Error("This account is not eligible for a staff profile.");
      }

      if (user.isActive !== true) {
        throw new Error("The linked user account must be active.");
      }

      setVerifiedUser(user);
    } catch (error) {
      if (controller.signal.aborted) return;

      setValidationError(errorMessage(error, "Unable to verify this user."));
    } finally {
      if (!controller.signal.aborted) {
        setCheckingUser(false);
      }
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (busy || checkingUser) return;

    const experienceYears = parseInteger(experience);

    if (experienceYears === null) {
      setValidationError("Enter valid years of experience.");
      return;
    }

    if (
      !editing &&
      (!verifiedUser || Number(verifiedUser.id) !== Number(userId))
    ) {
      setValidationError("Verify the linked user before creating a profile.");
      return;
    }

    setValidationError("");

    void onSave({
      ...(!editing && { userId: Number(userId) }),
      experienceYears,
      ...(bio.trim() && { bio: bio.trim() }),
    });
  }

  return (
    <form onSubmit={handleSubmit} className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        {editing ? "Edit staff profile" : "Create staff profile"}
      </h2>

      <p className="text-sm leading-6 text-muted">
        {editing
          ? "Update professional information."
          : "Create a professional profile linked to an existing user account."}
      </p>

      <fieldset disabled={busy || checkingUser} className="flex flex-col gap-4">
        {!editing ? (
          <>
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-ink">
                Existing user ID *
              </span>

              <div className="flex flex-wrap gap-2">
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={userId}
                  onChange={(event) => {
                    setUserId(event.target.value);
                    setVerifiedUser(null);
                    setValidationError("");
                  }}
                  placeholder="Enter user ID"
                  className={`${FIELD} flex-1`}
                />

                <button
                  type="button"
                  onClick={verifyUser}
                  className={SECONDARY}
                >
                  {checkingUser ? "Checking..." : "Verify user"}
                </button>
              </div>
            </label>

            <p className="text-xs leading-5 text-muted">
              Find the correct account ID in{" "}
              <Link
                to="/admin/users"
                className="font-semibold !text-brand hover:underline"
              >
                User management
              </Link>
              . The backend determines account eligibility and any required
              staff role assignment.
            </p>

            {verifiedUser && (
              <div className="rounded-xl border border-line bg-brand-soft p-4">
                <p className="text-sm font-semibold text-brand">
                  {verifiedUser.name}
                </p>

                <p className="mt-1 break-all text-xs text-muted">
                  {verifiedUser.email}
                </p>

                <p className="mt-2 text-xs text-muted">
                  User #{verifiedUser.id} · {verifiedUser.role}
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl border border-line bg-canvas p-4">
            <p className="text-xs text-muted">Linked account</p>

            <p className="mt-1 text-sm font-semibold text-ink">
              {staff.user?.name || `User #${staff.userId}`}
            </p>

            <p className="mt-1 text-xs text-muted">
              User #{staff.userId} · Staff #{staff.id}
            </p>
          </div>
        )}

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Years of experience *
          </span>

          <input
            required
            type="number"
            min="0"
            step="1"
            value={experience}
            onChange={(event) => setExperience(event.target.value)}
            className={FIELD}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Professional biography
          </span>

          <textarea
            rows={5}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            placeholder="Describe experience, expertise and professional background..."
            className={`${FIELD} resize-y`}
          />
        </label>

        {editing && (
          <p className="text-xs text-muted">
            Leaving the biography blank retains the existing value.
          </p>
        )}
      </fieldset>

      <ErrorNotice message={validationError || error} />

      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <button
          type="submit"
          disabled={busy || checkingUser || (!editing && !verifiedUser)}
          className={PRIMARY}
        >
          {busy
            ? "Saving..."
            : editing
              ? "Save changes"
              : "Create staff profile"}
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
// SERVICE ASSIGNMENT
// ============================================================

function ServiceAssignment({ staff, busy, error, onSave, onCancel }) {
  const assigned = Array.isArray(staff.services) ? staff.services : null;

  const [selected, setSelected] = useState(
    () => new Set((assigned || []).map((service) => String(service.id))),
  );

  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [validationError, setValidationError] = useState("");

  const requestKey = `${page}:${attempt}`;

  const current = result?.key === requestKey ? result : null;
  const services = current?.services || [];

  useEffect(() => {
    const controller = new AbortController();

    async function loadServices() {
      try {
        const data = await getAdminServices(
          { page, limit: PAGE_SIZE },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.services;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected services response.");
        }

        const total = parseInteger(data?.pagination?.total);
        const limit = parseInteger(data?.pagination?.limit) || PAGE_SIZE;

        setResult({
          key: requestKey,
          services: records,
          totalPages:
            parseInteger(data?.pagination?.totalPages) ??
            (total !== null ? Math.ceil(total / limit) : null),
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error: errorMessage(error, "Unable to load treatments."),
        });
      }
    }

    void loadServices();

    return () => controller.abort();
  }, [page, requestKey]);

  function toggleService(id) {
    if (busy) return;

    setSelected((previous) => {
      const next = new Set(previous);
      const key = String(id);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });
  }

  function handleSave() {
    if (busy || !assigned || !current || current.error) return;

    const serviceIds = [...selected].map(Number);

    if (serviceIds.some((id) => !Number.isSafeInteger(id) || id <= 0)) {
      setValidationError("One or more service IDs are invalid.");
      return;
    }

    setValidationError("");

    void onSave({ serviceIds });
  }

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        Assign treatments
      </h2>

      <p className="text-sm leading-6 text-muted">
        Select treatments that {staff.user?.name || "this professional"} is
        qualified to provide.
      </p>

      {!assigned && (
        <ErrorNotice message="Existing service assignments are unavailable. Refresh the staff listing before making changes." />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft p-4">
        <span className="text-sm font-semibold text-brand">
          {selected.size} treatments selected
        </span>

        <span className="text-xs text-muted">
          Selections persist across pages
        </span>
      </div>

      {!!assigned?.length && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-ink">
            Previously assigned treatments
          </p>

          <div className="flex flex-wrap gap-2">
            {assigned.map((service) => (
              <button
                key={service.id}
                type="button"
                disabled={busy}
                aria-pressed={selected.has(String(service.id))}
                onClick={() => toggleService(service.id)}
                className={`
                  rounded-full border px-3 py-2 text-xs font-semibold
                  ${
                    selected.has(String(service.id))
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line text-muted"
                  }
                `}
              >
                {selected.has(String(service.id)) ? "✓ " : "+ "}
                {service.name || `Service #${service.id}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {!current ? (
        <p role="status" className="py-6 text-sm text-muted">
          Loading treatments...
        </p>
      ) : current.error ? (
        <>
          <ErrorNotice message={current.error} />

          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {services.map((service) => {
              const checked = selected.has(String(service.id));

              return (
                <label
                  key={service.id}
                  className={`
                    flex items-start gap-3 rounded-xl border p-4
                    ${
                      checked
                        ? "border-brand-accent bg-brand-soft"
                        : "border-line bg-surface"
                    }
                  `}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={
                      busy ||
                      !assigned ||
                      (service.isActive !== true && !checked)
                    }
                    onChange={() => toggleService(service.id)}
                    className="mt-1 h-4 w-4 shrink-0 accent-brand"
                  />

                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-sm font-semibold text-ink">
                      {service.name}
                    </span>

                    <span className="text-xs text-muted">
                      {service.category || "Treatment"}
                    </span>

                    {service.isActive === false && (
                      <span className="text-xs text-danger">
                        Inactive treatment
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>

          {!services.length && (
            <p className="text-sm text-muted">
              No treatments returned for this page.
            </p>
          )}

          {(page > 1 || current.totalPages > 1) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={busy || page <= 1}
                onClick={() => setPage((value) => value - 1)}
                className={SECONDARY}
              >
                Previous
              </button>

              <span className="text-xs text-muted">Page {page}</span>

              <button
                type="button"
                disabled={
                  busy ||
                  current.totalPages === null ||
                  page >= current.totalPages
                }
                onClick={() => setPage((value) => value + 1)}
                className={SECONDARY}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <p className="text-xs leading-5 text-muted">
        Saving replaces the current service assignments with the selected
        treatments. Previously assigned treatments remain selected unless you
        remove them.
      </p>

      <ErrorNotice message={validationError || error} />

      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <button
          type="button"
          disabled={busy || !assigned || !current || Boolean(current.error)}
          onClick={handleSave}
          className={PRIMARY}
        >
          {busy ? "Saving..." : "Save assignments"}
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
    </section>
  );
}

// ============================================================
// STAFF CARD
// ============================================================

function StaffCard({ staff, busy, onEdit, onAssign, onStatus }) {
  const name = staff.user?.name || "Staff member";

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "S";

  const services = Array.isArray(staff.services) ? staff.services : null;

  return (
    <article className={CARD}>
      <div className="flex items-start gap-3">
        <span
          className="
          flex h-14 w-14 shrink-0 items-center
          justify-center rounded-full bg-brand-soft
          font-display text-lg font-bold text-brand
        "
        >
          {initials}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="break-words font-display !text-lg !font-extrabold text-ink">
            {name}
          </h2>

          <p className="break-all text-xs text-muted">
            {staff.user?.email || "Email unavailable"}
          </p>

          {staff.user?.phone && (
            <p className="text-xs text-muted">{staff.user.phone}</p>
          )}

          <p className="text-xs text-muted">
            Staff #{staff.id} · User #{staff.userId}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <StatusBadge active={staff.isActive} prefix="Profile" />
        <StatusBadge active={staff.user?.isActive} prefix="Account" />
      </div>

      <div className="rounded-xl border border-line bg-canvas p-4">
        <p className="text-xs font-medium text-muted">Experience</p>

        <p className="mt-1 text-sm font-bold text-ink">
          {staff.experienceYears != null
            ? `${staff.experienceYears} years`
            : "Not specified"}
        </p>
      </div>

      {staff.bio && (
        <p className="whitespace-pre-line break-words text-sm leading-6 text-muted">
          {staff.bio}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="!text-xs !font-bold text-ink">Assigned treatments</h3>

          <span className="text-xs text-muted">{services?.length ?? "—"}</span>
        </div>

        {services?.length ? (
          <div className="flex flex-wrap gap-2">
            {services.map((service) => (
              <span
                key={service.id}
                className="
                  rounded-full border border-line bg-canvas
                  px-3 py-1.5 text-xs font-medium text-muted
                "
              >
                {service.name}
                {service.isActive === false ? " (inactive)" : ""}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted">
            {services
              ? "No treatments assigned."
              : "Service assignments unavailable."}
          </p>
        )}
      </div>

      <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => onEdit(staff)}
          className={SECONDARY}
        >
          Edit profile
        </button>

        <button
          type="button"
          disabled={busy || !services}
          onClick={() => onAssign(staff)}
          className={PRIMARY}
        >
          Assign treatments
        </button>

        {typeof staff.isActive === "boolean" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatus(staff)}
            className={`
              ${SECONDARY}
              ${staff.isActive ? "!text-danger" : "!text-success"}
            `}
          >
            {staff.isActive ? "Deactivate" : "Activate"}
          </button>
        )}
      </div>
    </article>
  );
}

// ============================================================
// STAFF STATUS CONFIRMATION
// ============================================================

function StatusConfirmation({ staff, busy, error, onConfirm, onCancel }) {
  const activating = !staff.isActive;

  return (
    <section className={CARD}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        {activating ? "Activate staff profile?" : "Deactivate staff profile?"}
      </h2>

      <p className="text-sm leading-6 text-muted">
        {activating ? "Activate" : "Deactivate"} the professional profile of{" "}
        <strong className="text-ink">
          {staff.user?.name || `Staff #${staff.id}`}
        </strong>
        .
      </p>

      <p className="text-xs leading-5 text-muted">
        Profile availability and linked user account access are managed
        separately. Historical appointments are preserved.
      </p>

      <ErrorNotice message={error} />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={activating ? PRIMARY : `${PRIMARY} !bg-danger`}
        >
          {busy
            ? "Updating..."
            : activating
              ? "Confirm activation"
              : "Confirm deactivation"}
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
    </section>
  );
}

// ============================================================
// FILTERS
// ============================================================

function StaffFilters({ search, status, busy, onApply }) {
  const [query, setQuery] = useState(search);
  const [active, setActive] = useState(status);

  return (
    <form
      className={CARD}
      onSubmit={(event) => {
        event.preventDefault();
        onApply(query.trim(), active, 1);
      }}
    >
      <h2 className="!text-sm !font-bold text-ink">Search professionals</h2>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Search</span>

          <input
            type="search"
            value={query}
            disabled={busy}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search staff..."
            className={FIELD}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Profile status</span>

          <select
            value={active}
            disabled={busy}
            onChange={(event) => setActive(event.target.value)}
            className={FIELD}
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={PRIMARY}>
          Apply filters
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setQuery("");
            setActive("");
            onApply("", "", 1);
          }}
          className={SECONDARY}
        >
          Reset filters
        </button>
      </div>
    </form>
  );
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function AdminStaffPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const panelRef = useRef(null);

  const search = (searchParams.get("search") || "").trim();

  const requestedStatus = searchParams.get("isActive") || "";
  const status = ["true", "false"].includes(requestedStatus)
    ? requestedStatus
    : "";

  const page = parseInteger(searchParams.get("page")) || 1;

  const filterKey = JSON.stringify([search, status]);
  const requestKey = JSON.stringify([filterKey, page, attempt]);

  const current = result?.key === requestKey ? result : null;
  const activePanel = panel?.key === requestKey ? panel : null;

  const loading = !current;
  const staff = current?.staff || [];
  const pagination = current?.pagination;

  useEffect(() => {
    const controller = new AbortController();

    async function loadStaff() {
      try {
        const data = await getAdminStaff(
          {
            ...(search && { search }),
            ...(status !== "" && { isActive: status === "true" }),
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.staff;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected staff response.");
        }

        const total = parseInteger(data?.pagination?.total);
        const limit = parseInteger(data?.pagination?.limit) || PAGE_SIZE;

        setResult({
          key: requestKey,
          staff: records,
          pagination: {
            total,
            totalPages:
              parseInteger(data?.pagination?.totalPages) ??
              (total !== null ? Math.ceil(total / limit) : null),
          },
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error: errorMessage(error, "Unable to load professionals."),
        });
      }
    }

    void loadStaff();

    return () => controller.abort();
  }, [search, status, page, requestKey]);

  useEffect(() => {
    if (activePanel) {
      panelRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [activePanel]);

  function closePanel() {
    if (actionLock.current) return;

    setPanel(null);
    setActionError("");
  }

  function openPanel(type, member = null) {
    if (actionLock.current) return;

    setActionError("");
    setPanel({ type, staff: member, key: requestKey });
  }

  function updateFilters(nextSearch, nextStatus, nextPage) {
    if (actionLock.current) return;

    closePanel();

    const params = new URLSearchParams();

    if (nextSearch) params.set("search", nextSearch);
    if (nextStatus) params.set("isActive", nextStatus);
    if (nextPage > 1) params.set("page", String(nextPage));

    setSearchParams(params);
  }

  function refresh() {
    if (actionLock.current) return;

    closePanel();
    setAttempt((value) => value + 1);
  }

  async function performAction(action, message) {
    if (actionLock.current) return;

    actionLock.current = true;
    setBusy(true);
    setActionError("");

    try {
      await action();

      showToast(message, "success");
      setPanel(null);
      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save staff changes."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  function handleSave(payload) {
    if (activePanel?.type === "create") {
      return performAction(
        () => createAdminStaff(payload),
        "Staff profile created.",
      );
    }

    if (activePanel?.type === "edit") {
      return performAction(
        () => updateAdminStaff(activePanel.staff.id, payload),
        "Staff profile updated.",
      );
    }
  }

  function handleAssignments(payload) {
    if (activePanel?.type !== "assign") return;

    return performAction(
      () => updateAdminStaffServices(activePanel.staff.id, payload),
      "Treatment assignments updated.",
    );
  }

  function handleStatus() {
    if (
      activePanel?.type !== "status" ||
      typeof activePanel.staff?.isActive !== "boolean"
    ) {
      return;
    }

    const member = activePanel.staff;
    const isActive = !member.isActive;

    return performAction(
      () => updateAdminStaff(member.id, { isActive }),
      isActive ? "Staff profile activated." : "Staff profile deactivated.",
    );
  }

  return (
    <section className="flex min-w-0 flex-col gap-6">
      {/* Page heading */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1
            className="
            font-display !text-3xl !font-extrabold
            !tracking-headline text-ink
          "
          >
            Staff management
          </h1>

          <p className="max-w-xl text-sm leading-6 text-muted">
            Manage professional profiles, service assignments and staff
            availability within Blissora.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => openPanel("create")}
          className={PRIMARY}
        >
          <span aria-hidden="true">+</span>
          Add professional
        </button>
      </header>

      {/* Management panels */}
      {activePanel && (
        <div ref={panelRef} className="scroll-mt-28">
          {activePanel.type === "assign" ? (
            <ServiceAssignment
              key={activePanel.staff.id}
              staff={activePanel.staff}
              busy={busy}
              error={actionError}
              onSave={handleAssignments}
              onCancel={closePanel}
            />
          ) : activePanel.type === "status" ? (
            <StatusConfirmation
              staff={activePanel.staff}
              busy={busy}
              error={actionError}
              onConfirm={handleStatus}
              onCancel={closePanel}
            />
          ) : (
            <StaffForm
              key={activePanel.staff?.id ?? "create"}
              staff={activePanel.staff}
              busy={busy}
              error={actionError}
              onSave={handleSave}
              onCancel={closePanel}
            />
          )}
        </div>
      )}

      <StaffFilters
        key={filterKey}
        search={search}
        status={status}
        busy={busy}
        onApply={updateFilters}
      />

      {/* Result summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {loading
            ? "Loading professionals..."
            : current.error
              ? "Professionals unavailable"
              : pagination?.total != null
                ? `${pagination.total} professionals found`
                : `${staff.length} professionals loaded`}
        </p>

        <button
          type="button"
          disabled={loading || busy}
          onClick={refresh}
          className={SECONDARY}
        >
          Refresh
        </button>
      </div>

      {/* Staff listing */}
      {loading ? (
        <div
          role="status"
          aria-label="Loading staff profiles"
          className="grid animate-pulse gap-4 xl:grid-cols-2 motion-reduce:animate-none"
        >
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={CARD}>
              <div className="h-14 w-14 rounded-full bg-brand-soft" />
              <div className="h-5 w-2/3 rounded bg-line" />
              <div className="h-4 w-1/2 rounded bg-line" />
              <div className="h-24 rounded-xl bg-canvas" />
            </div>
          ))}
        </div>
      ) : current.error ? (
        <div className={CARD}>
          <ErrorNotice message={current.error} />

          <button
            type="button"
            onClick={refresh}
            disabled={busy}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </div>
      ) : staff.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {staff.map((member) => (
            <StaffCard
              key={member.id}
              staff={member}
              busy={busy}
              onEdit={(record) => openPanel("edit", record)}
              onAssign={(record) => openPanel("assign", record)}
              onStatus={(record) => openPanel("status", record)}
            />
          ))}
        </div>
      ) : (
        <div className={`${CARD} items-center py-12 text-center`}>
          <span
            className="
            flex h-14 w-14 items-center justify-center
            rounded-2xl bg-brand-soft text-brand
          "
          >
            <BrandIcon name="user" size={26} />
          </span>

          <h2 className="font-display !text-xl !font-extrabold text-ink">
            No professionals found
          </h2>

          <p className="text-sm text-muted">
            {search || status || page > 1
              ? "Try adjusting your search or filters."
              : "Create a staff profile to build your professional team."}
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              search || status || page > 1
                ? updateFilters("", "", 1)
                : openPanel("create")
            }
            className={PRIMARY}
          >
            {search || status || page > 1
              ? "View all professionals"
              : "Add professional"}
          </button>
        </div>
      )}

      {/* Pagination */}
      {!loading &&
        !current.error &&
        (page > 1 || pagination?.totalPages > 1) && (
          <nav
            aria-label="Staff pagination"
            className={`${CARD} !flex-row flex-wrap items-center justify-between`}
          >
            <button
              type="button"
              disabled={busy || page <= 1}
              onClick={() => updateFilters(search, status, page - 1)}
              className={SECONDARY}
            >
              Previous
            </button>

            <span className="text-sm text-muted">
              Page {page}
              {pagination.totalPages !== null &&
                ` of ${Math.max(1, pagination.totalPages)}`}
            </span>

            <button
              type="button"
              disabled={
                busy ||
                pagination.totalPages === null ||
                page >= pagination.totalPages
              }
              onClick={() => updateFilters(search, status, page + 1)}
              className={SECONDARY}
            >
              Next
              <BrandIcon name="arrow" size={16} />
            </button>
          </nav>
        )}

      {/* Account management notice */}
      <div className="flex items-start gap-3 rounded-xl bg-brand-soft p-4">
        <span className="shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <p className="text-xs leading-5 text-muted">
          Staff profiles and user accounts have separate statuses. Manage
          account access through{" "}
          <Link
            to="/admin/users?role=STAFF"
            className="font-semibold !text-brand hover:underline"
          >
            User management
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
