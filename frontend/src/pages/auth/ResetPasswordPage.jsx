import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useForm } from "react-hook-form";

import { api, getErrorInfo, parseValidationError } from "../../api/client.api";

import { useToast } from "../../context/ToastContext";

import Button from "../../components/shared/Button";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";

const RESET_FIELDS = new Set(["password", "newPassword", "confirmPassword"]);

// Adjust these to match whatever your backend returns for an
// invalid / expired / already-used reset token.
const TOKEN_ERRORS = new Set([
  "INVALID_TOKEN",
  "TOKEN_EXPIRED",
  "EXPIRED_TOKEN",
  "RESET_TOKEN_INVALID",
]);

const linkClass = `
  rounded-sm font-semibold
  !text-brand-text underline-offset-4
  hover:underline
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

export default function ResetPasswordPage() {
  const { showToast } = useToast();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const from = location.state?.from;
  const backgroundLocation = location.state?.backgroundLocation;

  // Token is expected as `?token=...` on the reset URL.
  const token = searchParams.get("token");

  // True once we know the token is missing / expired / already used.
  const [invalidToken, setInvalidToken] = useState(!token);

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { password: "", confirmPassword: "" },
  });

  // ============================================================
  // INVALID / MISSING TOKEN STATE
  // ============================================================

  if (invalidToken) {
    return (
      <div className="w-full min-w-0 font-sans text-ink">
        <div className="flex flex-col gap-2">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.16em] text-brand-text
            "
          >
            INVALID RESET LINK
          </span>

          <h1
            className="
              font-display text-[32px] font-extrabold
              leading-[1.12] tracking-[-0.055em]
              !text-ink sm:text-[38px]
            "
          >
            This link is invalid
            <span className="text-brand">.</span>
          </h1>

          <p className="text-sm leading-6 text-muted">
            The password reset link is missing, expired, or has already been
            used. Request a new one to continue.
          </p>
        </div>

        <div className="mt-6">
          <Button
            type="button"
            fullWidth
            size="lg"
            onClick={() =>
              navigate("/forgot-password", {
                replace: true,
                state: { from, backgroundLocation },
              })
            }
          >
            Request a new link
          </Button>
        </div>

        <div className="mt-5 border-t border-line pt-5">
          <p className="text-center text-sm leading-6 text-muted">
            Remember your password?{" "}
            <Link
              to="/login"
              replace
              state={{ from, backgroundLocation }}
              className={linkClass}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    );
  }

  // ============================================================
  // SUBMIT NEW PASSWORD
  // ============================================================

  async function onSubmit(values) {
    try {
      // NOTE: adjust field name to match your backend (`password` vs `newPassword`).
      await api.post("/auth/reset-password", {
        token,
        password: values.password,
      });

      showToast("Password reset successfully. Please sign in.", "success");

      navigate("/login", {
        replace: true,
        state: { from, backgroundLocation },
      });
    } catch (error) {
      const info = getErrorInfo(error);

      if (TOKEN_ERRORS.has(info.errorCode)) {
        setInvalidToken(true);
        return;
      }

      if (info.errorCode === "VALIDATION_ERROR") {
        const { fields, formError } = parseValidationError(info.message);

        const rootMessages = formError ? [formError] : [];

        Object.entries(fields).forEach(([field, message]) => {
          if (RESET_FIELDS.has(field)) {
            setError(field, { type: "server", message });
          } else {
            rootMessages.push(message);
          }
        });

        if (rootMessages.length) {
          setError("root", { message: rootMessages.join(" ") });
        } else if (!Object.keys(fields).length) {
          setError("root", { message: info.message });
        }
      } else {
        setError("root", {
          message:
            info.message || "Unable to reset your password. Please try again.",
        });
      }
    }
  }

  // ============================================================
  // FORM STATE
  // ============================================================

  return (
    <div className="w-full min-w-0 font-sans text-ink">
      {/* Form heading */}

      <div className="flex flex-col gap-2">
        <span
          className="
            text-[10px] font-bold uppercase
            tracking-[0.16em] text-brand-text
          "
        >
          SET A NEW PASSWORD
        </span>

        <h1
          className="
            font-display text-[32px] font-extrabold
            leading-[1.12] tracking-[-0.055em]
            !text-ink sm:text-[38px]
          "
        >
          Choose a new password
          <span className="text-brand">.</span>
        </h1>

        <p className="text-sm leading-6 text-muted">
          Pick a strong password you haven&apos;t used before. You&apos;ll use
          it to sign in to Blissora.
        </p>
      </div>

      {/* Form */}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 flex flex-col gap-4"
        noValidate
      >
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          error={errors.password?.message}
          {...register("password", {
            required: "Password is required.",
            minLength: {
              value: 6,
              message: "Password must be at least 6 characters.",
            },
          })}
        />

        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword", {
            // Re-validate this field when `password` changes.
            deps: ["password"],
            required: "Please confirm your password.",
            validate: (value) =>
              value === watch("password") || "Passwords do not match.",
          })}
        />

        {errors.root?.message && <FormError message={errors.root.message} />}

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          Reset password
        </Button>
      </form>

      {/* Switch back to sign in */}

      <div className="mt-5 border-t border-line pt-5">
        <p className="text-center text-sm leading-6 text-muted">
          Remember your password?{" "}
          <Link
            to="/login"
            replace
            state={{ from, backgroundLocation }}
            className={linkClass}
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
