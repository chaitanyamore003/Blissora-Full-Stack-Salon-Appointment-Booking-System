import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";

import { api, getErrorInfo, parseValidationError } from "../../api/client.api";

import { useToast } from "../../context/ToastContext";

import Button from "../../components/shared/Button";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";

const REGISTER_FIELDS = new Set(["name", "email", "phone", "password"]);

const BOOKING_PATHS = new Set(["/booking", "/booking/confirmation"]);

export default function RegisterPage() {
  const { showToast } = useToast();

  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from;
  const backgroundLocation = location.state?.backgroundLocation;

  const isBookingFlow = BOOKING_PATHS.has(from?.pathname);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
    },
  });

  // ============================================================
  // REGISTRATION
  // ============================================================

  async function onSubmit(values) {
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      };

      const phone = values.phone?.trim();

      if (phone) {
        payload.phone = phone;
      }

      // The backend automatically assigns the CUSTOMER role.
      await api.post("/auth/register", payload);

      showToast(
        isBookingFlow
          ? "Account created. Sign in to continue your booking."
          : "Account created. Please sign in.",
        "success",
      );

      // Preserve booking destination and modal background.
      navigate("/login", {
        replace: true,
        state: {
          email: payload.email,
          from,
          backgroundLocation,
        },
      });
    } catch (error) {
      const info = getErrorInfo(error);

      if (info.errorCode === "USER_EXISTS") {
        setError(
          "email",
          {
            message: "An account with this email already exists.",
          },
          { shouldFocus: true },
        );
      } else if (info.errorCode === "VALIDATION_ERROR") {
        const { fields, formError } = parseValidationError(info.message);

        const rootMessages = formError ? [formError] : [];

        Object.entries(fields).forEach(([field, message]) => {
          if (REGISTER_FIELDS.has(field)) {
            setError(field, {
              type: "server",
              message,
            });
          } else {
            rootMessages.push(message);
          }
        });

        if (rootMessages.length) {
          setError("root", {
            message: rootMessages.join(" "),
          });
        } else if (!Object.keys(fields).length) {
          setError("root", {
            message: info.message,
          });
        }
      } else {
        // Display errors inside the modal instead of behind it.
        setError("root", {
          message:
            info.message || "Unable to create your account. Please try again.",
        });
      }
    }
  }

  return (
    <div className="w-full min-w-0 font-sans text-ink">
      {/* ================================================== */}
      {/* FORM HEADING */}
      {/* ================================================== */}

      <div className="flex flex-col gap-2">
        <span
          className="
            text-[10px] font-bold uppercase
            tracking-[0.16em] text-brand-text
          "
        >
          GET STARTED
        </span>

        <h1
          className="
            font-display text-[32px] font-extrabold
            leading-[1.12] tracking-[-0.055em]
            !text-ink sm:text-[38px]
          "
        >
          Create your account
          <span className="text-brand">.</span>
        </h1>

        <p className="text-sm leading-6 text-muted">
          {isBookingFlow
            ? "Create your account to continue your appointment."
            : "Enter your details to get started with Blissora."}
        </p>
      </div>

      {/* ================================================== */}
      {/* BOOKING CONTEXT */}
      {/* ================================================== */}

      {isBookingFlow && (
        <div
          className="
            mt-4 flex items-start gap-3
            rounded-xl border border-brand/20
            bg-brand-soft p-3
          "
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="mt-0.5 h-5 w-5 shrink-0 text-brand-text"
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />

            <path d="M16 3v4M8 3v4M3 10h18" />

            <path d="m9 15 2 2 4-4" />
          </svg>

          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-semibold text-brand-text">
              Your booking selections are saved
            </p>

            <p className="text-xs leading-5 text-muted">
              Create your account and sign in to continue your booking.
              Availability will be checked again.
            </p>
          </div>
        </div>
      )}

      {/* ================================================== */}
      {/* REGISTRATION FORM */}
      {/* ================================================== */}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 flex flex-col gap-4"
        noValidate
      >
        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Enter your full name"
          error={errors.name?.message}
          {...register("name", {
            required: "Name is required.",
            setValueAs: (value) => value.trim(),
          })}
        />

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

        <Input
          label="Phone number (optional)"
          type="tel"
          autoComplete="tel"
          placeholder="Enter your phone number"
          error={errors.phone?.message}
          {...register("phone")}
        />

        <Input
          label="Password"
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

        {errors.root?.message && <FormError message={errors.root.message} />}

        {/* Submit action */}

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          Create account
        </Button>
      </form>

      {/* ================================================== */}
      {/* SWITCH TO SIGN IN */}
      {/* ================================================== */}

      <div className="mt-5 border-t border-line pt-5">
        <p className="text-center text-sm leading-6 text-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            replace
            state={{
              from,
              backgroundLocation,
            }}
            className="
              rounded-sm font-semibold
              !text-brand-text underline-offset-4
              hover:underline
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-brand
              focus-visible:ring-offset-2
              focus-visible:ring-offset-surface
            "
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
