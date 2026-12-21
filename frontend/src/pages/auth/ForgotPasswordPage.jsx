import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";

import { api, getErrorInfo, parseValidationError } from "../../api/client.api";

import Button from "../../components/shared/Button";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";

const FORGOT_FIELDS = new Set(["email"]);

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

export default function ForgotPasswordPage() {
  const location = useLocation();

  const from = location.state?.from;
  const backgroundLocation = location.state?.backgroundLocation;

  // When set, we swap the form for a "check your inbox" confirmation.
  const [sentTo, setSentTo] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: "" },
  });

  // ============================================================
  // REQUEST PASSWORD RESET
  // ============================================================

  async function onSubmit(values) {
    try {
      const email = values.email.trim();

      await api.post("/auth/forgot-password", { email });

      setSentTo(email);
    } catch (error) {
      const info = getErrorInfo(error);

      if (info.errorCode === "VALIDATION_ERROR") {
        const { fields, formError } = parseValidationError(info.message);

        const rootMessages = formError ? [formError] : [];

        Object.entries(fields).forEach(([field, message]) => {
          if (FORGOT_FIELDS.has(field)) {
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
            info.message || "Unable to send the reset email. Please try again.",
        });
      }
    }
  }

  // ============================================================
  // SUCCESS STATE
  // ============================================================

  if (sentTo) {
    return (
      <div className="w-full min-w-0 font-sans text-ink">
        <div className="flex flex-col gap-2">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.16em] text-brand-text
            "
          >
            CHECK YOUR INBOX
          </span>

          <h1
            className="
              font-display text-[32px] font-extrabold
              leading-[1.12] tracking-[-0.055em]
              !text-ink sm:text-[38px]
            "
          >
            Check your email
            <span className="text-brand">.</span>
          </h1>

          <p className="text-sm leading-6 text-muted">
            If an account exists for{" "}
            <span className="font-semibold break-all text-ink">{sentTo}</span>,
            we&apos;ve sent a password reset link. Open the link in the email to
            choose a new password.
          </p>
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className={linkClass}
          >
            Use a different email
          </button>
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
          FORGOT PASSWORD
        </span>

        <h1
          className="
            font-display text-[32px] font-extrabold
            leading-[1.12] tracking-[-0.055em]
            !text-ink sm:text-[38px]
          "
        >
          Reset your password
          <span className="text-brand">.</span>
        </h1>

        <p className="text-sm leading-6 text-muted">
          Enter the email associated with your account and we&apos;ll send you a
          link to reset your password.
        </p>
      </div>

      {/* Form */}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 flex flex-col gap-4"
        noValidate
      >
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email", {
            required: "Email is required.",
            setValueAs: (value) => value.trim(),
            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: "Enter a valid email address.",
            },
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
          Send reset link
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
