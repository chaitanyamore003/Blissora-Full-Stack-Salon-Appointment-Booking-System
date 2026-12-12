import { useRef } from "react";
import { useForm } from "react-hook-form";

import { api, getErrorInfo, parseValidationError } from "../../api/client.api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

import Button from "../../components/shared/Button";
import Card from "../../components/shared/Card";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";

const PASSWORD_FIELDS = new Set([
  "currentPassword",
  "newPassword",
  "confirmPassword",
]);

export default function PasswordPage() {
  const { logout } = useAuth();
  const { showToast } = useToast();

  const submitLock = useRef(false);

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values) {
    try {
      // Send only the fields required by the backend.
      await api.patch("/users/me/password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
    } catch (error) {
      const info = getErrorInfo(error);

      // Incorrect current password.
      if (info.errorCode === "INVALID_CREDENTIALS") {
        setError("currentPassword", {
          type: "server",
          message: "Current password is incorrect.",
        });

        return;
      }

      // Account deactivated during the current session.
      if (
        info.status === 403 &&
        ["ACCOUNT_INACTIVE", "ACCOUNT_DISABLED"].includes(info.errorCode)
      ) {
        showToast("Your account has been deactivated.", "error");
        await logout();
        return;
      }

      // Backend validation errors.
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

      // Network and unexpected server errors.
      setError("root", {
        type: "server",
        message: info.message,
      });

      return;
    }

    // Password change revokes existing refresh sessions.
    reset();

    showToast(
      "Password changed successfully. Please sign in again.",
      "success",
    );

    await logout();
  }

  // Prevent overlapping password change requests.
  async function submitPassword(event) {
    event.preventDefault();

    if (submitLock.current || !isDirty) return;

    submitLock.current = true;

    try {
      await handleSubmit(onSubmit)(event);
    } finally {
      submitLock.current = false;
    }
  }

  return (
    <section
      aria-labelledby="password-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Page heading */}
      <header className="flex flex-col gap-2">
        <h1
          id="password-title"
          className="
            font-display !text-2xl !font-bold
            !leading-tight !tracking-tight
            text-ink sm:!text-3xl
          "
        >
          Password & security
        </h1>

        <p className="text-sm leading-6 text-muted">
          Manage your password and keep your account secure.
        </p>
      </header>

      {/* Password change form */}
      <Card
        className="
          rounded-card border border-line
          bg-surface p-5 shadow-soft sm:p-6
        "
      >
        <form
          onSubmit={submitPassword}
          className="flex flex-col gap-6"
          aria-busy={isSubmitting}
          noValidate
        >
          <fieldset
            disabled={isSubmitting}
            className="grid min-w-0 max-w-lg gap-5"
          >
            <legend className="sr-only">Change your password</legend>

            <Input
              id="current-password"
              label="Current password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your current password"
              error={errors.currentPassword?.message}
              {...register("currentPassword", {
                required: "Current password is required.",
              })}
            />

            <Input
              id="new-password"
              label="New password"
              type="password"
              autoComplete="new-password"
              placeholder="Enter your new password"
              hint="At least 6 characters."
              error={errors.newPassword?.message}
              {...register("newPassword", {
                required: "New password is required.",
                minLength: {
                  value: 6,
                  message: "Password must be at least 6 characters.",
                },
              })}
            />

            <Input
              id="confirm-password"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              error={errors.confirmPassword?.message}
              {...register("confirmPassword", {
                required: "Please confirm your new password.",
                validate: (value) =>
                  value === getValues("newPassword") ||
                  "Passwords do not match.",
              })}
            />
          </fieldset>

          {errors.root?.message && <FormError message={errors.root.message} />}

          {/* Session information */}
          <div
            className="
              flex items-start gap-3
              rounded-xl border border-line
              bg-brand-soft p-4
            "
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mt-0.5 h-5 w-5 shrink-0 text-brand"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </svg>

            <p className="text-sm leading-6 text-muted">
              After changing your password, your existing refresh sessions will
              be revoked and you will need to sign in again.
            </p>
          </div>

          {/* Form actions */}
          <div
            className="
              flex flex-wrap items-center justify-end
              gap-3 border-t border-line pt-5
            "
          >
            <button
              type="button"
              onClick={() => reset()}
              disabled={!isDirty || isSubmitting}
              className="
                inline-flex min-h-[44px]
                items-center justify-center
                rounded-xl border border-line
                bg-surface px-4 py-2.5
                text-sm font-semibold text-muted
                transition-colors duration-200
                hover:bg-canvas hover:text-ink
                focus-visible:ring-2
                focus-visible:ring-brand
                focus-visible:ring-offset-2
                disabled:cursor-not-allowed
                disabled:opacity-50
                motion-reduce:transition-none
              "
            >
              Discard changes
            </button>

            <Button
              type="submit"
              loading={isSubmitting}
              disabled={!isDirty || isSubmitting}
            >
              Change password
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
