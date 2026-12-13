import { useEffect, useState } from "react";

const SESSION_KEY = "blissora-preloader-seen";

const INTRO_DURATION = 3500;
const EXIT_DURATION = 650;

const LOGO_URL = `${import.meta.env.BASE_URL || "/"}Blissora_Logo_full.png`;

// Prevent duplicate requests in React Strict Mode.
let backendWakeStarted = false;

// ============================================================
// BACKEND WAKE-UP
// ============================================================

function wakeBackend() {
  if (backendWakeStarted) return;

  const apiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");

  if (!apiBase) return;

  const healthUrl = /\/api\/v1$/i.test(apiBase)
    ? `${apiBase}/health`
    : `${apiBase}/api/v1/health`;

  backendWakeStarted = true;

  // Non-blocking request to wake the Render backend.
  void fetch(healthUrl, {
    method: "GET",
    cache: "no-store",
    credentials: "omit",
  }).catch(() => {
    // The landing page remains usable if Render is sleeping.
  });
}

// ============================================================
// SESSION STORAGE
// ============================================================

function hasSeenPreloader() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "true";
  } catch {
    return false;
  }
}

function markPreloaderSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "true");
  } catch {
    // Continue normally when sessionStorage is unavailable.
  }
}

// ============================================================
// PRELOADER COMPONENT
// ============================================================

export default function Preloader() {
  const [visible, setVisible] = useState(() => !hasSeenPreloader());

  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;

    // Wake Render as soon as the preloader appears.
    wakeBackend();

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      markPreloaderSeen();
      setVisible(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, INTRO_DURATION);

    const removeTimer = window.setTimeout(() => {
      markPreloaderSeen();
      setVisible(false);
    }, INTRO_DURATION + EXIT_DURATION);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <>
      <style>
        {`
          /* ===============================================
             ANIMATIONS
          =============================================== */

          @keyframes bl-preloader-fade-up {
            0% {
              opacity: 0;
              transform: translateY(24px);
              filter: blur(6px);
            }

            100% {
              opacity: 1;
              transform: translateY(0);
              filter: blur(0);
            }
          }

          @keyframes bl-preloader-logo-reveal {
            0% {
              opacity: 0;
              transform: translateY(24px) scale(0.88);
            }

            65% {
              opacity: 1;
              transform: translateY(-4px) scale(1.025);
            }

            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          @keyframes bl-preloader-glow {
            0%, 100% {
              opacity: 0.42;
              transform: translate(-50%, -50%) scale(0.95);
            }

            50% {
              opacity: 0.85;
              transform: translate(-50%, -50%) scale(1.12);
            }
          }

          @keyframes bl-preloader-ring {
            0% {
              transform: rotate(0deg);
            }

            100% {
              transform: rotate(360deg);
            }
          }

          @keyframes bl-preloader-progress {
            0% {
              transform: scaleX(0);
            }

            100% {
              transform: scaleX(1);
            }
          }

          @keyframes bl-preloader-dot {
            0%, 100% {
              opacity: 0.4;
              transform: scale(0.8);
            }

            50% {
              opacity: 1;
              transform: scale(1.2);
            }
          }

          @keyframes bl-preloader-exit {
            0% {
              opacity: 1;
              transform: translateY(0);
              border-radius: 0;
            }

            100% {
              opacity: 1;
              transform: translateY(-105%);
              border-radius: 0 0 48% 48%;
            }
          }

          /* ===============================================
             MAIN OVERLAY
          =============================================== */

          .bl-preloader {
            position: fixed;
            inset: 0;
            z-index: 99999;

            display: flex;
            align-items: center;
            justify-content: center;

            min-height: 100dvh;
            width: 100%;

            overflow: hidden;
            isolation: isolate;

            background: #101010;
            color: #ffffff;
          }

          .bl-preloader::before {
            content: "";

            position: absolute;
            inset: 0;

            background:
              radial-gradient(
                circle at 50% 46%,
                rgba(255, 0, 73, 0.08),
                transparent 45%
              ),
              radial-gradient(
                circle at 12% 92%,
                rgba(255, 0, 73, 0.045),
                transparent 35%
              );

            pointer-events: none;
          }

          .bl-preloader--exiting {
            animation:
              bl-preloader-exit
              ${EXIT_DURATION}ms
              cubic-bezier(0.76, 0, 0.24, 1)
              forwards;

            pointer-events: none;
          }

          /* ===============================================
             AMBIENT BACKGROUND
          =============================================== */

          .bl-preloader__ambient {
            position: absolute;
            top: 50%;
            left: 50%;

            width: min(85vw, 650px);
            aspect-ratio: 1;

            border-radius: 50%;

            background:
              radial-gradient(
                circle,
                rgba(255, 0, 73, 0.12) 0%,
                rgba(255, 0, 73, 0.045) 35%,
                transparent 72%
              );

            filter: blur(12px);

            animation:
              bl-preloader-glow
              5s ease-in-out infinite;

            pointer-events: none;
          }

          .bl-preloader__ring {
            position: absolute;
            top: 50%;
            left: 50%;

            width: min(70vw, 430px);
            aspect-ratio: 1;

            border: 1px solid rgba(255, 255, 255, 0.065);
            border-radius: 50%;

            transform: translate(-50%, -50%);

            pointer-events: none;
          }

          .bl-preloader__ring::after {
            content: "";

            position: absolute;
            inset: -1px;

            border: 1px solid transparent;
            border-top-color: rgba(255, 0, 73, 0.45);
            border-radius: 50%;

            animation:
              bl-preloader-ring 12s linear infinite;
          }

          /* ===============================================
             TOP LABEL
          =============================================== */

          .bl-preloader__top {
            position: absolute;

            top: clamp(24px, 5vh, 48px);
            left: 0;
            right: 0;

            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;

            font-family:
              "Plus Jakarta Sans", sans-serif;

            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.22em;
            text-transform: uppercase;

            color: rgba(255, 255, 255, 0.4);

            animation:
              bl-preloader-fade-up
              900ms 250ms both;
          }

          .bl-preloader__top-line {
            width: 26px;
            height: 1px;
            background: #ff0049;
          }

          /* ===============================================
             CENTER CONTENT
          =============================================== */

          .bl-preloader__content {
            position: relative;
            z-index: 2;

            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;

            width: min(90%, 500px);

            text-align: center;
          }

          /* ===============================================
             LOGO CONTAINER
          =============================================== */

          .bl-preloader__logo-wrap {
            position: relative;

            display: flex;
            align-items: center;
            justify-content: center;

            width: 174px;
            height: 174px;

            margin-bottom: 35px;

            animation:
              bl-preloader-logo-reveal
              1100ms
              cubic-bezier(0.16, 1, 0.3, 1)
              both;
          }

          .bl-preloader__logo-frame {
            position: relative;

            display: flex;
            align-items: center;
            justify-content: center;

            width: 148px;
            height: 148px;

            padding: 12px;

            overflow: hidden;

            border: 1px solid rgba(255, 255, 255, 0.25);
            border-radius: 30px;

            background:
              linear-gradient(
                145deg,
                #ffffff 0%,
                #fff8fa 100%
              );

            box-shadow:
              0 24px 80px rgba(0, 0, 0, 0.25),
              0 0 65px rgba(255, 0, 73, 0.08);

            transform: rotate(-3deg);
          }

          .bl-preloader__logo-frame::after {
            content: "";

            position: absolute;
            inset: 0;

            border: 1px solid rgba(255, 0, 73, 0.06);
            border-radius: inherit;

            pointer-events: none;
          }

          .bl-preloader__logo {
            display: block;

            width: 100%;
            height: 100%;

            object-fit: contain;

            border-radius: 12px;

            transform: rotate(3deg);
          }

          /* Decorative accent */
          .bl-preloader__logo-accent {
            position: absolute;

            right: 1px;
            bottom: 4px;

            width: 28px;
            height: 28px;

            display: flex;
            align-items: center;
            justify-content: center;

            border: 5px solid #101010;
            border-radius: 50%;

            background: #ff0049;

            box-shadow:
              0 0 24px rgba(255, 0, 73, 0.35);
          }

          .bl-preloader__logo-accent::after {
            content: "";

            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: white;
          }

          /* ===============================================
             BRAND COPY
          =============================================== */

          .bl-preloader__eyebrow {
            margin: 0 0 14px;

            font-family:
              "Plus Jakarta Sans", sans-serif;

            font-size: 10px;
            font-weight: 700;
            line-height: 1.5;
            letter-spacing: 0.3em;
            text-transform: uppercase;

            color: #ff477b;

            animation:
              bl-preloader-fade-up
              850ms 300ms both;
          }

          .bl-preloader__title {
            margin: 0;

            font-family:
              "Outfit", sans-serif;

            font-size: clamp(38px, 8vw, 58px);
            font-weight: 700;
            line-height: 1.12;
            letter-spacing: -0.055em;

            color: #ffffff;

            animation:
              bl-preloader-fade-up
              850ms 450ms both;
          }

          .bl-preloader__title em {
            color: #ff0049;
            font-style: normal;
          }

          .bl-preloader__description {
            max-width: 310px;

            margin: 16px 0 0;

            font-family:
              "Plus Jakarta Sans", sans-serif;

            font-size: 13px;
            font-weight: 400;
            line-height: 1.85;

            color: rgba(255, 255, 255, 0.53);

            animation:
              bl-preloader-fade-up
              850ms 600ms both;
          }

          /* ===============================================
             PROGRESS
          =============================================== */

          .bl-preloader__progress-wrap {
            display: flex;
            flex-direction: column;
            align-items: center;

            width: min(250px, 75%);

            margin-top: 42px;

            animation:
              bl-preloader-fade-up
              850ms 750ms both;
          }

          .bl-preloader__progress-track {
            width: 100%;
            height: 3px;

            overflow: hidden;
            border-radius: 100px;

            background: rgba(255, 255, 255, 0.11);
          }

          .bl-preloader__progress-fill {
            width: 100%;
            height: 100%;

            border-radius: inherit;

            background:
              linear-gradient(
                90deg,
                #ff0049,
                #ff5785
              );

            box-shadow:
              0 0 16px rgba(255, 0, 73, 0.7);

            transform-origin: left;

            animation:
              bl-preloader-progress
              ${INTRO_DURATION - 450}ms
              350ms
              cubic-bezier(0.45, 0, 0.25, 1)
              both;
          }

          .bl-preloader__progress-label {
            margin-top: 14px;

            font-family:
              "Plus Jakarta Sans", sans-serif;

            font-size: 9px;
            font-weight: 600;
            letter-spacing: 0.22em;
            text-transform: uppercase;

            color: rgba(255, 255, 255, 0.38);
          }

          /* ===============================================
             FOOTER
          =============================================== */

          .bl-preloader__footer {
            position: absolute;

            bottom: clamp(28px, 5vh, 48px);
            left: 0;
            right: 0;

            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;

            font-family:
              "Plus Jakarta Sans", sans-serif;

            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.18em;
            text-transform: uppercase;

            color: rgba(255, 255, 255, 0.42);

            animation:
              bl-preloader-fade-up
              850ms 950ms both;
          }

          .bl-preloader__footer-dot {
            width: 6px;
            height: 6px;

            border-radius: 50%;

            background: #ff0049;

            box-shadow:
              0 0 12px rgba(255, 0, 73, 0.5);

            animation:
              bl-preloader-dot
              1.7s ease-in-out infinite;
          }

          /* ===============================================
             RESPONSIVE
          =============================================== */

          @media (max-width: 640px) {
            .bl-preloader__logo-wrap {
              width: 146px;
              height: 146px;
              margin-bottom: 28px;
            }

            .bl-preloader__logo-frame {
              width: 126px;
              height: 126px;
              border-radius: 25px;
            }

            .bl-preloader__logo-accent {
              right: -1px;
              bottom: 1px;
            }

            .bl-preloader__description {
              max-width: 260px;
              font-size: 12px;
            }

            .bl-preloader__progress-wrap {
              margin-top: 36px;
            }

            .bl-preloader__footer {
              font-size: 9px;
              letter-spacing: 0.12em;
            }
          }

          /* ===============================================
             REDUCED MOTION
          =============================================== */

          @media (prefers-reduced-motion: reduce) {
            .bl-preloader,
            .bl-preloader *,
            .bl-preloader::before,
            .bl-preloader *::after {
              animation: none !important;
              transition: none !important;
            }
          }
        `}
      </style>

      {/* =====================================================
          PRELOADER OVERLAY
      ===================================================== */}

      <div
        className={`bl-preloader ${exiting ? "bl-preloader--exiting" : ""}`}
        role="status"
        aria-label="Welcome to Blissora"
        aria-live="polite"
      >
        {/* Ambient background */}
        <div className="bl-preloader__ambient" aria-hidden="true" />

        <div className="bl-preloader__ring" aria-hidden="true" />

        {/* Top signature */}
        <div className="bl-preloader__top" aria-hidden="true">
          <span className="bl-preloader__top-line" />
          <span>THE BLISSORA EXPERIENCE</span>
          <span className="bl-preloader__top-line" />
        </div>

        {/* Main content */}
        <div className="bl-preloader__content">
          {/* Actual Blissora logo */}
          <div className="bl-preloader__logo-wrap">
            <div className="bl-preloader__logo-frame">
              <img
                src={LOGO_URL}
                alt="Blissora logo"
                className="bl-preloader__logo"
                width="148"
                height="148"
                fetchPriority="high"
                draggable="false"
              />
            </div>

            <span className="bl-preloader__logo-accent" aria-hidden="true" />
          </div>

          {/* Brand messaging */}
          <p className="bl-preloader__eyebrow">WELCOME TO YOUR MOMENT</p>

          <h2 className="bl-preloader__title">
            A little bliss<em>.</em>
            <br />A lot of beauty<em>.</em>
          </h2>

          <p className="bl-preloader__description">
            A more beautiful way to make time for yourself.
          </p>

          {/* Decorative progress indicator */}
          <div className="bl-preloader__progress-wrap" aria-hidden="true">
            <div className="bl-preloader__progress-track">
              <div className="bl-preloader__progress-fill" />
            </div>

            <span className="bl-preloader__progress-label">
              Preparing your experience
            </span>
          </div>
        </div>

        {/* Bottom brand signature */}
        <div className="bl-preloader__footer" aria-hidden="true">
          <span className="bl-preloader__footer-dot" />

          <span>BEAUTY · WELLNESS · YOU</span>

          <span className="bl-preloader__footer-dot" />
        </div>
      </div>
    </>
  );
}
