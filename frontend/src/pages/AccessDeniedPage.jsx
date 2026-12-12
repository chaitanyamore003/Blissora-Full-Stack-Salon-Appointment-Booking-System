import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getRoleHome } from "../routes/rolePaths";

const ROLE_ACTION_LABELS = {
  CUSTOMER: "My account",
  STAFF: "Staff dashboard",
  ADMIN: "Admin dashboard",
};

const PRIMARY_BUTTON = `
  inline-flex min-h-12 items-center justify-center
  gap-2 rounded-xl bg-brand px-6 py-3
  text-sm font-semibold !text-white
  transition-colors hover:bg-brand-hover
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-brand
  focus-visible:ring-offset-2
  motion-reduce:transition-none
`;

const SECONDARY_BUTTON = `
  inline-flex min-h-12 items-center justify-center
  rounded-xl border border-line bg-surface
  px-6 py-3 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft hover:!text-brand
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-brand
  focus-visible:ring-offset-2
  motion-reduce:transition-none
`;

export default function AccessDeniedPage() {
  const { user } = useAuth();

  const destination = user ? getRoleHome(user.role) : "/login";

  const actionLabel = user
    ? ROLE_ACTION_LABELS[user.role] || "My account"
    : "Sign in";

  return (
    <section
      aria-labelledby="access-denied-title"
      className="
        flex min-h-[65vh] items-center
        justify-center bg-canvas
        px-4 py-16 sm:px-6 sm:py-24
      "
    >
      <div className="w-full max-w-lg text-center">
        {/* Security icon */}
        <div
          className="
            mx-auto flex h-20 w-20
            items-center justify-center
            rounded-3xl border border-brand-accent/30
            bg-brand-soft text-brand
          "
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-9 w-9"
            aria-hidden="true"
            focusable="false"
          >
            <path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z" />

            <rect x="9" y="11" width="6" height="5" rx="1" />

            <path d="M10 11V9a2 2 0 0 1 4 0v2" />
          </svg>
        </div>

        {/* Error information */}
        <p
          className="
            mt-8 text-xs font-semibold uppercase
            tracking-eyebrow text-brand
          "
        >
          Error 403 · Restricted access
        </p>

        <h1
          id="access-denied-title"
          className="
            mt-3 font-display text-4xl
            font-bold tracking-headline
            text-ink sm:text-5xl
          "
        >
          Access denied.
        </h1>

        <p
          className="
            mx-auto mt-5 max-w-md
            text-sm leading-7 text-muted
            sm:text-base
          "
        >
          {user
            ? "Your account does not have permission to access this section. Return to your authorized workspace or continue exploring Blissora."
            : "This section requires an authorized account. Please sign in to continue."}
        </p>

        {/* Role-aware navigation actions */}
        <div
          className="
            mt-8 flex flex-col justify-center
            gap-3 sm:flex-row
          "
        >
          <Link to={destination} className={PRIMARY_BUTTON}>
            {actionLabel}

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M4.5 12h15m-6-6 6 6-6 6" />
            </svg>
          </Link>

          <Link to="/" className={SECONDARY_BUTTON}>
            Back to home
          </Link>
        </div>

        <div className="mx-auto mt-10 h-px w-16 bg-line" />

        <p className="mt-5 text-xs leading-6 text-muted">
          Access is determined by your account permissions.
        </p>
      </div>
    </section>
  );
}
