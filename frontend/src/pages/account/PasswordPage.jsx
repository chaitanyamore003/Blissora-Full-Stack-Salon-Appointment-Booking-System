import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { api, getErrorInfo, parseValidationError } from "../../api/client.api";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

import Button from "../../components/shared/Button";
import Card from "../../components/shared/Card";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";
import BrandIcon from "../../components/brand/BrandIcon";

// ============================================================
// CONFIGURATION
// ============================================================

const PASSWORD_FIELDS = new Set([
  "currentPassword",
  "newPassword",
  "confirmPassword",
]);

const MIN_PASSWORD_LENGTH = 6;

const DEFAULT_VALUES = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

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
        ACCOUNT PROTECTION
      </span>

      <h1
        id="password-title"
        className="
          font-display !text-3xl
          !font-extrabold !leading-tight
          !tracking-headline !text-ink
          sm:!text-4xl
        "
      >
        Password & security
        <span className="text-brand">.</span>
      </h1>

      <p className="max-w-xl text-sm leading-7 text-muted">
        Manage your password and keep your Blissora account secure.
      </p>
    </header>
  );
}

// ============================================================
// SECURITY OVERVIEW
// ============================================================

function SecurityOverview() {
  return (
    <Card className={CARD}>
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className="
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-2xl bg-brand text-brand-on
            "
          >
            <BrandIcon name="shield" size={28} />
          </span>

          <div className="flex min-w-0 flex-col gap-2">
            <span
              className="
                text-[10px] font-bold uppercase
                tracking-[0.12em] text-brand-text
              "
            >
              SIGN-IN SECURITY
            </span>

            <h2
              className="
                font-display !text-xl
                !font-extrabold !tracking-tight
                !text-ink
              "
            >
              Protect your account
            </h2>

            <p className="max-w-md text-sm leading-6 text-muted">
              Your password helps protect your personal information and access
              to your account.
            </p>
          </div>
        </div>

        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-brand-soft
            px-3 py-1.5 text-xs
            font-semibold text-brand-text
          "
        >
          <BrandIcon name="lock" size={14} />
          Password authentication
        </span>
      </div>
    </Card>
  );
}

// ============================================================
// PASSWORD VISIBILITY ICON
// ============================================================

function VisibilityIcon({ visible }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {visible ? (
        <>
          <path d="m3 3 18 18" />

          <path
            d="
              M10.6 10.7a2 2 0 0 0 2.7 2.7
              M9.9 5.2A11 11 0 0 1 12 5
              c6 0 10 7 10 7a18 18 0 0 1-2.2 2.9
              M6.3 6.3C3.5 8.2 2 12 2 12
              s4 7 10 7a10 10 0 0 0 4.1-.9
            "
          />
        </>
      ) : (
        <>
          <path
            d="
              M2 12s4-7 10-7
              10 7 10 7-4 7-10 7
              S2 12 2 12Z
            "
          />

          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

// ============================================================
// PASSWORD INPUT
// ============================================================

function PasswordInput({
  id,
  label,
  registration,
  autoComplete,
  placeholder,
  error,
  disabled,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>

        <button
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={id}
          disabled={disabled}
          onClick={() => setVisible((previous) => !previous)}
          className={`
            ${FOCUS}
            inline-flex min-h-[28px]
            items-center gap-1.5 rounded-lg
            px-2 py-1 text-xs font-medium
            text-muted transition-colors
            hover:bg-brand-soft hover:text-brand-text
            disabled:cursor-not-allowed
            disabled:opacity-50
            motion-reduce:transition-none
          `}
        >
          <VisibilityIcon visible={visible} />

          {visible ? "Hide" : "Show"}
        </button>
      </div>

      <Input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        placeholder={placeholder}
        aria-required="true"
        error={error}
        disabled={disabled}
        {...registration}
      />
    </div>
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

        <p className="text-xs leading-6 text-muted">{description}</p>
      </div>
    </header>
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

      {saving
        ? "Updating password"
        : dirty
          ? "Unsaved changes"
          : "No pending changes"}
    </span>
  );
}

// ============================================================
// PASSWORD REQUIREMENT ITEM
// ============================================================

function RequirementItem({ satisfied, children }) {
  return (
    <li className="flex min-w-0 items-center gap-2.5">
      <span
        className={`
          flex h-5 w-5 shrink-0
          items-center justify-center
          rounded-full
          ${
            satisfied
              ? "bg-success-soft text-success"
              : "border border-line-strong bg-surface text-muted"
          }
        `}
      >
        {satisfied ? (
          <BrandIcon name="check" size={13} />
        ) : (
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-line-strong"
          />
        )}
      </span>

      <span
        className={`
          text-xs leading-5
          ${satisfied ? "font-medium text-success" : "text-muted"}
        `}
      >
        <span className="sr-only">
          {satisfied ? "Satisfied: " : "Not yet satisfied: "}
        </span>

        {children}
      </span>
    </li>
  );
}

// ============================================================
// LIVE PASSWORD REQUIREMENTS
// ============================================================

function PasswordRequirements({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const requirements = [
    {
      label: "Current password entered",
      satisfied: currentPassword.length > 0,
    },
    {
      label: `New password contains at least ${MIN_PASSWORD_LENGTH} characters`,
      satisfied: newPassword.length >= MIN_PASSWORD_LENGTH,
    },
    {
      label: "New password and confirmation match",
      satisfied:
        newPassword.length > 0 &&
        confirmPassword.length > 0 &&
        newPassword === confirmPassword,
    },
  ];

  const completed = requirements.filter(
    (requirement) => requirement.satisfied,
  ).length;

  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4 sm:p-5
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BrandIcon name="shield" size={18} className="text-brand-text" />

          <h3 className="!text-sm !font-bold !text-ink">
            Password requirements
          </h3>
        </div>

        <span className="text-xs font-semibold tabular-nums text-muted">
          {completed}/{requirements.length} met
        </span>
      </div>

      {/* Requirements completion indicator */}

      <div
        role="progressbar"
        aria-label="Password form requirements met"
        aria-valuemin={0}
        aria-valuemax={requirements.length}
        aria-valuenow={completed}
        className="grid grid-cols-3 gap-2"
      >
        {requirements.map((requirement, index) => (
          <span
            key={requirement.label}
            aria-hidden="true"
            className={`
              h-1.5 rounded-full
              transition-colors duration-200
              motion-reduce:transition-none
              ${
                index < completed
                  ? completed === requirements.length
                    ? "bg-success"
                    : "bg-brand"
                  : "bg-line-strong"
              }
            `}
          />
        ))}
      </div>

      <ul className="flex flex-col gap-3">
        {requirements.map((requirement) => (
          <RequirementItem
            key={requirement.label}
            satisfied={requirement.satisfied}
          >
            {requirement.label}
          </RequirementItem>
        ))}
      </ul>

      <p className="border-t border-line pt-3 text-[11px] leading-5 text-muted">
        These checks verify the form requirements only. Your current password
        will be verified securely by the server when you submit the form.
      </p>
    </div>
  );
}

// ============================================================
// SESSION REVOCATION WARNING
// ============================================================

function SessionNotice() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-3
        rounded-xl border border-warning/20
        bg-warning-soft p-4
      "
    >
      <BrandIcon
        name="info"
        size={21}
        className="mt-0.5 shrink-0 text-warning"
      />

      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-sm font-bold text-warning">
          You will need to sign in again
        </p>

        <p className="text-xs leading-6 text-muted">
          Changing your password revokes your existing refresh sessions. You
          will be signed out of your current Blissora session and will need to
          sign in using your new password.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// SECURITY RECOMMENDATIONS
// ============================================================

const SECURITY_TIPS = [
  {
    icon: "lock",
    title: "Use a longer password",
    description:
      "Choose at least 15 characters for better protection, even though the minimum requirement is six.",
  },
  {
    icon: "shield",
    title: "Keep your password unique",
    description:
      "Avoid using the same password across multiple websites or applications.",
  },
  {
    icon: "user",
    title: "Avoid personal information",
    description:
      "Do not use your name, birthday or easily guessed personal details.",
  },
  {
    icon: "info",
    title: "Never share your credentials",
    description:
      "Keep your password private and consider using a trusted password manager.",
  },
];

function SecurityRecommendations() {
  return (
    <Card as="section" className={CARD}>
      <SectionHeading
        icon="shield"
        title="Security recommendations"
        description="Simple habits that help protect your account."
      />

      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        {SECURITY_TIPS.map((tip) => (
          <article
            key={tip.title}
            className="
              flex min-w-0 items-start gap-3
              rounded-card border border-line
              bg-canvas p-4
            "
          >
            <span
              className="
                flex h-9 w-9 shrink-0
                items-center justify-center
                rounded-lg bg-brand-soft
                text-brand-text
              "
            >
              <BrandIcon name={tip.icon} size={19} />
            </span>

            <div className="flex min-w-0 flex-col gap-1.5">
              <h3 className="!text-xs !font-bold !text-ink">{tip.title}</h3>

              <p className="text-xs leading-5 text-muted">{tip.description}</p>
            </div>
          </article>
        ))}
      </div>
    </Card>
  );
}

// ============================================================
// MAIN PASSWORD PAGE
// ============================================================

export default function PasswordPage() {
  const { logout } = useAuth();

  const { showToast } = useToast();

  const submitLock = useRef(false);

  const [visibilityKey, setVisibilityKey] = useState(0);

  const {
    register,
    handleSubmit,
    getValues,
    control,
    setError,
    clearErrors,
    reset,

    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: DEFAULT_VALUES,
  });

  // ==========================================================
  // LIVE FORM VALUES
  // ==========================================================

  const [currentPassword, newPassword, confirmPassword] = useWatch({
    control,
    name: ["currentPassword", "newPassword", "confirmPassword"],
  });

  // ==========================================================
  // RESET FORM AND PASSWORD VISIBILITY
  // ==========================================================

  function resetPasswordForm() {
    reset(DEFAULT_VALUES);

    setVisibilityKey((previous) => previous + 1);
  }

  // ==========================================================
  // UPDATE PASSWORD
  // ==========================================================

  async function onSubmit(values) {
    clearErrors("root");

    try {
      // Submit only the fields accepted by the backend.
      // Passwords are intentionally not trimmed.

      await api.patch("/users/me/password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
    } catch (error) {
      const info = getErrorInfo(error);

      // ======================================================
      // INCORRECT CURRENT PASSWORD
      // ======================================================

      if (info.errorCode === "INVALID_CREDENTIALS") {
        setError("currentPassword", {
          type: "server",
          message: "Current password is incorrect.",
        });

        return;
      }

      // ======================================================
      // ACCOUNT DEACTIVATED
      // ======================================================

      if (
        info.status === 403 &&
        ["ACCOUNT_INACTIVE", "ACCOUNT_DISABLED"].includes(info.errorCode)
      ) {
        resetPasswordForm();

        showToast("Your account has been deactivated.", "error");

        await logout();

        return;
      }

      // ======================================================
      // INVALID USER SESSION
      // ======================================================

      if (info.errorCode === "USER_NOT_FOUND") {
        resetPasswordForm();

        showToast(
          "Your session is no longer valid. Please sign in again.",
          "error",
        );

        await logout();

        return;
      }

      // ======================================================
      // SERVER-SIDE VALIDATION ERRORS
      // ======================================================

      if (info.errorCode === "VALIDATION_ERROR") {
        const { fields, formError } = parseValidationError(info.message);

        const rootMessages = formError ? [formError] : [];

        const entries = Object.entries(fields);

        for (const [field, message] of entries) {
          if (PASSWORD_FIELDS.has(field)) {
            setError(field, {
              type: "server",
              message,
            });
          } else {
            rootMessages.push(message);
          }
        }

        if (rootMessages.length || entries.length === 0) {
          setError("root", {
            type: "server",
            message: rootMessages.join(" ") || info.message,
          });
        }

        return;
      }

      // ======================================================
      // NETWORK AND UNEXPECTED SERVER ERRORS
      // ======================================================

      setError("root", {
        type: "server",
        message: info.message || "Unable to change your password.",
      });

      return;
    }

    // ========================================================
    // PASSWORD UPDATED SUCCESSFULLY
    // ========================================================

    resetPasswordForm();

    showToast(
      "Password changed successfully. Please sign in again.",
      "success",
    );

    // The backend revokes existing refresh sessions.
    // Clear the current frontend authentication session.

    await logout();
  }

  // ==========================================================
  // PREVENT DUPLICATE SUBMISSIONS
  // ==========================================================

  async function submitPassword(event) {
    event.preventDefault();

    if (submitLock.current || !isDirty) {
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
  // DISCARD CHANGES
  // ==========================================================

  function discardChanges() {
    if (submitLock.current || isSubmitting) {
      return;
    }

    resetPasswordForm();
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="password-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page heading */}

      <PageHeader />

      {/* Account security overview */}

      <SecurityOverview />

      {/* Password change form */}

      <Card className={CARD}>
        <form
          onSubmit={submitPassword}
          aria-busy={isSubmitting}
          noValidate
          className="flex min-w-0 flex-col gap-6"
        >
          {/* Form heading */}

          <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
            <SectionHeading
              icon="lock"
              title="Change password"
              description="Enter your current password and choose a new password."
            />

            <ChangesIndicator dirty={isDirty} saving={isSubmitting} />
          </div>

          {/* Password fields */}

          <fieldset
            key={visibilityKey}
            disabled={isSubmitting}
            className="flex min-w-0 flex-col gap-6"
          >
            <legend className="sr-only">Change your password</legend>

            {/* Current password */}

            <PasswordInput
              id="current-password"
              label="Current password"
              autoComplete="current-password"
              placeholder="Enter your current password"
              error={errors.currentPassword?.message}
              disabled={isSubmitting}
              registration={register("currentPassword", {
                required: "Current password is required.",
              })}
            />

            {/* New password */}

            <div className="grid min-w-0 gap-5 border-t border-line pt-5 sm:grid-cols-2">
              <PasswordInput
                id="new-password"
                label="New password"
                autoComplete="new-password"
                placeholder="Enter new password"
                error={errors.newPassword?.message}
                disabled={isSubmitting}
                registration={register("newPassword", {
                  required: "New password is required.",

                  minLength: {
                    value: MIN_PASSWORD_LENGTH,
                    message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
                  },
                })}
              />

              <PasswordInput
                id="confirm-password"
                label="Confirm new password"
                autoComplete="new-password"
                placeholder="Re-enter new password"
                error={errors.confirmPassword?.message}
                disabled={isSubmitting}
                registration={register("confirmPassword", {
                  required: "Please confirm your new password.",

                  validate: (value) =>
                    value === getValues("newPassword") ||
                    "Passwords do not match.",
                })}
              />
            </div>
          </fieldset>

          {/* Live validation checklist */}

          <PasswordRequirements
            currentPassword={currentPassword ?? ""}
            newPassword={newPassword ?? ""}
            confirmPassword={confirmPassword ?? ""}
          />

          {/* Session revocation information */}

          <SessionNotice />

          {/* Server-side form error */}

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
            <div className="flex min-w-0 items-center gap-2">
              <BrandIcon name="shield" size={17} className="text-brand-text" />

              <p className="text-xs leading-5 text-muted">
                Account password settings
              </p>
            </div>

            <div className="flex flex-col gap-3 min-[480px]:flex-row">
              <Button
                type="button"
                variant="secondary"
                disabled={!isDirty || isSubmitting}
                onClick={discardChanges}
              >
                Discard changes
              </Button>

              <Button
                type="submit"
                loading={isSubmitting}
                disabled={!isDirty || isSubmitting}
              >
                {!isSubmitting && <BrandIcon name="lock" size={17} />}

                {isSubmitting ? "Changing password..." : "Change password"}
              </Button>
            </div>
          </footer>
        </form>
      </Card>

      {/* Password security guidance */}

      <SecurityRecommendations />
    </section>
  );
}
