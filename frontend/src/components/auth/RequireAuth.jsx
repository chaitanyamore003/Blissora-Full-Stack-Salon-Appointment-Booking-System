import { Link, Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import Loader from "../shared/Loader";

export default function RequireAuth({ children }) {
  const { loading, isAuthenticated, sessionError, retrySession } = useAuth();

  const location = useLocation();

  // Wait for authentication bootstrap before deciding
  // whether the user should have access.
  if (loading) {
    return <Loader fullScreen />;
  }

  // A temporary network or server failure does not
  // necessarily mean that the user's session has expired.
  if (!isAuthenticated && sessionError) {
    return <SessionRecovery onRetry={retrySession} location={location} />;
  }

  // Unauthenticated users must sign in.
  // Preserve their intended destination.
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Support both component wrapping and nested routes.
  return children ?? <Outlet />;
}

// ---------------------------------------------------------------------------
// Session recovery
// ---------------------------------------------------------------------------

function SessionRecovery({ onRetry, location }) {
  return (
    <section
      aria-labelledby="session-recovery-title"
      className="
        flex min-h-screen items-center justify-center
        bg-canvas px-4 py-12 font-sans text-ink
        supports-[height:100dvh]:min-h-dvh
      "
    >
      <div
        className="
          w-full max-w-[440px] rounded-panel
          border border-line bg-surface
          p-8 text-center shadow-soft sm:p-10
        "
      >
        {/* Connection icon */}
        <div
          className="
            mx-auto flex h-16 w-16 items-center
            justify-center rounded-2xl
            bg-brand-soft text-brand
          "
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-8 w-8"
            aria-hidden="true"
          >
            <path d="M20 7v5h-5" />
            <path d="M20 12a8 8 0 1 0-2.4 5.7" />
            <path d="M12 8v4l2 2" />
          </svg>
        </div>

        <p
          className="
            mt-6 text-[11px] font-semibold uppercase
            tracking-eyebrow text-brand
          "
        >
          Session recovery
        </p>

        <h1
          id="session-recovery-title"
          className="
            mt-3 font-display text-[28px]
            font-bold leading-tight
            tracking-headline text-ink
          "
        >
          Unable to restore your session.
        </h1>

        <p role="alert" className="mt-4 text-sm leading-7 text-muted">
          We couldn't connect to your existing session. Check your internet
          connection and try again, or sign in to start a new session.
        </p>

        {/* Recovery actions */}
        <div className="mt-7 space-y-3">
          <button
            type="button"
            onClick={() => void onRetry()}
            className="
              inline-flex min-h-12 w-full
              items-center justify-center gap-2
              rounded-xl bg-brand px-5 py-3
              text-sm font-semibold text-white
              transition-colors hover:bg-brand-hover
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-brand
              focus-visible:ring-offset-2
              motion-reduce:transition-none
            "
          >
            Try again
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M20 11a8 8 0 1 0-2.3 6" />
              <path d="M20 4v7h-7" />
            </svg>
          </button>

          <Link
            to="/login"
            replace
            state={{ from: location }}
            className="
              inline-flex min-h-12 w-full
              items-center justify-center
              rounded-xl border border-line
              bg-surface px-5 py-3
              text-sm font-semibold text-ink
              transition-colors hover:bg-brand-soft
              hover:text-brand
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-brand
              focus-visible:ring-offset-2
              motion-reduce:transition-none
            "
          >
            Sign in instead
          </Link>
        </div>

        <Link
          to="/"
          className="
            mt-6 inline-flex min-h-10 items-center
            rounded-sm text-sm font-medium text-muted
            transition-colors hover:text-brand
            focus-visible:outline-none
            focus-visible:ring-2 focus-visible:ring-brand
            focus-visible:ring-offset-4
          "
        >
          Back to home
        </Link>
      </div>
    </section>
  );
}
