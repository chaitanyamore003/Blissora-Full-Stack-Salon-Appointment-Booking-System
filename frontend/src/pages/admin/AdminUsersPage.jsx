import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { getAdminUsers, updateAdminUserStatus } from "../../api/admin.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { formatBookingDate } from "../../utils/booking";

const PAGE_SIZE = 10;
const ROLES = ["CUSTOMER", "STAFF", "ADMIN"];

// ============================================================
// STYLES
// ============================================================

const CARD = `
  min-w-0 rounded-panel border border-line
  bg-surface p-5 text-ink
  shadow-card sm:p-6
`;

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

const FIELD = `
  ${FOCUS}
  block min-h-[46px] w-full min-w-0
  rounded-xl border border-line
  bg-canvas px-4 py-3
  font-sans text-sm text-ink
  caret-brand placeholder:text-placeholder
  transition-colors duration-200
  hover:border-line-strong
  focus:border-brand
  disabled:cursor-not-allowed
  disabled:opacity-50
  motion-reduce:transition-none
`;

const EMPTY_FILTERS = {
  search: "",
  role: "",
  status: "",
  page: 1,
};

// ============================================================
// HELPERS
// ============================================================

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

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function canManageUser(user) {
  return (
    Boolean(user) &&
    ["CUSTOMER", "STAFF"].includes(user.role) &&
    typeof user.isActive === "boolean"
  );
}

// ============================================================
// REFRESH ICON
// ============================================================

function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d="M20 11a8 8 0 1 0-2 6" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}

// ============================================================
// USER AVATAR
// ============================================================

function UserAvatar({ user, large = false }) {
  const administrator = user.role === "ADMIN";

  return (
    <span
      aria-hidden="true"
      className={`
        flex shrink-0 items-center justify-center
        font-display font-extrabold tracking-tight
        ${
          large
            ? "h-14 w-14 rounded-2xl text-lg"
            : "h-11 w-11 rounded-xl text-sm"
        }
        ${
          administrator
            ? "bg-brand text-brand-on"
            : "bg-brand-soft text-brand-text"
        }
      `}
    >
      {getInitials(user.name)}
    </span>
  );
}

// ============================================================
// USER ROLE BADGE
// ============================================================

function RoleBadge({ role }) {
  const styles = {
    ADMIN: "bg-brand-soft text-brand-text",
    STAFF: "bg-warning-soft text-warning",
    CUSTOMER: "bg-secondary text-ink",
  };

  const labels = {
    ADMIN: "Administrator",
    STAFF: "Staff",
    CUSTOMER: "Customer",
  };

  const icons = {
    ADMIN: "shield",
    STAFF: "scissors",
    CUSTOMER: "user",
  };

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        px-3 py-1.5 text-xs font-semibold
        ${styles[role] || "bg-secondary text-muted"}
      `}
    >
      <BrandIcon name={icons[role] || "user"} size={13} />

      {labels[role] || "Unknown"}
    </span>
  );
}

// ============================================================
// ACCOUNT STATUS
// ============================================================

function AccountStatus({ isActive }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        px-3 py-1.5 text-xs font-semibold
        ${
          isActive === true
            ? "bg-success-soft text-success"
            : isActive === false
              ? "bg-danger-soft text-danger"
              : "bg-secondary text-muted"
        }
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {isActive === true
        ? "Active"
        : isActive === false
          ? "Inactive"
          : "Unknown"}
    </span>
  );
}

// ============================================================
// PAGE HEADER
// ============================================================

function PageHeader({ disabled, onRefresh }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          ACCOUNT ADMINISTRATION
        </span>

        <h1
          id="admin-users-title"
          className="
            font-display !text-3xl
            !font-extrabold !tracking-headline
            !text-ink sm:!text-4xl
          "
        >
          User management
          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          Manage registered customers, salon professionals and account access
          across Blissora.
        </p>
      </div>

      <Button variant="secondary" disabled={disabled} onClick={onRefresh}>
        <RefreshIcon />
        Refresh users
      </Button>
    </header>
  );
}

// ============================================================
// ACCOUNT PROTECTION NOTICE
// ============================================================

function AccountProtectionNotice() {
  return (
    <aside
      className="
        flex min-w-0 flex-wrap items-start
        justify-between gap-4
        rounded-card border border-line
        bg-surface p-4 sm:p-5
      "
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="shield" size={23} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-sm font-bold text-ink">
            Account access management
          </p>

          <p className="max-w-xl text-xs leading-6 text-muted">
            Customer and staff accounts can be activated or deactivated.
            Administrator accounts are protected from status changes through
            this management interface.
          </p>
        </div>
      </div>

      <span
        className="
          inline-flex items-center gap-1.5
          rounded-full bg-secondary
          px-3 py-1.5 text-xs
          font-semibold text-muted
        "
      >
        <BrandIcon name="lock" size={13} />
        Admin accounts protected
      </span>
    </aside>
  );
}

// ============================================================
// FILTER SELECT
// ============================================================

function FilterSelect({ label, value, disabled, onChange, options }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-semibold text-ink">{label}</span>

      <span className="relative min-w-0">
        <select
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className={`
            ${FIELD}
            appearance-none pr-10
            [&>option]:bg-surface
            [&>option]:text-ink
          `}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute
            inset-y-0 right-4
            flex items-center text-muted
          "
        >
          <BrandIcon name="down" size={17} />
        </span>
      </span>
    </label>
  );
}

// ============================================================
// USER FILTERS
// ============================================================

function UserFilters({ filters, disabled, onApply, onClear }) {
  const [search, setSearch] = useState(filters.search);
  const [role, setRole] = useState(filters.role);
  const [status, setStatus] = useState(filters.status);

  const activeCount =
    Number(Boolean(filters.search)) +
    Number(Boolean(filters.role)) +
    Number(Boolean(filters.status));

  function handleSubmit(event) {
    event.preventDefault();

    if (disabled) return;

    onApply({
      search: search.trim(),
      role,
      status,
      page: 1,
    });
  }

  function handleClear() {
    if (disabled) return;

    setSearch("");
    setRole("");
    setStatus("");

    onClear();
  }

  return (
    <form onSubmit={handleSubmit} className={`${CARD} flex flex-col gap-5`}>
      {/* Filter heading */}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="search" size={22} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 className="font-display !text-lg !font-extrabold !text-ink">
              Search and filter users
            </h2>

            <p className="text-xs leading-5 text-muted">
              Find accounts by name, email, role or account status.
            </p>
          </div>
        </div>

        {activeCount > 0 && (
          <span
            className="
              rounded-full bg-brand-soft
              px-3 py-1.5 text-xs
              font-semibold text-brand-text
            "
          >
            {activeCount} active {activeCount === 1 ? "filter" : "filters"}
          </span>
        )}
      </header>

      {/* Search and filter fields */}

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr]">
        <label className="flex min-w-0 flex-col gap-2 sm:col-span-2 xl:col-span-1">
          <span className="text-sm font-semibold text-ink">Search users</span>

          <span className="relative min-w-0">
            <BrandIcon
              name="search"
              size={18}
              className="
                pointer-events-none absolute
                left-4 top-1/2
                -translate-y-1/2 text-muted
              "
            />

            <input
              type="search"
              value={search}
              disabled={disabled}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name or email address"
              className={`${FIELD} pl-11`}
            />
          </span>
        </label>

        <FilterSelect
          label="User role"
          value={role}
          disabled={disabled}
          onChange={setRole}
          options={[
            { value: "", label: "All roles" },
            { value: "CUSTOMER", label: "Customers" },
            { value: "STAFF", label: "Staff" },
            { value: "ADMIN", label: "Administrators" },
          ]}
        />

        <FilterSelect
          label="Account status"
          value={status}
          disabled={disabled}
          onChange={setStatus}
          options={[
            { value: "", label: "All statuses" },
            { value: "true", label: "Active" },
            { value: "false", label: "Inactive" },
          ]}
        />
      </div>

      {/* Filter actions */}

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button type="submit" disabled={disabled}>
          <BrandIcon name="search" size={17} />
          Apply filters
        </Button>

        <Button variant="secondary" disabled={disabled} onClick={handleClear}>
          Reset filters
        </Button>
      </footer>
    </form>
  );
}

// ============================================================
// USER IDENTITY
// ============================================================

function UserIdentity({ user, large = false }) {
  return (
    <div className="flex min-w-0 items-start gap-3.5">
      <UserAvatar user={user} large={large} />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="break-words text-sm font-bold text-ink">
          {user.name || "Unnamed user"}
        </span>

        <span className="break-all text-xs leading-5 text-muted">
          {user.email || "Email unavailable"}
        </span>

        {user.phone && (
          <span className="break-words text-xs text-muted">{user.phone}</span>
        )}

        <span className="text-[11px] font-medium text-muted">
          User #{user.id}
        </span>
      </div>
    </div>
  );
}

// ============================================================
// ACCOUNT MANAGEMENT ACTION
// ============================================================

function UserAction({ user, disabled, onStatusChange }) {
  if (!canManageUser(user)) {
    return (
      <span
        className="
          inline-flex items-center gap-1.5
          text-xs font-medium text-muted
        "
      >
        {user.role === "ADMIN" && <BrandIcon name="lock" size={15} />}

        {user.role === "ADMIN" ? "Protected account" : "Unavailable"}
      </span>
    );
  }

  return (
    <Button
      variant={user.isActive ? "danger" : "secondary"}
      size="sm"
      disabled={disabled}
      onClick={() => onStatusChange(user)}
      aria-label={`${
        user.isActive ? "Deactivate" : "Activate"
      } ${user.name || `user ${user.id}`}`}
      className={
        !user.isActive
          ? "!border-success/20 !bg-success-soft !text-success hover:!border-success"
          : ""
      }
    >
      <BrandIcon name={user.isActive ? "lock" : "check"} size={15} />

      {user.isActive ? "Deactivate" : "Activate"}
    </Button>
  );
}

// ============================================================
// DESKTOP USER TABLE
// ============================================================

function UsersTable({ users, disabled, onStatusChange }) {
  return (
    <div
      className="
        hidden min-w-0 overflow-hidden
        rounded-panel border border-line
        bg-surface shadow-card lg:block
      "
    >
      <div
        role="region"
        aria-label="User accounts table"
        tabIndex={0}
        className={`${FOCUS} overflow-x-auto`}
      >
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-line bg-secondary">
            <tr>
              {["User account", "Role", "Status", "Joined", "Actions"].map(
                (heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="
                    whitespace-nowrap px-5 py-4
                    text-[11px] font-bold uppercase
                    tracking-wider text-muted
                  "
                  >
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {users.map((user) => (
              <tr
                key={user.id}
                className="
                  transition-colors duration-150
                  hover:bg-secondary/60
                  motion-reduce:transition-none
                "
              >
                {/* User information */}

                <td className="px-5 py-5 align-middle">
                  <div className="min-w-[200px]">
                    <UserIdentity user={user} />
                  </div>
                </td>

                {/* Assigned role */}

                <td className="px-5 py-5 align-middle">
                  <RoleBadge role={user.role} />
                </td>

                {/* Account status */}

                <td className="px-5 py-5 align-middle">
                  <AccountStatus isActive={user.isActive} />
                </td>

                {/* Registration date */}

                <td className="whitespace-nowrap px-5 py-5 align-middle">
                  <div className="flex items-center gap-2">
                    <BrandIcon
                      name="calendar"
                      size={15}
                      className="text-muted"
                    />

                    <span className="text-xs font-medium text-ink">
                      {user.createdAt ? formatBookingDate(user.createdAt) : "—"}
                    </span>
                  </div>
                </td>

                {/* Management action */}

                <td className="px-5 py-5 align-middle">
                  <UserAction
                    user={user}
                    disabled={disabled}
                    onStatusChange={onStatusChange}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================
// MOBILE USER CARD
// ============================================================

function UserCard({ user, disabled, onStatusChange }) {
  return (
    <article className={`${CARD} flex flex-col gap-5`}>
      {/* User identity */}

      <UserIdentity user={user} large />

      {/* Role and account availability */}

      <div className="flex flex-wrap gap-2">
        <RoleBadge role={user.role} />

        <AccountStatus isActive={user.isActive} />
      </div>

      {/* Account details */}

      <div
        className="
          flex min-w-0 flex-col gap-4
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-lg bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="calendar" size={18} />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted">Registered on</span>

            <span className="text-sm font-semibold text-ink">
              {user.createdAt
                ? formatBookingDate(user.createdAt)
                : "Date unavailable"}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-3 border-t border-line pt-4">
          <span
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-lg bg-secondary text-muted
            "
          >
            <BrandIcon
              name={user.role === "ADMIN" ? "shield" : "lock"}
              size={18}
            />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted">Account permissions</span>

            <span className="text-sm font-semibold text-ink">
              {user.role === "ADMIN"
                ? "Protected administrator"
                : canManageUser(user)
                  ? "Manageable account"
                  : "Management unavailable"}
            </span>
          </div>
        </div>
      </div>

      {/* Management action */}

      <footer
        className="
          mt-auto flex flex-wrap items-center
          justify-between gap-3
          border-t border-line pt-4
        "
      >
        <span className="text-xs font-medium text-muted">Account access</span>

        <UserAction
          user={user}
          disabled={disabled}
          onStatusChange={onStatusChange}
        />
      </footer>
    </article>
  );
}

// ============================================================
// RESPONSIVE USER RESULTS
// ============================================================

function UserResults({ users, disabled, onStatusChange }) {
  return (
    <>
      <UsersTable
        users={users}
        disabled={disabled}
        onStatusChange={onStatusChange}
      />

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:hidden">
        {users.map((user) => (
          <UserCard
            key={user.id}
            user={user}
            disabled={disabled}
            onStatusChange={onStatusChange}
          />
        ))}
      </div>
    </>
  );
}

// ============================================================
// ACCOUNT STATUS CONFIRMATION
// ============================================================

function StatusConfirmation({ user, busy, error, onConfirm, onCancel }) {
  const activating = !user.isActive;

  return (
    <section
      aria-labelledby="user-status-title"
      className={`
        ${CARD}
        flex flex-col gap-5
        ${activating ? "!border-success/20" : "!border-danger/20"}
      `}
    >
      {/* Confirmation heading */}

      <header className="flex min-w-0 items-start gap-4">
        <span
          className={`
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl
            ${
              activating
                ? "bg-success-soft text-success"
                : "bg-danger-soft text-danger"
            }
          `}
        >
          <BrandIcon name={activating ? "check" : "lock"} size={24} />
        </span>

        <div className="flex min-w-0 flex-col gap-2">
          <h2
            id="user-status-title"
            className={`
              font-display !text-xl
              !font-extrabold !tracking-tight
              ${activating ? "!text-ink" : "!text-danger"}
            `}
          >
            {activating ? "Activate account?" : "Deactivate account?"}
          </h2>

          <p className="text-sm leading-6 text-muted">
            {activating
              ? "Restore access to the selected Blissora account."
              : "Disable access to the selected Blissora account."}
          </p>
        </div>
      </header>

      {/* Selected user */}

      <div
        className="
          flex min-w-0 flex-wrap items-start
          justify-between gap-4
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <UserIdentity user={user} large />

        <div className="flex flex-wrap gap-2">
          <RoleBadge role={user.role} />

          <AccountStatus isActive={user.isActive} />
        </div>
      </div>

      {/* Account status transition */}

      <div
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-4
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted">Current status</span>

          <AccountStatus isActive={user.isActive} />
        </div>

        <BrandIcon name="arrow" size={22} className="text-muted" />

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted">New status</span>

          <AccountStatus isActive={activating} />
        </div>
      </div>

      {/* Consequences */}

      <div
        className={`
          flex min-w-0 items-start gap-3
          rounded-xl border p-4
          ${
            activating
              ? "border-success/20 bg-success-soft"
              : "border-warning/20 bg-warning-soft"
          }
        `}
      >
        <BrandIcon
          name="info"
          size={19}
          className={`
            mt-0.5 shrink-0
            ${activating ? "text-success" : "text-warning"}
          `}
        />

        <div className="flex min-w-0 flex-col gap-1.5">
          <p
            className={`
              text-xs font-bold
              ${activating ? "text-success" : "text-warning"}
            `}
          >
            {activating
              ? "Account access restoration"
              : "Account access restriction"}
          </p>

          <p className="text-xs leading-6 text-muted">
            {activating
              ? "The user will regain account access, subject to the backend's authentication rules."
              : "The user's account access will be restricted. Existing account and appointment records will not be permanently deleted."}
          </p>

          {user.role === "STAFF" && (
            <p className="text-xs leading-6 text-muted">
              Staff profile availability and linked account access are managed
              separately.
            </p>
          )}
        </div>
      </div>

      <FormError message={error} />

      {/* Confirmation actions */}

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button
          variant={activating ? "primary" : "danger"}
          loading={busy}
          disabled={busy}
          onClick={onConfirm}
        >
          {!busy && (
            <BrandIcon name={activating ? "check" : "lock"} size={17} />
          )}

          {busy
            ? "Updating account..."
            : activating
              ? "Confirm activation"
              : "Confirm deactivation"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </footer>
    </section>
  );
}

// ============================================================
// RESULTS TOOLBAR
// ============================================================

function ResultsToolbar({
  loading,
  error,
  total,
  count,
  filtered,
  disabled,
  onReset,
}) {
  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface px-4 py-3
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <BrandIcon name="user" size={20} className="text-brand-text" />

        <p role="status" className="text-sm text-muted">
          {loading ? (
            "Loading users..."
          ) : error ? (
            "Users unavailable"
          ) : (
            <>
              <strong className="font-bold tabular-nums text-ink">
                {total ?? count}
              </strong>{" "}
              users {total != null ? "found" : "loaded"}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onReset}
          >
            <BrandIcon name="close" size={14} />
            Clear filters
          </Button>
        )}

        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-secondary
            px-3 py-1.5 text-xs
            font-medium text-muted
          "
        >
          <BrandIcon name="shield" size={14} />
          Registered accounts
        </span>
      </div>
    </div>
  );
}

// ============================================================
// LOADING SKELETON
// ============================================================

function UsersSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading user accounts"
      className="
        min-w-0 animate-pulse
        motion-reduce:animate-none
      "
    >
      {/* Desktop skeleton */}

      <div
        className="
          hidden overflow-hidden rounded-panel
          border border-line bg-surface
          shadow-card lg:block
        "
      >
        <div className="grid grid-cols-5 gap-4 border-b border-line bg-secondary p-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-3 w-3/4 rounded bg-line-strong" />
          ))}
        </div>

        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="
              flex items-center gap-5
              border-b border-line p-5
              last:border-b-0
            "
          >
            <div className="h-11 w-11 shrink-0 rounded-xl bg-brand-soft" />

            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <div className="h-4 w-2/3 rounded bg-line" />

              <div className="h-3 w-3/4 rounded bg-secondary" />

              <div className="h-3 w-1/3 rounded bg-secondary" />
            </div>

            <div className="h-7 w-24 shrink-0 rounded-full bg-secondary" />

            <div className="h-7 w-20 shrink-0 rounded-full bg-brand-soft" />

            <div className="h-4 w-24 shrink-0 rounded bg-line" />

            <div className="h-9 w-24 shrink-0 rounded-xl bg-secondary" />
          </div>
        ))}
      </div>

      {/* Mobile skeleton */}

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={`${CARD} flex flex-col gap-5`}>
            <div className="flex items-start gap-3">
              <div className="h-14 w-14 shrink-0 rounded-2xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-5 w-2/3 rounded bg-line" />

                <div className="h-3 w-full rounded bg-secondary" />

                <div className="h-3 w-1/3 rounded bg-secondary" />
              </div>
            </div>

            <div className="flex gap-2">
              <div className="h-7 w-24 rounded-full bg-secondary" />

              <div className="h-7 w-20 rounded-full bg-brand-soft" />
            </div>

            <div className="h-32 rounded-card bg-secondary" />

            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <div className="h-3 w-24 rounded bg-line" />

              <div className="h-9 w-24 rounded-xl bg-secondary" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ filtered, disabled, onReset }) {
  return (
    <div
      className={`
        ${CARD}
        flex flex-col items-center
        gap-4 py-14 text-center
      `}
    >
      <span
        className="
          flex h-16 w-16 items-center
          justify-center rounded-2xl
          bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name="user" size={30} />
      </span>

      <h2 className="font-display !text-xl !font-extrabold !text-ink">
        No users found
      </h2>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {filtered
          ? "No user accounts match your current selection. Try adjusting your search or filters."
          : "No users were returned for this page."}
      </p>

      {filtered && (
        <Button variant="secondary" disabled={disabled} onClick={onReset}>
          View all users
          <BrandIcon name="arrow" size={16} />
        </Button>
      )}
    </div>
  );
}

// ============================================================
// PAGINATION
// ============================================================

function Pagination({ page, pagination, disabled, onChange }) {
  return (
    <nav
      aria-label="User pagination"
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface p-4
      "
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <span className="rotate-180">
          <BrandIcon name="arrow" size={16} />
        </span>
        Previous
      </Button>

      <span className="text-xs font-medium tabular-nums text-muted">
        Page <strong className="text-ink">{pagination.page}</strong>
        {pagination.totalPages !== null &&
          ` of ${Math.max(1, pagination.totalPages)}`}
      </span>

      <Button
        variant="secondary"
        size="sm"
        disabled={
          disabled ||
          pagination.totalPages === null ||
          page >= pagination.totalPages
        }
        onClick={() => onChange(page + 1)}
      >
        Next
        <BrandIcon name="arrow" size={16} />
      </Button>
    </nav>
  );
}

// ============================================================
// MAIN ADMIN USERS PAGE
// ============================================================

export default function AdminUsersPage() {
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [selection, setSelection] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const confirmationRef = useRef(null);

  // ==========================================================
  // READ URL FILTERS
  // ==========================================================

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

  const controlsDisabled = updating || Boolean(selectedUser);

  // ==========================================================
  // LOAD USER ACCOUNTS
  // ==========================================================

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
          error: errorMessage(error, "Unable to load user accounts."),
        });
      }
    }

    void loadUsers();

    return () => controller.abort();
  }, [search, role, status, page, requestKey]);

  // Scroll to the account confirmation panel.

  useEffect(() => {
    if (selectedUser) {
      confirmationRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [selectedUser]);

  // ==========================================================
  // CONFIRMATION CONTROLS
  // ==========================================================

  function closeConfirmation() {
    if (actionLock.current) return;

    setSelection(null);
    setActionError("");
  }

  function selectUser(user) {
    if (actionLock.current || selectedUser || !canManageUser(user)) {
      return;
    }

    setActionError("");

    setSelection({
      key: requestKey,
      user,
    });
  }

  // ==========================================================
  // FILTER AND PAGINATION CONTROLS
  // ==========================================================

  function updateFilters(next) {
    if (actionLock.current || selectedUser) return;

    closeConfirmation();

    const params = new URLSearchParams();

    if (next.search) {
      params.set("search", next.search);
    }

    if (next.role) {
      params.set("role", next.role);
    }

    if (next.status) {
      params.set("isActive", next.status);
    }

    if (next.page > 1) {
      params.set("page", String(next.page));
    }

    setSearchParams(params);
  }

  function resetFilters() {
    updateFilters(EMPTY_FILTERS);
  }

  function refresh() {
    if (actionLock.current || selectedUser) return;

    closeConfirmation();

    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // UPDATE ACCOUNT STATUS
  // ==========================================================

  async function handleStatusUpdate() {
    if (actionLock.current || !canManageUser(selectedUser)) {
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

      // Reload authoritative account information.

      setAttempt((previous) => previous + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to update account status."));
    } finally {
      actionLock.current = false;
      setUpdating(false);
    }
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="admin-users-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page heading */}

      <PageHeader disabled={loading || controlsDisabled} onRefresh={refresh} />

      {/* Account protection information */}

      <AccountProtectionNotice />

      {/* Search and filtering */}

      <UserFilters
        key={filterKey}
        filters={{
          search,
          role,
          status,
        }}
        disabled={controlsDisabled}
        onApply={updateFilters}
        onClear={resetFilters}
      />

      {/* Explicit account status confirmation */}

      {selectedUser && (
        <div ref={confirmationRef} className="min-w-0 scroll-mt-28">
          <StatusConfirmation
            user={selectedUser}
            busy={updating}
            error={actionError}
            onConfirm={handleStatusUpdate}
            onCancel={closeConfirmation}
          />
        </div>
      )}

      {/* Results toolbar */}

      <ResultsToolbar
        loading={loading}
        error={error}
        total={pagination?.total}
        count={users.length}
        filtered={filtered}
        disabled={controlsDisabled}
        onReset={resetFilters}
      />

      {/* User listing */}

      <div aria-busy={loading} className="min-w-0">
        {loading ? (
          <UsersSkeleton />
        ) : error ? (
          <div className={`${CARD} flex flex-col gap-4`}>
            <h2 className="font-display !text-lg !font-extrabold !text-ink">
              User accounts unavailable
            </h2>

            <FormError message={error} />

            <Button
              variant="secondary"
              disabled={controlsDisabled}
              onClick={refresh}
              className="self-start"
            >
              <RefreshIcon />
              Try again
            </Button>
          </div>
        ) : users.length ? (
          <UserResults
            users={users}
            disabled={controlsDisabled}
            onStatusChange={selectUser}
          />
        ) : (
          <EmptyState
            filtered={filtered || page > 1}
            disabled={controlsDisabled}
            onReset={resetFilters}
          />
        )}
      </div>

      {/* Server-driven pagination */}

      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <Pagination
          page={page}
          pagination={pagination}
          disabled={controlsDisabled}
          onChange={(nextPage) =>
            updateFilters({
              search,
              role,
              status,
              page: nextPage,
            })
          }
        />
      )}

      {/* Account data preservation */}

      <aside
        className="
          flex min-w-0 items-start gap-3
          rounded-xl border border-brand/10
          bg-brand-soft p-4
        "
      >
        <BrandIcon
          name="info"
          size={19}
          className="mt-0.5 shrink-0 text-brand-text"
        />

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-xs font-bold text-brand-text">
            Account history and data preservation
          </p>

          <p className="text-xs leading-6 text-muted">
            Deactivating an account changes its access status without
            permanently deleting its records. Staff profile availability is
            managed separately through staff management.
          </p>
        </div>
      </aside>
    </section>
  );
}
