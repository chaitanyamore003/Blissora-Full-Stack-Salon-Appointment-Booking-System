import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";

import { useAuth } from "../../context/AuthContext";
import { getErrorInfo, parseValidationError } from "../../api/client.api";
import { getRoleHome } from "../../routes/rolePaths";

import Button from "../../components/shared/Button";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";

// ============================================================
// ALLOWED LOGIN DESTINATIONS
// ============================================================

const SHARED_ACCOUNT_PATHS = new Set([
  "/account",
  "/account/profile",
  "/account/password",
]);

const BOOKING_PATHS = new Set(["/booking", "/booking/confirmation"]);

const CUSTOMER_ACCOUNT_PATHS = new Set([
  "/account/appointments",
  "/account/reviews",
]);

const STAFF_WORKSPACE_PATHS = new Set([
  "/staff/dashboard",
  "/staff/appointments",
  "/staff/reviews",
]);

const ADMIN_WORKSPACE_PATHS = new Set([
  "/admin",
  "/admin/users",
  "/admin/services",
  "/admin/staff",
  "/admin/appointments",
  "/admin/scheduling",
]);

// ============================================================
// ROUTE VALIDATION
// ============================================================

function matchesAppointmentPath(pathname, pattern) {
  if (typeof pathname !== "string") return false;

  const match = pathname.match(pattern);

  return Boolean(match && Number.isSafeInteger(Number(match[1])));
}

function isCustomerAccountPath(pathname) {
  return (
    CUSTOMER_ACCOUNT_PATHS.has(pathname) ||
    matchesAppointmentPath(pathname, /^\/account\/appointments\/([1-9]\d*)$/)
  );
}

function isStaffWorkspacePath(pathname) {
  return (
    STAFF_WORKSPACE_PATHS.has(pathname) ||
    matchesAppointmentPath(pathname, /^\/staff\/appointments\/([1-9]\d*)$/)
  );
}

function isAdminWorkspacePath(pathname) {
  return (
    ADMIN_WORKSPACE_PATHS.has(pathname) ||
    matchesAppointmentPath(pathname, /^\/admin\/appointments\/([1-9]\d*)$/)
  );
}

// ============================================================
// ROLE-AWARE LOGIN REDIRECTION
// ============================================================

function getLoginDestination(role, from) {
  const defaultPath = getRoleHome(role);

  if (!from || typeof from.pathname !== "string") {
    return defaultPath;
  }

  const { pathname } = from;

  const allowed =
    SHARED_ACCOUNT_PATHS.has(pathname) ||
    pathname === defaultPath ||
    (role === "CUSTOMER" &&
      (BOOKING_PATHS.has(pathname) || isCustomerAccountPath(pathname))) ||
    (role === "STAFF" && isStaffWorkspacePath(pathname)) ||
    (role === "ADMIN" && isAdminWorkspacePath(pathname));

  if (!allowed) return defaultPath;

  return {
    pathname,

    search:
      typeof from.search === "string" && from.search.startsWith("?")
        ? from.search
        : "",

    hash:
      typeof from.hash === "string" && from.hash.startsWith("#")
        ? from.hash
        : "",
  };
}

// ============================================================
// CONTEXTUAL LOGIN INFORMATION
// ============================================================

function getLoginContext(pathname) {
  if (pathname === "/booking") {
    return {
      description: "Sign in to your customer account to continue your booking.",

      title: "Continue your appointment",

      message:
        "Your booking selections will be preserved. Availability will be checked again before completing your appointment.",
    };
  }

  if (pathname === "/booking/confirmation") {
    return {
      description: "Sign in to your customer account to view your booking.",

      title: "Booking confirmation",

      message: "Sign in to securely access your appointment confirmation.",
    };
  }

  if (isCustomerAccountPath(pathname)) {
    return {
      description: "Sign in to manage your Blissora appointments and reviews.",

      title: "Access your customer account",

      message:
        "You will return to your requested account page after signing in with your customer account.",
    };
  }

  if (isStaffWorkspacePath(pathname)) {
    return {
      description: "Sign in with your staff account to access your workspace.",

      title: "Professional workspace",

      message:
        "Manage your assigned appointments and customer feedback through your secure staff account.",
    };
  }

  if (isAdminWorkspacePath(pathname)) {
    return {
      description: "Sign in with your administrator account to continue.",

      title: "Administrator workspace",

      message:
        "Access salon operations, users, appointments and scheduling through your authorized administrator account.",
    };
  }

  return null;
}

// ============================================================
// CONTEXT NOTICE
// ============================================================

function LoginNotice({ context, workspaceLogin }) {
  if (!context) return null;

  return (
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
        {workspaceLogin ? (
          <>
            <path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z" />

            <path d="m9 12 2 2 4-4" />
          </>
        ) : (
          <>
            <rect x="3" y="5" width="18" height="16" rx="2" />

            <path d="M16 3v4M8 3v4M3 10h18" />

            <path d="m9 15 2 2 4-4" />
          </>
        )}
      </svg>

      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-xs font-semibold text-brand-text">{context.title}</p>

        <p className="text-xs leading-5 text-muted">{context.message}</p>
      </div>
    </div>
  );
}

// ============================================================
// LOGIN PAGE
// ============================================================

export default function LoginPage() {
  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from;

  const backgroundLocation = location.state?.backgroundLocation;

  const prefillEmail =
    typeof location.state?.email === "string" ? location.state.email : "";

  const loginContext = getLoginContext(from?.pathname);

  const workspaceLogin =
    isStaffWorkspacePath(from?.pathname) ||
    isAdminWorkspacePath(from?.pathname);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: prefillEmail,
      password: "",
    },
  });

  // ============================================================
  // AUTHENTICATION
  // ============================================================

  async function onSubmit(values) {
    try {
      const user = await login(values.email.trim(), values.password);

      navigate(getLoginDestination(user.role, from), {
        replace: true,
      });
    } catch (error) {
      const info = getErrorInfo(error);

      if (info.errorCode === "VALIDATION_ERROR") {
        const { fields, formError } = parseValidationError(info.message);

        const rootMessages = formError ? [formError] : [];

        Object.entries(fields).forEach(([field, message]) => {
          if (field === "email" || field === "password") {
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
      } else if (info.errorCode === "INVALID_CREDENTIALS") {
        setError("root", {
          message: "Invalid email or password.",
        });
      } else if (
        info.errorCode === "ACCOUNT_DISABLED" ||
        info.errorCode === "ACCOUNT_INACTIVE"
      ) {
        setError("root", {
          message: "Your account has been disabled.",
        });
      } else {
        // Display errors directly inside the modal.

        setError("root", {
          message: info.message || "Unable to sign in. Please try again.",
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
          SIGN IN
        </span>

        <h1
          className="
            font-display text-[32px] font-extrabold
            leading-[1.12] tracking-[-0.055em]
            !text-ink sm:text-[38px]
          "
        >
          Welcome back
          <span className="text-brand">.</span>
        </h1>

        <p className="text-sm leading-6 text-muted">
          {loginContext?.description || "Sign in to your Blissora account."}
        </p>
      </div>

      {/* ================================================== */}
      {/* CONTEXTUAL NOTICE */}
      {/* ================================================== */}

      <LoginNotice context={loginContext} workspaceLogin={workspaceLogin} />

      {/* ================================================== */}
      {/* LOGIN FORM */}
      {/* ================================================== */}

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

            setValueAs: (value) =>
              typeof value === "string" ? value.trim() : "",

            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: "Enter a valid email address.",
            },
          })}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password", {
            required: "Password is required.",
          })}
        />

        {/* ============================================== */}
        {/* FORGOT PASSWORD */}
        {/* ============================================== */}

        {!workspaceLogin && (
          <div className="-mt-2 flex justify-end">
            <Link
              to="/forgot-password"
              replace
              state={{
                from,
                backgroundLocation,
              }}
              className="
                rounded-sm text-xs font-semibold
                !text-brand-text underline-offset-4
                hover:underline
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-brand
                focus-visible:ring-offset-2
                focus-visible:ring-offset-surface
              "
            >
              Forgot password?
            </Link>
          </div>
        )}

        {errors.root?.message && <FormError message={errors.root.message} />}

        {/* Submit action */}

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          Sign in
        </Button>
      </form>

      {/* ================================================== */}
      {/* REGISTRATION / WORKSPACE GUIDANCE */}
      {/* ================================================== */}

      <div className="mt-5 border-t border-line pt-5">
        {workspaceLogin ? (
          <p className="text-center text-xs leading-5 text-muted">
            Workspace access requires an authorized staff or administrator
            account. Public registration creates customer accounts only.
          </p>
        ) : (
          <p className="text-center text-sm leading-6 text-muted">
            New to Blissora?{" "}
            <Link
              to="/register"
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
              Create an account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
