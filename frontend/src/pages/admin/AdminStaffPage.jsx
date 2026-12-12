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
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

const PAGE_SIZE = 10;

// ============================================================
// STYLES
// ============================================================

const CARD = `
  flex min-w-0 flex-col gap-5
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

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

const TEXT_LINK = `
  ${FOCUS}
  rounded font-semibold
  !text-brand-text hover:underline
`;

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

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function getPagination(data) {
  const total = parseInteger(data?.pagination?.total);

  const limit = parseInteger(data?.pagination?.limit) || PAGE_SIZE;

  const totalPages =
    parseInteger(data?.pagination?.totalPages) ??
    (total !== null ? Math.ceil(total / limit) : null);

  return { total, totalPages };
}

function getStaffName(staff) {
  return staff.user?.name || "Staff member";
}

function getInitials(name) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "S"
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
// PROFESSIONAL AVATAR
// ============================================================

function StaffAvatar({ name, large = false }) {
  return (
    <span
      aria-hidden="true"
      className={`
        flex shrink-0 items-center justify-center
        font-display font-extrabold tracking-tight
        ${
          large
            ? "h-16 w-16 rounded-2xl bg-brand text-xl text-brand-on"
            : "h-11 w-11 rounded-xl bg-brand-soft text-sm text-brand-text"
        }
      `}
    >
      {getInitials(name)}
    </span>
  );
}

// ============================================================
// STATUS BADGE
// ============================================================

function StatusBadge({ active, prefix }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        px-3 py-1.5 text-[11px] font-semibold
        ${
          active === true
            ? "bg-success-soft text-success"
            : active === false
              ? "bg-danger-soft text-danger"
              : "bg-secondary text-muted"
        }
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />
      {prefix}:{" "}
      {active === true ? "Active" : active === false ? "Inactive" : "Unknown"}
    </span>
  );
}

// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({ icon, title, description, danger = false }) {
  return (
    <header className="flex min-w-0 items-start gap-4">
      <span
        className={`
          flex h-12 w-12 shrink-0
          items-center justify-center rounded-xl
          ${
            danger
              ? "bg-danger-soft text-danger"
              : "bg-brand-soft text-brand-text"
          }
        `}
      >
        <BrandIcon name={icon} size={24} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <h2
          className={`
            font-display !text-xl
            !font-extrabold !tracking-tight
            ${danger ? "!text-danger" : "!text-ink"}
          `}
        >
          {title}
        </h2>

        {description && (
          <p className="text-sm leading-6 text-muted">{description}</p>
        )}
      </div>
    </header>
  );
}

// ============================================================
// INFORMATION NOTICE
// ============================================================

function InformationNotice({ title, children }) {
  return (
    <div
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
        {title && <p className="text-xs font-bold text-brand-text">{title}</p>}

        <div className="text-xs leading-6 text-muted">{children}</div>
      </div>
    </div>
  );
}

// ============================================================
// PAGINATION
// ============================================================

function Pagination({
  page,
  totalPages,
  disabled,
  onChange,
  label = "Pagination",
}) {
  return (
    <nav
      aria-label={label}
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
        Page <strong className="text-ink">{page}</strong>
        {totalPages !== null && ` of ${Math.max(1, totalPages)}`}
      </span>

      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || totalPages === null || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
        <BrandIcon name="arrow" size={16} />
      </Button>
    </nav>
  );
}

// ============================================================
// VERIFIED USER CARD
// ============================================================

function VerifiedUserCard({ user }) {
  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-success/20
        bg-success-soft p-4
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-success">
          <BrandIcon name="check" size={17} />
          User account verified
        </span>

        <StatusBadge active={user.isActive} prefix="Account" />
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <StaffAvatar name={user.name || "User"} />

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="break-words text-sm font-bold text-ink">
            {user.name || "Unnamed user"}
          </p>

          <p className="break-all text-xs text-muted">
            {user.email || "Email unavailable"}
          </p>

          <p className="text-xs font-medium text-muted">
            User #{user.id} · {user.role}
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// CREATE / EDIT STAFF PROFILE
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

  // ==========================================================
  // VERIFY LINKED USER ACCOUNT
  // ==========================================================

  async function verifyUser() {
    if (busy || checkingUser) return;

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

  // ==========================================================
  // SAVE STAFF PROFILE
  // ==========================================================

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
      ...(!editing && {
        userId: Number(userId),
      }),

      experienceYears,

      ...(bio.trim() && {
        bio: bio.trim(),
      }),
    });
  }

  return (
    <form onSubmit={handleSubmit} className={CARD}>
      <SectionHeading
        icon="user"
        title={editing ? "Edit staff profile" : "Create staff profile"}
        description={
          editing
            ? "Update the professional's information and experience."
            : "Create a professional profile linked to an existing user account."
        }
      />

      <fieldset
        disabled={busy || checkingUser}
        className="flex min-w-0 flex-col gap-6"
      >
        {/* Linked user account */}

        <section className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <h3 className="!text-sm !font-bold !text-ink">
              Linked user account
            </h3>

            <p className="text-xs leading-5 text-muted">
              Every professional profile belongs to an existing Blissora user
              account.
            </p>
          </div>

          {!editing ? (
            <>
              <div className="flex min-w-0 flex-col gap-2">
                <label
                  htmlFor="staff-linked-user-id"
                  className="text-sm font-semibold text-ink"
                >
                  Existing user ID
                  <span className="ml-1 text-brand-text">*</span>
                </label>

                <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
                  <input
                    id="staff-linked-user-id"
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

                  <Button
                    variant="secondary"
                    loading={checkingUser}
                    disabled={busy || checkingUser}
                    onClick={verifyUser}
                  >
                    {!checkingUser && <BrandIcon name="search" size={17} />}

                    {checkingUser ? "Verifying..." : "Verify user"}
                  </Button>
                </div>
              </div>

              <p className="text-xs leading-6 text-muted">
                Find the correct account ID in{" "}
                <Link to="/admin/users" className={TEXT_LINK}>
                  User management
                </Link>
                . The backend determines account eligibility and any required
                staff role assignment.
              </p>

              {verifiedUser && <VerifiedUserCard user={verifiedUser} />}
            </>
          ) : (
            <div
              className="
                flex min-w-0 items-center gap-4
                rounded-card border border-line
                bg-canvas p-4
              "
            >
              <StaffAvatar name={getStaffName(staff)} />

              <div className="flex min-w-0 flex-col gap-1.5">
                <p className="break-words text-sm font-bold text-ink">
                  {staff.user?.name || `User #${staff.userId}`}
                </p>

                <p className="break-all text-xs text-muted">
                  {staff.user?.email || "Email unavailable"}
                </p>

                <p className="text-xs text-muted">
                  User #{staff.userId} · Staff #{staff.id}
                </p>
              </div>

              <BrandIcon name="lock" size={19} className="ml-auto text-muted" />
            </div>
          )}
        </section>

        {/* Professional information */}

        <section className="flex min-w-0 flex-col gap-4 border-t border-line pt-5">
          <div className="flex flex-col gap-1.5">
            <h3 className="!text-sm !font-bold !text-ink">
              Professional information
            </h3>

            <p className="text-xs leading-5 text-muted">
              Configure the professional's experience and public profile
              information.
            </p>
          </div>

          <label className="flex min-w-0 flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              Years of experience
              <span className="ml-1 text-brand-text">*</span>
            </span>

            <input
              required
              type="number"
              min="0"
              step="1"
              value={experience}
              onChange={(event) => {
                setExperience(event.target.value);
                setValidationError("");
              }}
              placeholder="e.g. 5"
              className={FIELD}
            />
          </label>

          <label className="flex min-w-0 flex-col gap-2">
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">
                Professional biography
              </span>

              <span className="text-xs text-muted">Optional</span>
            </span>

            <textarea
              rows={5}
              value={bio}
              onChange={(event) => {
                setBio(event.target.value);
                setValidationError("");
              }}
              placeholder="Describe experience, expertise and professional background..."
              className={`${FIELD} resize-y leading-6`}
            />
          </label>

          {editing && (
            <InformationNotice>
              Leaving the biography blank retains the existing value.
            </InformationNotice>
          )}
        </section>
      </fieldset>

      <FormError message={validationError || error} />

      {/* Form actions */}

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button
          type="submit"
          loading={busy}
          disabled={busy || checkingUser || (!editing && !verifiedUser)}
        >
          {!busy && <BrandIcon name="check" size={17} />}

          {busy
            ? "Saving profile..."
            : editing
              ? "Save changes"
              : "Create staff profile"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </footer>
    </form>
  );
}

// ============================================================
// SELECTED PROFESSIONAL SUMMARY
// ============================================================

function ProfessionalSummary({ staff }) {
  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-4
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <StaffAvatar name={getStaffName(staff)} />

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="break-words text-sm font-bold text-ink">
            {getStaffName(staff)}
          </p>

          <p className="text-xs text-muted">Staff #{staff.id}</p>
        </div>
      </div>

      <StatusBadge active={staff.isActive} prefix="Profile" />
    </div>
  );
}

// ============================================================
// TREATMENT SELECTION CARD
// ============================================================

function TreatmentOption({ service, checked, disabled, onChange }) {
  return (
    <label
      className={`
        flex min-w-0 items-start gap-3
        rounded-card border p-4
        transition-colors duration-200
        motion-reduce:transition-none
        ${checked ? "border-brand bg-brand-soft" : "border-line bg-canvas"}
        ${
          disabled
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer hover:border-brand"
        }
      `}
    >
      <span className="relative mt-0.5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={onChange}
          className="peer sr-only"
        />

        <span
          aria-hidden="true"
          className={`
            flex h-5 w-5 items-center
            justify-center rounded-md border
            peer-focus-visible:ring-2
            peer-focus-visible:ring-brand
            peer-focus-visible:ring-offset-2
            peer-focus-visible:ring-offset-canvas
            ${
              checked
                ? "border-brand bg-brand text-brand-on"
                : "border-line-strong bg-surface"
            }
          `}
        >
          {checked && <BrandIcon name="check" size={15} />}
        </span>
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="break-words text-sm font-semibold text-ink">
          {service.name}
        </span>

        <span className="text-xs text-muted">
          {service.category || "Treatment"}
        </span>

        <span className="text-[11px] text-muted">Service #{service.id}</span>

        {service.isActive === false && (
          <span
            className="
              self-start rounded-full
              bg-danger-soft px-2.5 py-1
              text-[11px] font-semibold text-danger
            "
          >
            Inactive treatment
          </span>
        )}
      </span>

      <BrandIcon
        name="scissors"
        size={19}
        className={checked ? "text-brand-text" : "text-muted"}
      />
    </label>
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

  const originalIds = new Set(
    (assigned || []).map((service) => String(service.id)),
  );

  // ==========================================================
  // LOAD AVAILABLE TREATMENTS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadServices() {
      try {
        const data = await getAdminServices(
          {
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.services;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected services response.");
        }

        const pagination = getPagination(data);

        setResult({
          key: requestKey,
          services: records,
          totalPages: pagination.totalPages,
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

  // ==========================================================
  // TREATMENT SELECTION
  // ==========================================================

  function toggleService(id) {
    if (busy || !assigned) return;

    setValidationError("");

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
    if (busy || !assigned || !current || current.error) {
      return;
    }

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
      <SectionHeading
        icon="scissors"
        title="Assign treatments"
        description={`Select treatments that ${
          staff.user?.name || "this professional"
        } is qualified to provide.`}
      />

      <ProfessionalSummary staff={staff} />

      {!assigned && (
        <FormError message="Existing service assignments are unavailable. Refresh the staff listing before making changes." />
      )}

      {/* Assignment counter */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-4
          rounded-card border border-brand/20
          bg-brand-soft p-4
        "
      >
        <div className="flex min-w-0 items-center gap-4">
          <span
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl bg-brand
              text-xl font-extrabold text-brand-on
            "
          >
            {selected.size}
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-sm font-bold text-ink">
              {selected.size === 1
                ? "Treatment selected"
                : "Treatments selected"}
            </p>

            <p className="text-xs text-muted">
              Selections persist across pages.
            </p>
          </div>
        </div>

        <BrandIcon name="check" size={22} className="text-brand-text" />
      </div>

      {/* Existing assignments */}

      {!!assigned?.length && (
        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="!text-sm !font-bold !text-ink">
            Previously assigned treatments
          </h3>

          <p className="text-xs leading-5 text-muted">
            Select or deselect an existing assignment.
          </p>

          <div className="flex flex-wrap gap-2">
            {assigned.map((service) => {
              const checked = selected.has(String(service.id));

              return (
                <button
                  key={service.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={checked}
                  onClick={() => toggleService(service.id)}
                  className={`
                    ${FOCUS}
                    inline-flex items-center gap-2
                    rounded-full border px-3 py-2
                    text-xs font-semibold
                    transition-colors duration-200
                    disabled:opacity-50
                    motion-reduce:transition-none
                    ${
                      checked
                        ? "border-brand bg-brand-soft text-brand-text"
                        : "border-line bg-canvas text-muted hover:border-brand"
                    }
                  `}
                >
                  <BrandIcon name={checked ? "check" : "plus"} size={14} />

                  {service.name || `Service #${service.id}`}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Available treatments */}

      <div className="flex min-w-0 flex-col gap-4 border-t border-line pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="!text-sm !font-bold !text-ink">
            Available treatments
          </h3>

          <span className="text-xs text-muted">
            Select treatments to assign
          </span>
        </div>

        {!current ? (
          <div
            role="status"
            aria-label="Loading treatments"
            className="
              grid animate-pulse gap-3
              sm:grid-cols-2 motion-reduce:animate-none
            "
          >
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="
                  flex items-start gap-3
                  rounded-card border border-line
                  bg-canvas p-4
                "
              >
                <div className="h-5 w-5 shrink-0 rounded bg-secondary" />

                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <div className="h-4 w-3/4 rounded bg-line" />
                  <div className="h-3 w-1/2 rounded bg-secondary" />
                </div>
              </div>
            ))}
          </div>
        ) : current.error ? (
          <>
            <FormError message={current.error} />

            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setAttempt((value) => value + 1)}
              className="self-start"
            >
              Try again
            </Button>
          </>
        ) : (
          <>
            {services.length ? (
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                {services.map((service) => {
                  const id = String(service.id);

                  const checked = selected.has(id);

                  const disabled =
                    busy ||
                    !assigned ||
                    (service.isActive !== true &&
                      !checked &&
                      !originalIds.has(id));

                  return (
                    <TreatmentOption
                      key={service.id}
                      service={service}
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleService(service.id)}
                    />
                  );
                })}
              </div>
            ) : (
              <div
                className="
                  flex flex-col items-center gap-3
                  rounded-card border border-dashed
                  border-line-strong bg-canvas
                  p-8 text-center
                "
              >
                <BrandIcon name="scissors" size={27} className="text-muted" />

                <p className="text-sm text-muted">
                  No treatments returned for this page.
                </p>
              </div>
            )}

            {(page > 1 || current.totalPages > 1) && (
              <Pagination
                page={page}
                totalPages={current.totalPages}
                disabled={busy}
                label="Treatment assignment pagination"
                onChange={setPage}
              />
            )}
          </>
        )}
      </div>

      <InformationNotice title="Assignment behaviour">
        Saving replaces the current service assignments with your selected
        treatments. Previously assigned treatments remain selected unless you
        remove them. Inactive treatments cannot be newly assigned.
      </InformationNotice>

      <FormError message={validationError || error} />

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button
          loading={busy}
          disabled={busy || !assigned || !current || Boolean(current.error)}
          onClick={handleSave}
        >
          {!busy && <BrandIcon name="check" size={17} />}

          {busy ? "Saving assignments..." : "Save assignments"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </footer>
    </section>
  );
}

// ============================================================
// STAFF PROFILE CARD
// ============================================================

function StaffCard({ staff, disabled, onEdit, onAssign, onStatus }) {
  const name = getStaffName(staff);

  const services = Array.isArray(staff.services) ? staff.services : null;

  const experience = parseInteger(staff.experienceYears);

  return (
    <article
      className={`
        ${CARD}
        transition-colors duration-200
        hover:border-line-strong
        motion-reduce:transition-none
      `}
    >
      {/* Professional identity */}

      <div className="flex min-w-0 items-start gap-4">
        <StaffAvatar name={name} large />

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.12em] text-brand-text
            "
          >
            SALON PROFESSIONAL
          </span>

          <h2
            className="
              break-words font-display
              !text-xl !font-extrabold
              !tracking-tight !text-ink
            "
          >
            {name}
          </h2>

          <p className="text-xs text-muted">
            Staff #{staff.id} · User #{staff.userId}
          </p>
        </div>
      </div>

      {/* Separate account and profile statuses */}

      <div className="flex flex-wrap gap-2">
        <StatusBadge active={staff.isActive} prefix="Profile" />

        <StatusBadge active={staff.user?.isActive} prefix="Account" />
      </div>

      {/* Contact information */}

      <div
        className="
          flex min-w-0 flex-col gap-3
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex min-w-0 items-start gap-3">
          <BrandIcon name="mail" size={18} className="mt-0.5 text-brand-text" />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-muted">Email address</span>

            <span className="break-all text-xs font-semibold text-ink">
              {staff.user?.email || "Email unavailable"}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-3 border-t border-line pt-3">
          <BrandIcon name="user" size={18} className="mt-0.5 text-brand-text" />

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-muted">Phone number</span>

            <span className="break-words text-xs font-semibold text-ink">
              {staff.user?.phone || "Not provided"}
            </span>
          </div>
        </div>
      </div>

      {/* Experience and treatment count */}

      <div className="grid min-w-0 grid-cols-2 gap-3">
        <div
          className="
            flex min-w-0 flex-col gap-3
            rounded-card border border-line
            bg-canvas p-4
          "
        >
          <span
            className="
              flex h-9 w-9 items-center
              justify-center rounded-lg
              bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="sparkle" size={19} />
          </span>

          <span className="text-xs font-medium text-muted">Experience</span>

          <span className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {experience ?? "—"}

            {experience !== null && (
              <span className="ml-1 text-xs font-medium text-muted">
                {experience === 1 ? "year" : "years"}
              </span>
            )}
          </span>
        </div>

        <div
          className="
            flex min-w-0 flex-col gap-3
            rounded-card border border-line
            bg-canvas p-4
          "
        >
          <span
            className="
              flex h-9 w-9 items-center
              justify-center rounded-lg
              bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="scissors" size={19} />
          </span>

          <span className="text-xs font-medium text-muted">
            Assigned treatments
          </span>

          <span className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {services?.length ?? "—"}
          </span>
        </div>
      </div>

      {/* Professional biography */}

      <div className="flex min-w-0 flex-col gap-2">
        <h3 className="!text-xs !font-bold !text-ink">
          Professional biography
        </h3>

        <p className="whitespace-pre-line break-words text-sm leading-6 text-muted">
          {staff.bio || "No biography provided."}
        </p>
      </div>

      {/* Assigned treatments */}

      <div className="flex min-w-0 flex-col gap-3 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="!text-sm !font-bold !text-ink">Assigned treatments</h3>

          <span
            className="
              rounded-full bg-secondary
              px-2.5 py-1 text-xs
              font-semibold text-muted
            "
          >
            {services?.length ?? "—"}
          </span>
        </div>

        {services?.length ? (
          <div className="flex flex-wrap gap-2">
            {services.map((service) => (
              <span
                key={service.id}
                className={`
                  inline-flex max-w-full
                  items-center gap-1.5
                  rounded-full border px-3 py-1.5
                  text-xs font-medium
                  ${
                    service.isActive === false
                      ? "border-line bg-secondary text-muted"
                      : "border-brand/10 bg-brand-soft text-brand-text"
                  }
                `}
              >
                <BrandIcon name="scissors" size={12} />

                <span className="min-w-0 break-words">
                  {service.name || `Service #${service.id}`}

                  {service.isActive === false ? " (inactive)" : ""}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs leading-5 text-muted">
            {services
              ? "No treatments assigned."
              : "Service assignments unavailable."}
          </p>
        )}
      </div>

      {/* Management actions */}

      <footer className="mt-auto flex flex-col gap-3 border-t border-line pt-5">
        <Button
          disabled={disabled || !services}
          onClick={() => onAssign(staff)}
          fullWidth
        >
          <BrandIcon name="scissors" size={17} />
          Assign treatments
        </Button>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => onEdit(staff)}
            className="flex-1"
          >
            Edit profile
          </Button>

          {typeof staff.isActive === "boolean" && (
            <Button
              variant={staff.isActive ? "danger" : "secondary"}
              size="sm"
              disabled={disabled}
              onClick={() => onStatus(staff)}
              className={`
                flex-1
                ${
                  !staff.isActive
                    ? "!border-success/20 !bg-success-soft !text-success hover:!border-success"
                    : ""
                }
              `}
            >
              <BrandIcon name={staff.isActive ? "lock" : "check"} size={15} />

              {staff.isActive ? "Deactivate" : "Activate"}
            </Button>
          )}
        </div>
      </footer>
    </article>
  );
}

// ============================================================
// STAFF STATUS CONFIRMATION
// ============================================================

function StatusConfirmation({ staff, busy, error, onConfirm, onCancel }) {
  const activating = !staff.isActive;

  return (
    <section
      className={`
        ${CARD}
        ${activating ? "!border-success/20" : "!border-danger/20"}
      `}
    >
      <SectionHeading
        icon={activating ? "check" : "lock"}
        title={
          activating ? "Activate staff profile?" : "Deactivate staff profile?"
        }
        description={
          activating
            ? "Restore this professional's active profile availability."
            : "Remove this professional from active profile availability."
        }
        danger={!activating}
      />

      <ProfessionalSummary staff={staff} />

      <InformationNotice title="Profile and account access">
        Profile availability and linked user account access are managed
        separately. Historical appointment records will be preserved.
      </InformationNotice>

      <FormError message={error} />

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
            ? "Updating profile..."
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
// STAFF FILTERS
// ============================================================

function StaffFilters({ search, status, disabled, onApply }) {
  const [query, setQuery] = useState(search);
  const [active, setActive] = useState(status);

  const activeCount = Number(Boolean(search)) + Number(Boolean(status));

  function handleSubmit(event) {
    event.preventDefault();

    if (disabled) return;

    onApply(query.trim(), active, 1);
  }

  function resetFilters() {
    if (disabled) return;

    setQuery("");
    setActive("");

    onApply("", "", 1);
  }

  return (
    <form onSubmit={handleSubmit} className={CARD}>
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
              Search professionals
            </h2>

            <p className="text-xs leading-5 text-muted">
              Find staff profiles by search query and profile availability.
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

      <div className="grid min-w-0 gap-4 sm:grid-cols-[2fr_1fr]">
        {/* Search field */}

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            Search professionals
          </span>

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
              value={query}
              disabled={disabled}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search staff..."
              className={`${FIELD} pl-11`}
            />
          </span>
        </label>

        {/* Profile status */}

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-semibold text-ink">Profile status</span>

          <span className="relative min-w-0">
            <select
              value={active}
              disabled={disabled}
              onChange={(event) => setActive(event.target.value)}
              className={`
                ${FIELD}
                appearance-none pr-10
                [&>option]:bg-surface
                [&>option]:text-ink
              `}
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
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
      </div>

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button type="submit" disabled={disabled}>
          <BrandIcon name="search" size={17} />
          Apply filters
        </Button>

        <Button variant="secondary" disabled={disabled} onClick={resetFilters}>
          Reset filters
        </Button>
      </footer>
    </form>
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
  onRefresh,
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
            "Loading professionals..."
          ) : error ? (
            "Professionals unavailable"
          ) : (
            <>
              <strong className="font-bold text-ink">{total ?? count}</strong>{" "}
              professionals {total != null ? "found" : "loaded"}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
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

        <Button
          variant="secondary"
          size="sm"
          disabled={loading || disabled}
          onClick={onRefresh}
        >
          <RefreshIcon />
          Refresh
        </Button>
      </div>
    </div>
  );
}

// ============================================================
// LOADING SKELETON
// ============================================================

function StaffSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading staff profiles"
      className="
        grid min-w-0 animate-pulse gap-5
        xl:grid-cols-2 motion-reduce:animate-none
      "
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className={CARD}>
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 shrink-0 rounded-2xl bg-brand-soft" />

            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="h-3 w-1/2 rounded bg-secondary" />

              <div className="h-6 w-3/4 rounded bg-line" />

              <div className="h-3 w-1/3 rounded bg-secondary" />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="h-7 w-24 rounded-full bg-secondary" />

            <div className="h-7 w-24 rounded-full bg-secondary" />
          </div>

          <div className="h-28 rounded-card bg-secondary" />

          <div className="grid grid-cols-2 gap-3">
            <div className="h-28 rounded-card bg-secondary" />

            <div className="h-28 rounded-card bg-secondary" />
          </div>

          <div className="flex flex-col gap-3">
            <div className="h-4 w-1/3 rounded bg-line" />

            <div className="h-3 w-full rounded bg-secondary" />

            <div className="h-3 w-3/4 rounded bg-secondary" />
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="h-7 w-24 rounded-full bg-brand-soft" />

            <div className="h-7 w-28 rounded-full bg-brand-soft" />
          </div>

          <div className="flex flex-col gap-3 border-t border-line pt-5">
            <div className="h-11 rounded-xl bg-brand-soft" />

            <div className="grid grid-cols-2 gap-3">
              <div className="h-9 rounded-xl bg-secondary" />

              <div className="h-9 rounded-xl bg-secondary" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ filtered, disabled, onAction }) {
  return (
    <div
      className={`
        ${CARD}
        items-center py-14 text-center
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
        No professionals found
      </h2>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {filtered
          ? "Try adjusting your search or filters."
          : "Create a staff profile to begin building your Blissora professional team."}
      </p>

      <Button
        variant={filtered ? "secondary" : "primary"}
        disabled={disabled}
        onClick={onAction}
      >
        <BrandIcon name={filtered ? "arrow" : "plus"} size={18} />

        {filtered ? "View all professionals" : "Add professional"}
      </Button>
    </div>
  );
}

// ============================================================
// MAIN ADMIN STAFF PAGE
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

  // ==========================================================
  // READ URL FILTERS
  // ==========================================================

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
  const error = current?.error;

  const staff = current?.staff || [];
  const pagination = current?.pagination;

  const filtered = Boolean(search || status);

  const controlsDisabled = busy || Boolean(activePanel);

  // ==========================================================
  // LOAD STAFF PROFILES
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadStaff() {
      try {
        const data = await getAdminStaff(
          {
            ...(search && { search }),

            ...(status !== "" && {
              isActive: status === "true",
            }),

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

        setResult({
          key: requestKey,
          staff: records,
          pagination: getPagination(data),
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

  // Scroll to the currently selected editor.

  useEffect(() => {
    if (activePanel) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [activePanel]);

  // ==========================================================
  // MANAGEMENT PANEL CONTROLS
  // ==========================================================

  function closePanel() {
    if (actionLock.current) return;

    setPanel(null);
    setActionError("");
  }

  function openPanel(type, member = null) {
    if (actionLock.current || activePanel) return;

    setActionError("");

    setPanel({
      type,
      staff: member,
      key: requestKey,
    });
  }

  // ==========================================================
  // FILTER AND PAGINATION CONTROLS
  // ==========================================================

  function updateFilters(nextSearch, nextStatus, nextPage) {
    if (actionLock.current || activePanel) return;

    closePanel();

    const params = new URLSearchParams();

    if (nextSearch) {
      params.set("search", nextSearch);
    }

    if (nextStatus) {
      params.set("isActive", nextStatus);
    }

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    setSearchParams(params);
  }

  function resetFilters() {
    updateFilters("", "", 1);
  }

  function refresh() {
    if (actionLock.current || activePanel) return;

    closePanel();
    setAttempt((value) => value + 1);
  }

  // ==========================================================
  // STAFF MUTATIONS
  // ==========================================================

  async function performAction(action, message) {
    if (actionLock.current) return;

    actionLock.current = true;

    setBusy(true);
    setActionError("");

    try {
      await action();

      showToast(message, "success");

      setPanel(null);

      // Reload authoritative staff profile information.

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
      () =>
        updateAdminStaff(member.id, {
          isActive,
        }),

      isActive ? "Staff profile activated." : "Staff profile deactivated.",
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="admin-staff-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page heading */}

      <header className="flex flex-wrap items-start justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-3">
          <span
            className="
              text-[11px] font-bold uppercase
              tracking-eyebrow text-brand-text
            "
          >
            PROFESSIONAL MANAGEMENT
          </span>

          <h1
            id="admin-staff-title"
            className="
              font-display !text-3xl
              !font-extrabold !tracking-headline
              !text-ink sm:!text-4xl
            "
          >
            Staff management
            <span className="text-brand">.</span>
          </h1>

          <p className="max-w-xl text-sm leading-7 text-muted">
            Manage professional profiles, service assignments and staff
            availability within Blissora.
          </p>
        </div>

        <Button disabled={controlsDisabled} onClick={() => openPanel("create")}>
          <BrandIcon name="plus" size={19} />
          Add professional
        </Button>
      </header>

      {/* Management forms */}

      {activePanel && (
        <div ref={panelRef} className="min-w-0 scroll-mt-28">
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

      {/* Search and filtering */}

      <StaffFilters
        key={filterKey}
        search={search}
        status={status}
        disabled={controlsDisabled}
        onApply={updateFilters}
      />

      {/* Results toolbar */}

      <ResultsToolbar
        loading={loading}
        error={error}
        total={pagination?.total}
        count={staff.length}
        filtered={filtered}
        disabled={controlsDisabled}
        onRefresh={refresh}
        onReset={resetFilters}
      />

      {/* Staff profiles */}

      <div aria-busy={loading} className="min-w-0">
        {loading ? (
          <StaffSkeleton />
        ) : error ? (
          <div className={CARD}>
            <h2 className="font-display !text-lg !font-extrabold !text-ink">
              Professional profiles unavailable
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
        ) : staff.length ? (
          <div className="grid min-w-0 gap-5 xl:grid-cols-2">
            {staff.map((member) => (
              <StaffCard
                key={member.id}
                staff={member}
                disabled={controlsDisabled}
                onEdit={(record) => openPanel("edit", record)}
                onAssign={(record) => openPanel("assign", record)}
                onStatus={(record) => openPanel("status", record)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            filtered={filtered || page > 1}
            disabled={controlsDisabled}
            onAction={() =>
              filtered || page > 1 ? resetFilters() : openPanel("create")
            }
          />
        )}
      </div>

      {/* Server-driven pagination */}

      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <Pagination
          page={page}
          totalPages={pagination.totalPages}
          disabled={controlsDisabled}
          label="Staff pagination"
          onChange={(nextPage) => updateFilters(search, status, nextPage)}
        />
      )}

      {/* Account management information */}

      <InformationNotice title="Profile and account management">
        Staff profiles and user accounts have separate statuses. Manage account
        access through{" "}
        <Link to="/admin/users?role=STAFF" className={TEXT_LINK}>
          User management
        </Link>
        . Configure working schedules and leave periods through{" "}
        <Link to="/admin/scheduling" className={TEXT_LINK}>
          Scheduling management
        </Link>
        .
      </InformationNotice>
    </section>
  );
}
