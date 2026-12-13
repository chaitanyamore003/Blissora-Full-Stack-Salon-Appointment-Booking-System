import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getRoleHome } from "../routes/rolePaths";

import BrandIcon from "../components/brand/BrandIcon";

const ROLE_ACTION_LABELS = {
  CUSTOMER: "My account",
  STAFF: "Staff dashboard",
  ADMIN: "Admin dashboard",
};

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-brand
  focus-visible:ring-offset-2 focus-visible:ring-offset-surface
`;

const BUTTON_BASE = `
  ${FOCUS}
  inline-flex min-h-[48px] items-center justify-center
  gap-2 rounded-xl px-5 py-3
  text-sm font-semibold
  transition-colors duration-200
  motion-reduce:transition-none
`;

const PRIMARY_BUTTON = `
  ${BUTTON_BASE}
  group border border-transparent
  bg-brand !text-brand-on
  hover:bg-brand-hover
`;

const SECONDARY_BUTTON = `
  ${BUTTON_BASE}
  border border-line bg-surface !text-ink
  hover:border-brand-accent
  hover:bg-brand-soft hover:!text-brand-text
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
        flex min-h-[65vh] w-full min-w-0
        items-center justify-center
        bg-canvas px-4 py-10
        font-sans text-ink
        sm:px-6 sm:py-16
      "
    >
      <div
        className="
          w-full max-w-xl rounded-panel
          border border-line bg-surface
          px-5 py-8 text-center shadow-card
          sm:px-10 sm:py-10
        "
      >
        {/* Access status */}
        <header className="flex flex-col items-center">
          <span
            aria-hidden="true"
            className="
              flex h-16 w-16 items-center justify-center
              rounded-2xl border border-brand-accent/20
              bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="lock" size={28} />
          </span>

          <span
            className="
              mt-6 inline-flex items-center gap-2
              rounded-full border border-line
              bg-canvas px-3 py-1.5
              text-xs font-semibold text-muted
            "
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-brand"
            />
            403 · Restricted access
          </span>

          <h1
            id="access-denied-title"
            className="
              mt-4 font-display !text-3xl
              !font-extrabold !leading-tight
              !tracking-headline !text-ink
              sm:!text-4xl
            "
          >
            Access denied.
          </h1>

          <p
            className="
              mt-4 max-w-md
              text-sm leading-7 text-muted
            "
          >
            {user
              ? "Your account does not have permission to open this page. Continue to your workspace or return to the home page."
              : "Sign in with an account that has permission to access this section."}
          </p>
        </header>

        {/* Role-aware navigation */}
        <nav
          aria-label="Access recovery options"
          className="
            mt-7 grid gap-3
            sm:grid-cols-2
          "
        >
          <Link to={destination} className={PRIMARY_BUTTON}>
            {actionLabel}

            <BrandIcon
              name="arrow"
              size={18}
              className="
                shrink-0 transition-transform duration-200
                group-hover:translate-x-0.5
                motion-reduce:transform-none
                motion-reduce:transition-none
              "
            />
          </Link>

          <Link to="/" className={SECONDARY_BUTTON}>
            <BrandIcon name="home" size={17} />
            Back to home
          </Link>
        </nav>

        {/* Account permissions */}
        <footer className="mt-7 border-t border-line pt-5">
          <p className="text-xs leading-6 text-muted">
            Access is based on the permissions assigned to your account.
          </p>
        </footer>
      </div>
    </section>
  );
}
