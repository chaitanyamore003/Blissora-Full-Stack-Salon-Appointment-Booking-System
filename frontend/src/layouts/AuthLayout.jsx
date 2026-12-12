import { useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import "../styles/auth-modal.css";

// ============================================================
// AUTHENTICATION HERO
// ============================================================

function AuthHero({ isRegister }) {
  return (
    <aside className="bl-auth-modal-hero">
      {/* Decorative elements */}

      <div className="bl-auth-orbit bl-auth-orbit-primary" aria-hidden="true" />

      <div
        className="bl-auth-orbit bl-auth-orbit-secondary"
        aria-hidden="true"
      />

      <div className="bl-auth-orbit bl-auth-orbit-outline" aria-hidden="true" />

      {/* Brand */}

      <div className="bl-auth-modal-brand">
        <img
          src={`${import.meta.env.BASE_URL || "/"}BlissoraLogo.png`}
          width={40}
          height={40}
          alt=""
        />

        <span>
          blissora<span>.</span>
        </span>
      </div>

      {/* Hero introduction */}

      <div className="bl-auth-hero-content">
        <div className="bl-auth-hero-badge">
          <span />
          BEAUTY MADE SIMPLE
        </div>

        <h2 className="bl-auth-hero-title">
          {isRegister ? (
            <>
              Your journey
              <br />
              starts <em>here.</em>
            </>
          ) : (
            <>
              A little time
              <br />
              for <em>you.</em>
            </>
          )}
        </h2>

        <p className="bl-auth-hero-description">
          {isRegister
            ? "Discover your favourite treatments, connect with professionals and make self-care part of your everyday life."
            : "Your next moment of relaxation is just an appointment away. Welcome back to Blissora."}
        </p>

        {/* Brand illustration */}

        <div className="bl-auth-hero-art" aria-hidden="true">
          <svg
            viewBox="0 0 320 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="160"
              cy="90"
              r="76"
              stroke="white"
              strokeOpacity="0.12"
            />

            <circle
              cx="160"
              cy="90"
              r="57"
              stroke="white"
              strokeOpacity="0.18"
            />

            <ellipse
              cx="160"
              cy="90"
              rx="126"
              ry="45"
              transform="rotate(-32 160 90)"
              stroke="#ff0049"
              strokeWidth="1.5"
            />

            <ellipse
              cx="160"
              cy="90"
              rx="126"
              ry="45"
              transform="rotate(32 160 90)"
              stroke="white"
              strokeOpacity="0.3"
            />

            <circle cx="160" cy="90" r="37" fill="#ff0049" />

            <path
              d="
                M160 64
                L167 83
                L186 90
                L167 97
                L160 116
                L153 97
                L134 90
                L153 83
                Z
              "
              fill="#111111"
            />

            <circle cx="58" cy="137" r="5" fill="#ff0049" />

            <circle cx="260" cy="40" r="4" fill="white" />
          </svg>
        </div>
      </div>

      {/* Hero footer */}

      <div className="bl-auth-hero-footer">
        <span>YOUR MOMENT. YOUR SCHEDULE.</span>

        <span className="bl-auth-hero-footer-line" />
      </div>
    </aside>
  );
}

// ============================================================
// AUTHENTICATION MODAL
// ============================================================

export default function AuthLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const dialogRef = useRef(null);
  const backdropPressed = useRef(false);

  const isRegister = location.pathname === "/register";

  // Open the modal and lock background scrolling.

  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Close and return to the original page.

  function closeModal() {
    const background = location.state?.backgroundLocation;

    if (background?.pathname) {
      navigate(
        {
          pathname: background.pathname,
          search: background.search || "",
          hash: background.hash || "",
        },
        { replace: true },
      );

      return;
    }

    navigate("/", { replace: true });
  }

  // Explicitly return to the landing page.

  function goHome() {
    navigate("/", { replace: true });
  }

  function handleCancel(event) {
    event.preventDefault();
    closeModal();
  }

  return (
    <dialog
      ref={dialogRef}
      className="bl-auth-modal"
      data-mode={isRegister ? "register" : "login"}
      aria-label={isRegister ? "Create an account" : "Sign in"}
      onCancel={handleCancel}
      onPointerDown={(event) => {
        backdropPressed.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (backdropPressed.current && event.target === event.currentTarget) {
          closeModal();
        }

        backdropPressed.current = false;
      }}
    >
      <div className="bl-auth-modal-panel">
        {/* LEFT — Branded hero */}

        <AuthHero isRegister={isRegister} />

        {/* RIGHT — Authentication form */}

        <div className="bl-auth-modal-form">
          <header className="bl-auth-modal-header">
            {/* Back to home */}

            <button
              type="button"
              onClick={goHome}
              className="bl-auth-modal-back"
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m12 19-7-7 7-7M5 12h14" />
              </svg>
              Back to home
            </button>

            {/* Close modal */}

            <button
              type="button"
              className="bl-auth-modal-close"
              aria-label="Close authentication popup"
              title="Close"
              onClick={closeModal}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          {/* Login or registration form */}

          <div className="bl-auth-modal-body">
            <div className="bl-auth-modal-form-inner">
              <Outlet />
            </div>
          </div>

          {/* Footer */}

          <div className="bl-auth-modal-footer">
            © {new Date().getFullYear()} Blissora
          </div>
        </div>
      </div>
    </dialog>
  );
}
