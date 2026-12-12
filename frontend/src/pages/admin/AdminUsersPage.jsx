import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { getAdminUsers, updateAdminUserStatus } from "../../api/admin.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import { formatBookingDate } from "../../utils/booking";

const PAGE_SIZE = 10;

const CARD = `
  min-w-0 rounded-card border border-line
  bg-surface p-5 shadow-soft
`;

const FIELD = `
  min-h-[44px] w-full rounded-xl border border-line
  bg-surface px-3 py-2.5 text-sm text-ink
  outline-none transition-colors
  focus:border-brand focus:ring-2 focus:ring-brand-accent/30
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
  hover:bg-brand-soft disabled:cursor-not-allowed
  disabled:opacity-50
`;

const ROLES = ["CUSTOMER", "STAFF", "ADMIN"];

function parseInteger(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function getInitials(name) {
  return (
    (name || "User")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"
  );
}

function RoleBadge({ role }) {
  const styles = {
    ADMIN: "bg-brand-soft text-brand",
    STAFF: "bg-warning-soft text-warning",
    CUSTOMER: "bg-canvas text-muted",
  };

  const labels = {
    ADMIN: "Administrator",
    STAFF: "Staff",
    CUSTOMER: "Customer",
  };

  return (
    <span
      className={`
        inline-flex whitespace-nowrap rounded-full
        px-3 py-1.5 text-xs font-semibold
        ${styles[role] || "bg-canvas text-muted"}
      `}
    >
      {labels[role] || "Unknown"}
    </span>
  );
}

function AccountStatus({ isActive }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full
        px-3 py-1.5 text-xs font-semibold
        ${
          isActive === true
            ? "bg-success-soft text-success"
            : isActive === false
              ? "bg-danger-soft text-danger"
              : "bg-canvas text-muted"
        }
      `}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {isActive === true
        ? "Active"
        : isActive === false
          ? "Inactive"
          : "Unknown"}
    </span>
  );
}

function UserFilters({ filters, disabled, onApply, onClear }) {
  const [search, setSearch] = useState(filters.search);
  const [role, setRole] = useState(filters.role);
  const [status, setStatus] = useState(filters.status);

  function handleSubmit(event) {
    event.preventDefault();

    onApply({
      search: search.trim(),
      role,
      status,
      page: 1,
    });
  }

  function handleClear() {
    setSearch("");
    setRole("");
    setStatus("");
    onClear();
  }

  return (
    <form onSubmit={handleSubmit} className={`${CARD} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <h2 className="!text-sm !font-bold text-ink">
          Search and filter users
        </h2>

        <p className="text-xs leading-5 text-muted">
          Find accounts by name, email, role or account status.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr]">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Search</span>

          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <BrandIcon name="search" size={18} />
            </span>

            <input
              type="search"
              value={search}
              disabled={disabled}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name or email address"
              className={`${FIELD} pl-10`}
            />
          </div>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">User role</span>

          <select
            value={role}
            disabled={disabled}
            onChange={(event) => setRole(event.target.value)}
            className={FIELD}
          >
            <option value="">All roles</option>
            <option value="CUSTOMER">Customers</option>
            <option value="STAFF">Staff</option>
            <option value="ADMIN">Administrators</option>
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Account status</span>

          <select
            value={status}
            disabled={disabled}
            onChange={(event) => setStatus(event.target.value)}
            className={FIELD}
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={disabled} className={PRIMARY}>
          <BrandIcon name="search" size={17} />
          Apply filters
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={handleClear}
          className={SECONDARY}
        >
          Reset filters
        </button>
      </div>
    </form>
  );
}

function UsersTable({ users, disabled, onStatusChange }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-soft">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[750px] text-left text-sm">
          <thead className="border-b border-line bg-canvas">
            <tr>
              {["User", "Role", "Status", "Joined", "Actions"].map(
                (heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-5 py-4 text-xs font-semibold text-muted"
                  >
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {users.map((user) => {
              const manageable =
                ["CUSTOMER", "STAFF"].includes(user.role) &&
                typeof user.isActive === "boolean";

              return (
                <tr
                  key={user.id}
                  className="transition-colors hover:bg-brand-soft/30"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="
                          flex h-11 w-11 shrink-0 items-center
                          justify-center rounded-full bg-brand-soft
                          text-sm font-bold text-brand
                        "
                      >
                        {getInitials(user.name)}
                      </span>

                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="font-semibold text-ink">
                          {user.name || "Unnamed user"}
                        </span>

                        <span className="break-all text-xs text-muted">
                          {user.email || "—"}
                        </span>

                        {user.phone && (
                          <span className="text-xs text-muted">
                            {user.phone}
                          </span>
                        )}

                        <span className="text-[11px] text-muted">
                          User #{user.id}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <RoleBadge role={user.role} />
                  </td>

                  <td className="px-5 py-4">
                    <AccountStatus isActive={user.isActive} />
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">
                    {user.createdAt ? formatBookingDate(user.createdAt) : "—"}
                  </td>

                  <td className="px-5 py-4">
                    {manageable ? (
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={`${
                          user.isActive ? "Deactivate" : "Activate"
                        } ${user.name || `user ${user.id}`}`}
                        onClick={() => onStatusChange(user)}
                        className={`
                          ${FOCUS}
                          min-h-[36px] rounded-lg border
                          px-3 py-2 text-xs font-semibold
                          transition-colors disabled:opacity-50
                          ${
                            user.isActive
                              ? "border-danger/20 text-danger hover:bg-danger-soft"
                              : "border-success/20 text-success hover:bg-success-soft"
                          }
                        `}
                      >
                        {user.isActive ? "Deactivate" : "Activate"}
                      </button>
                    ) : (
                      <span className="text-xs text-muted">
                        {user.role === "ADMIN"
                          ? "Protected account"
                          : "Unavailable"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusConfirmation({ user, busy, error, onConfirm, onCancel }) {
  const activating = !user.isActive;

  return (
    <section
      aria-labelledby="user-status-title"
      className={`${CARD} flex flex-col gap-4`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`
            flex h-12 w-12 shrink-0 items-center
            justify-center rounded-xl
            ${
              activating
                ? "bg-success-soft text-success"
                : "bg-danger-soft text-danger"
            }
          `}
        >
          <BrandIcon name={activating ? "check" : "info"} size={23} />
        </span>

        <div className="flex min-w-0 flex-col gap-2">
          <h2
            id="user-status-title"
            className="font-display !text-lg !font-extrabold text-ink"
          >
            {activating ? "Activate account?" : "Deactivate account?"}
          </h2>

          <p className="break-words text-sm leading-6 text-muted">
            {activating
              ? "Restore account access for "
              : "Disable account access for "}
            <strong className="text-ink">
              {user.name || user.email || `user #${user.id}`}
            </strong>
            .
          </p>

          <p className="text-xs leading-5 text-muted">
            This changes account access without permanently deleting the user's
            records.
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={
            activating ? PRIMARY : `${PRIMARY} !bg-danger hover:opacity-90`
          }
        >
          {busy
            ? "Updating account…"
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

function UsersSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading users"
      className={`${CARD} animate-pulse motion-reduce:animate-none`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-b border-line py-5 last:border-b-0"
        >
          <div className="h-11 w-11 shrink-0 rounded-full bg-brand-soft" />

          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/3 rounded bg-line" />
            <div className="h-3 w-1/2 rounded bg-brand-soft" />
          </div>

          <div className="h-7 w-20 rounded-full bg-brand-soft" />
        </div>
      ))}
    </div>
  );
}

export default function AdminUsersPage() {
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [selection, setSelection] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);

  const search = (searchParams.get("search") || "").trim();

  const requestedRole = searchParams.get("role") || "";
  const role = ROLES.includes(requestedRole) ? requestedRole : "";

  const requestedStatus = searchParams.get("isActive") || "";
  const status = ["true", "false"].includes(requestedStatus)
    ? requestedStatus
    : "";

  const page = parseInteger(searchParams.get("page")) || 1;

  const filterKey = JSON.stringify([search, role, status]);
  const requestKey = JSON.stringify([filterKey, page, attempt]);

  const current = result?.key === requestKey ? result : null;

  const selectedUser = selection?.key === requestKey ? selection.user : null;

  const loading = !current;
  const error = current?.error;
  const users = current?.users || [];
  const pagination = current?.pagination;

  const filtered = Boolean(search || role || status);

  // Load users using server-side filters and pagination.
  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const data = await getAdminUsers(
          {
            ...(search && { search }),
            ...(role && { role }),
            ...(status !== "" && {
              isActive: status === "true",
            }),
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.users;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected users response.");
        }

        const total = parseInteger(data?.pagination?.total);

        const limit = parseInteger(data?.pagination?.limit) || PAGE_SIZE;

        const totalPages =
          parseInteger(data?.pagination?.totalPages) ??
          (total !== null ? Math.ceil(total / limit) : null);

        setResult({
          key: requestKey,
          users: records,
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
            "Unable to load user accounts.",
        });
      }
    }

    void loadUsers();

    return () => controller.abort();
  }, [search, role, status, page, requestKey]);

  function updateFilters(next) {
    if (actionLock.current) return;

    setSelection(null);
    setActionError("");

    const params = new URLSearchParams();

    if (next.search) params.set("search", next.search);
    if (next.role) params.set("role", next.role);
    if (next.status) params.set("isActive", next.status);

    if (next.page > 1) {
      params.set("page", String(next.page));
    }

    setSearchParams(params);
  }

  function resetFilters() {
    updateFilters({
      search: "",
      role: "",
      status: "",
      page: 1,
    });
  }

  function refresh() {
    if (actionLock.current) return;

    setSelection(null);
    setActionError("");
    setAttempt((previous) => previous + 1);
  }

  function selectUser(user) {
    if (
      actionLock.current ||
      !["CUSTOMER", "STAFF"].includes(user.role) ||
      typeof user.isActive !== "boolean"
    ) {
      return;
    }

    setActionError("");
    setSelection({ key: requestKey, user });
  }

  async function handleStatusUpdate() {
    if (
      actionLock.current ||
      !selectedUser ||
      !["CUSTOMER", "STAFF"].includes(selectedUser.role) ||
      typeof selectedUser.isActive !== "boolean"
    ) {
      return;
    }

    actionLock.current = true;
    setUpdating(true);
    setActionError("");

    const nextStatus = !selectedUser.isActive;

    try {
      await updateAdminUserStatus(selectedUser.id, nextStatus);

      showToast(
        nextStatus ? "User account activated." : "User account deactivated.",
        "success",
      );

      setSelection(null);
      setAttempt((previous) => previous + 1);
    } catch (error) {
      setActionError(
        getErrorInfo(error).message || "Unable to update account status.",
      );
    } finally {
      actionLock.current = false;
      setUpdating(false);
    }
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
            User management
          </h1>

          <p className="max-w-xl text-sm leading-6 text-muted">
            Manage registered customers, staff members and account access across
            Blissora.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || updating}
          onClick={refresh}
          className={SECONDARY}
        >
          Refresh users
        </button>
      </header>

      {/* Filters */}
      <UserFilters
        key={filterKey}
        filters={{ search, role, status }}
        disabled={updating}
        onApply={updateFilters}
        onClear={resetFilters}
      />

      {/* Explicit account status confirmation */}
      {selectedUser && (
        <StatusConfirmation
          user={selectedUser}
          busy={updating}
          error={actionError}
          onConfirm={handleStatusUpdate}
          onCancel={() => {
            setSelection(null);
            setActionError("");
          }}
        />
      )}

      {/* Results */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {loading
            ? "Loading users…"
            : error
              ? "Users unavailable"
              : pagination?.total != null
                ? `${pagination.total} users found`
                : `${users.length} users loaded`}
        </p>

        <span className="text-xs text-muted">
          Administrator accounts are protected
        </span>
      </div>

      <div aria-busy={loading}>
        {loading ? (
          <UsersSkeleton />
        ) : error ? (
          <div className={`${CARD} flex flex-col gap-4`}>
            <p
              role="alert"
              className="rounded-xl bg-danger-soft p-4 text-sm text-danger"
            >
              {error}
            </p>

            <button
              type="button"
              onClick={refresh}
              className={`${SECONDARY} self-start`}
            >
              Try again
            </button>
          </div>
        ) : users.length ? (
          <UsersTable
            users={users}
            disabled={updating}
            onStatusChange={selectUser}
          />
        ) : (
          <div
            className={`${CARD} flex flex-col items-center gap-4 py-12 text-center`}
          >
            <span
              className="
              flex h-14 w-14 items-center justify-center
              rounded-2xl bg-brand-soft text-brand
            "
            >
              <BrandIcon name="user" size={26} />
            </span>

            <h2 className="font-display !text-xl !font-extrabold text-ink">
              No users found
            </h2>

            <p className="text-sm leading-6 text-muted">
              {filtered
                ? "Try adjusting your search or filters."
                : "No users were returned for this page."}
            </p>

            {(filtered || page > 1) && (
              <button
                type="button"
                onClick={resetFilters}
                className={SECONDARY}
              >
                View all users
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <nav
          aria-label="User pagination"
          className={`${CARD} flex flex-wrap items-center justify-between gap-3`}
        >
          <button
            type="button"
            disabled={page <= 1 || updating}
            onClick={() =>
              updateFilters({
                search,
                role,
                status,
                page: page - 1,
              })
            }
            className={SECONDARY}
          >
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
              updating ||
              pagination.totalPages === null ||
              page >= pagination.totalPages
            }
            onClick={() =>
              updateFilters({
                search,
                role,
                status,
                page: page + 1,
              })
            }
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
