import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";

import { api, getErrorInfo, parseValidationError } from "../../api/client.api";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

import Button from "../../components/shared/Button";
import Card from "../../components/shared/Card";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";
import BrandIcon from "../../components/brand/BrandIcon";

// ============================================================
// STYLES
// ============================================================

const CARD = `
  flex min-w-0 flex-col gap-5
  !rounded-panel border border-line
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

const ROLE_LABELS = {
  CUSTOMER: "Customer account",
  STAFF: "Staff account",
  ADMIN: "Administrator account",
};

// ============================================================
// HELPERS
// ============================================================

function getInitials(name) {
  return (
    (name || "Blissora member")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "B"
  );
}

function getSessionFailureMessage({ status, errorCode }) {
  if (errorCode === "USER_NOT_FOUND") {
    return "Your session is no longer valid. Please sign in again.";
  }

  if (
    status === 403 &&
    (errorCode === "ACCOUNT_INACTIVE" || errorCode === "ACCOUNT_DISABLED")
  ) {
    return "Your account has been deactivated.";
  }

  return null;
}

// ============================================================
// PAGE HEADER
// ============================================================

function PageHeader() {
  return (
    <header className="flex min-w-0 flex-col gap-3">
      <span
        className="
          text-[11px] font-bold uppercase
          tracking-eyebrow text-brand-text
        "
      >
        PERSONAL INFORMATION
      </span>

      <h1
        id="profile-title"
        className="
          font-display !text-3xl
          !font-extrabold !leading-tight
          !tracking-headline !text-ink
          sm:!text-4xl
        "
      >
        Your profile
        <span className="text-brand">.</span>
      </h1>

      <p className="max-w-xl text-sm leading-7 text-muted">
        Manage your personal information and keep your contact details up to
        date.
      </p>
    </header>
  );
}

// ============================================================
// PROFILE IDENTITY CARD
// ============================================================

function ProfileIdentity({ user }) {
  const name = user?.name?.trim() || "Blissora member";

  const roleLabel = ROLE_LABELS[user?.role] || "Personal account";

  return (
    <Card className={CARD}>
      {/* Identity information */}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-5">
        <div className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden="true"
            className="
              flex h-16 w-16 shrink-0
              items-center justify-center
              rounded-2xl bg-brand
              font-display text-xl
              font-extrabold text-brand-on
              sm:h-20 sm:w-20 sm:text-2xl
            "
          >
            {getInitials(name)}
          </span>

          <div className="flex min-w-0 flex-col gap-2">
            <span
              className="
                text-[10px] font-bold uppercase
                tracking-[0.12em] text-brand-text
              "
            >
              BLISSORA MEMBER
            </span>

            <h2
              className="
                break-words font-display
                !text-xl !font-extrabold
                !tracking-tight !text-ink
                sm:!text-2xl
              "
            >
              {name}
            </h2>

            <p className="break-all text-xs leading-5 text-muted">
              {user?.email || "Email unavailable"}
            </p>
          </div>
        </div>

        <span
          className="
            inline-flex items-center gap-2
            rounded-full border border-brand/10
            bg-brand-soft px-3 py-2
            text-xs font-semibold text-brand-text
          "
        >
          <BrandIcon name="shield" size={15} />

          {roleLabel}
        </span>
      </div>

      {/* Account information */}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4">
        <span className="inline-flex items-center gap-2 text-xs text-muted">
          <BrandIcon name="user" size={16} className="text-brand-text" />
          Personal profile
        </span>

        <span className="inline-flex items-center gap-2 text-xs text-muted">
          <BrandIcon name="lock" size={16} className="text-brand-text" />
          Account settings
        </span>

        {typeof user?.isActive === "boolean" && (
          <span
            className={`
              inline-flex items-center gap-1.5
              rounded-full px-3 py-1.5
              text-[11px] font-semibold
              ${
                user.isActive
                  ? "bg-success-soft text-success"
                  : "bg-danger-soft text-danger"
              }
            `}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-current"
            />

            {user.isActive ? "Active account" : "Inactive account"}
          </span>
        )}
      </div>
    </Card>
  );
}

// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({ icon, title, description }) {
  return (
    <header className="flex min-w-0 items-start gap-3.5">
      <span
        className="
          flex h-11 w-11 shrink-0
          items-center justify-center
          rounded-xl bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name={icon} size={22} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <h2
          className="
            font-display !text-lg
            !font-extrabold !tracking-tight
            !text-ink
          "
        >
          {title}
        </h2>

        {description && (
          <p className="text-xs leading-6 text-muted">{description}</p>
        )}
      </div>
    </header>
  );
}

// ============================================================
// READ-ONLY ACCOUNT FIELD
// ============================================================

function ReadOnlyField({ label, value, icon = "lock" }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <dt className="flex items-center gap-2 text-sm font-semibold text-ink">
        {label}

        <BrandIcon name="lock" size={14} className="text-muted" />
      </dt>

      <dd
        className="
          flex min-h-[46px] min-w-0
          items-center gap-3 rounded-xl
          border border-line bg-secondary
          px-4 py-3
        "
      >
        <BrandIcon name={icon} size={18} className="text-muted" />

        <span className="min-w-0 break-all text-sm font-medium text-ink">
          {value || "Not available"}
        </span>
      </dd>
    </div>
  );
}

// ============================================================
// ACCOUNT INFORMATION
// ============================================================

function AccountInformation({ user }) {
  const roleLabel = ROLE_LABELS[user?.role] || "Personal account";

  return (
    <Card as="section" className={CARD}>
      <SectionHeading
        icon="shield"
        title="Account information"
        description="Your registered sign-in information and account permissions."
      />

      <dl className="grid min-w-0 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <ReadOnlyField
            label="Email address"
            value={user?.email}
            icon="mail"
          />
        </div>

        <ReadOnlyField label="Account type" value={roleLabel} icon="user" />

        <ReadOnlyField
          label="Account status"
          value={
            user?.isActive === true
              ? "Active"
              : user?.isActive === false
                ? "Inactive"
                : "Not available"
          }
          icon="shield"
        />
      </dl>

      {/* Read-only information notice */}

      <div
        className="
          flex min-w-0 items-start gap-3
          rounded-xl border border-line
          bg-canvas p-4
        "
      >
        <BrandIcon
          name="info"
          size={18}
          className="mt-0.5 shrink-0 text-brand-text"
        />

        <p className="text-xs leading-6 text-muted">
          Your sign-in email and account role cannot be changed through your
          personal profile settings.
        </p>
      </div>
    </Card>
  );
}

// ============================================================
// UNSAVED CHANGES INDICATOR
// ============================================================

function ChangesIndicator({ dirty, saving }) {
  return (
    <span
      role="status"
      className={`
        inline-flex items-center gap-1.5
        rounded-full px-3 py-1.5
        text-[11px] font-semibold
        ${
          saving
            ? "bg-secondary text-muted"
            : dirty
              ? "bg-warning-soft text-warning"
              : "bg-success-soft text-success"
        }
      `}
    >
      <BrandIcon name={saving ? "clock" : dirty ? "info" : "check"} size={14} />

      {saving ? "Saving changes" : dirty ? "Unsaved changes" : "Up to date"}
    </span>
  );
}

// ============================================================
// PROFILE FORM
// ============================================================

function ProfileForm({
  register,
  errors,
  isDirty,
  isSubmitting,
  onSubmit,
  onReset,
}) {
  return (
    <Card className={CARD}>
      <form
        onSubmit={onSubmit}
        aria-busy={isSubmitting}
        noValidate
        className="flex min-w-0 flex-col gap-6"
      >
        {/* Form heading */}

        <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
          <SectionHeading
            icon="user"
            title="Personal details"
            description="Update your name and contact information."
          />

          <ChangesIndicator dirty={isDirty} saving={isSubmitting} />
        </div>

        {/* Editable personal information */}

        <fieldset
          disabled={isSubmitting}
          className="grid min-w-0 gap-5 sm:grid-cols-2"
        >
          <legend className="sr-only">Edit personal details</legend>

          <Input
            id="profile-name"
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            aria-required="true"
            error={errors.name?.message}
            {...register("name", {
              required: "Name is required.",

              validate: (value) =>
                value.trim().length > 0 || "Name is required.",
            })}
          />

          <Input
            id="profile-phone"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            placeholder="Your phone number"
            hint="Optional contact information."
            error={errors.phone?.message}
            {...register("phone")}
          />
        </fieldset>

        {/* Profile information */}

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
            <p className="text-xs font-bold text-brand-text">
              Keep your information current
            </p>

            <p className="text-xs leading-6 text-muted">
              Your name and contact details are associated with your Blissora
              account and salon appointment records.
            </p>
          </div>
        </div>

        {/* Server-side form errors */}

        <FormError message={errors.root?.message} />

        {/* Form actions */}

        <footer
          className="
            flex min-w-0 flex-col gap-4
            border-t border-line pt-5
            sm:flex-row sm:flex-wrap
            sm:items-center sm:justify-between
          "
        >
          <span className="max-w-xs text-xs leading-5 text-muted">
            {isDirty
              ? "Save your changes to update your profile."
              : "Your saved information is displayed above."}
          </span>

          <div className="flex flex-col gap-3 min-[480px]:flex-row">
            <Button
              type="button"
              variant="secondary"
              disabled={!isDirty || isSubmitting}
              onClick={onReset}
            >
              Discard changes
            </Button>

            <Button
              type="submit"
              loading={isSubmitting}
              disabled={!isDirty || isSubmitting}
            >
              {!isSubmitting && <BrandIcon name="check" size={17} />}

              {isSubmitting ? "Saving changes..." : "Save changes"}
            </Button>
          </div>
        </footer>
      </form>
    </Card>
  );
}

// ============================================================
// PASSWORD AND SECURITY SHORTCUT
// ============================================================

function SecurityShortcut() {
  return (
    <section
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-5
        rounded-panel border border-brand/20
        bg-brand-soft p-5 sm:p-6
      "
    >
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand text-brand-on
          "
        >
          <BrandIcon name="lock" size={23} />
        </span>

        <div className="flex min-w-0 flex-col gap-2">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.12em] text-brand-text
            "
          >
            ACCOUNT PROTECTION
          </span>

          <h2
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Password & security
          </h2>

          <p className="max-w-sm text-xs leading-6 text-muted">
            Protect your account by using a strong, unique password.
          </p>
        </div>
      </div>

      <Link
        to="/account/password"
        className={`
          ${FOCUS}
          inline-flex min-h-[44px]
          items-center justify-center gap-2
          rounded-xl border border-line
          bg-surface px-4 py-2.5
          text-sm font-semibold !text-ink
          transition-colors duration-200
          hover:border-brand
          hover:!text-brand-text
          motion-reduce:transition-none
        `}
      >
        Change password
        <BrandIcon name="arrow" size={17} />
      </Link>
    </section>
  );
}

// ============================================================
// PROFILE LOADING SKELETON
// ============================================================

function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading your profile"
      className="
        flex min-w-0 animate-pulse
        flex-col gap-5
        motion-reduce:animate-none
      "
    >
      {/* Identity skeleton */}

      <Card className={CARD}>
        <div className="flex min-w-0 items-center gap-4">
          <div className="h-16 w-16 shrink-0 rounded-2xl bg-brand-soft sm:h-20 sm:w-20" />

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="h-3 w-32 rounded bg-secondary" />

            <div className="h-7 w-2/3 rounded bg-line" />

            <div className="h-3 w-3/4 rounded bg-secondary" />
          </div>
        </div>

        <div className="flex gap-4 border-t border-line pt-4">
          <div className="h-4 w-28 rounded bg-secondary" />

          <div className="h-4 w-24 rounded bg-secondary" />
        </div>
      </Card>

      {/* Personal details skeleton */}

      <Card className={CARD}>
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 shrink-0 rounded-xl bg-brand-soft" />

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="h-5 w-40 rounded bg-line" />

            <div className="h-3 w-2/3 rounded bg-secondary" />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {[0, 1].map((index) => (
            <div key={index} className="flex min-w-0 flex-col gap-2">
              <div className="h-4 w-24 rounded bg-line" />

              <div className="h-12 rounded-xl bg-secondary" />
            </div>
          ))}
        </div>

        <div className="h-20 rounded-xl bg-brand-soft" />

        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
          <div className="h-11 w-32 rounded-xl bg-secondary" />

          <div className="h-11 w-32 rounded-xl bg-brand-soft" />
        </div>
      </Card>

      {/* Account information skeleton */}

      <Card className={CARD}>
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-brand-soft" />

          <div className="h-5 w-44 rounded bg-line" />
        </div>

        <div className="flex flex-col gap-2">
          <div className="h-3 w-28 rounded bg-line" />

          <div className="h-12 rounded-xl bg-secondary" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-12 rounded-xl bg-secondary" />

          <div className="h-12 rounded-xl bg-secondary" />
        </div>
      </Card>
    </div>
  );
}

// ============================================================
// PROFILE ERROR STATE
// ============================================================

function ProfileError({ error, onRetry }) {
  return (
    <Card className={CARD}>
      <div className="flex min-w-0 items-start gap-4">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-danger-soft text-danger
          "
        >
          <BrandIcon name="info" size={23} />
        </span>

        <div className="flex min-w-0 flex-col gap-2">
          <h2
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Profile unavailable
          </h2>

          <p className="text-sm leading-6 text-muted">
            We couldn't retrieve your personal information.
          </p>
        </div>
      </div>

      <FormError message={error} />

      <Button variant="secondary" onClick={onRetry} className="self-start">
        Try again
        <BrandIcon name="arrow" size={17} />
      </Button>
    </Card>
  );
}

// ============================================================
// MAIN PROFILE PAGE
// ============================================================

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();

  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  const submitLock = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,

    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: {
      name: "",
      phone: "",
    },
  });

  // ==========================================================
  // LOAD AUTHENTICATED PROFILE
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      setLoading(true);
      setLoadError("");

      try {
        const response = await api.get("/users/me", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const me = response.data.data;

        setUser(me);

        reset({
          name: me.name ?? "",
          phone: me.phone ?? "",
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        const info = getErrorInfo(error);

        const sessionMessage = getSessionFailureMessage(info);

        if (sessionMessage) {
          showToast(sessionMessage, "error");

          void logout();

          return;
        }

        // Ordinary authentication and token refresh
        // failures remain managed by the API client.

        setLoadError(info.message || "Unable to load your profile.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => controller.abort();
  }, [loadAttempt, reset, setUser, showToast, logout]);

  // ==========================================================
  // UPDATE PROFILE
  // ==========================================================

  async function onSubmit(values) {
    clearErrors("root");

    try {
      const response = await api.patch("/users/me", {
        name: values.name.trim(),
        phone: values.phone.trim(),
      });

      const me = response.data.data;

      // Synchronize the updated profile across
      // the navbar, sidebar and account workspace.

      setUser(me);

      reset({
        name: me.name ?? "",
        phone: me.phone ?? "",
      });

      showToast("Profile updated successfully.", "success");
    } catch (error) {
      const info = getErrorInfo(error);

      const sessionMessage = getSessionFailureMessage(info);

      if (sessionMessage) {
        showToast(sessionMessage, "error");

        void logout();

        return;
      }

      // ======================================================
      // SERVER-SIDE VALIDATION ERRORS
      // ======================================================

      if (info.errorCode === "VALIDATION_ERROR") {
        const { fields, formError } = parseValidationError(info.message);

        const entries = Object.entries(fields);

        const formMessages = formError ? [formError] : [];

        for (const [field, message] of entries) {
          if (field === "name" || field === "phone") {
            setError(field, {
              type: "server",
              message,
            });
          } else {
            formMessages.push(message);
          }
        }

        if (formMessages.length || entries.length === 0) {
          setError("root", {
            type: "server",

            message: formMessages.join(" ") || info.message,
          });
        }

        return;
      }

      setError("root", {
        type: "server",

        message: info.message || "Unable to update your profile.",
      });
    }
  }

  // ==========================================================
  // PREVENT DUPLICATE SUBMISSIONS
  // ==========================================================

  async function submitProfile(event) {
    event.preventDefault();

    if (submitLock.current || !isDirty || loading) {
      return;
    }

    submitLock.current = true;

    try {
      await handleSubmit(onSubmit)(event);
    } finally {
      submitLock.current = false;
    }
  }

  // ==========================================================
  // DISCARD UNSAVED CHANGES
  // ==========================================================

  function discardChanges() {
    if (submitLock.current || isSubmitting) {
      return;
    }

    reset();
  }

  // ==========================================================
  // RETRY PROFILE REQUEST
  // ==========================================================

  function retryProfile() {
    setLoadAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="profile-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page introduction */}

      <PageHeader />

      {/* Profile content */}

      <div aria-busy={loading} className="flex min-w-0 flex-col gap-5">
        {loading ? (
          <ProfileSkeleton />
        ) : loadError ? (
          <ProfileError error={loadError} onRetry={retryProfile} />
        ) : (
          <>
            {/* Authenticated profile identity */}

            <ProfileIdentity user={user} />

            {/* Editable information */}

            <ProfileForm
              register={register}
              errors={errors}
              isDirty={isDirty}
              isSubmitting={isSubmitting}
              onSubmit={submitProfile}
              onReset={discardChanges}
            />

            {/* Read-only account information */}

            <AccountInformation user={user} />

            {/* Password management */}

            <SecurityShortcut />
          </>
        )}
      </div>
    </section>
  );
}
