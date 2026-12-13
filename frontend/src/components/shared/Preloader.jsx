import { useEffect, useState } from "react";

const SESSION_KEY = "blissora-preloader-seen";

const INTRO_DURATION = 3200;
const EXIT_DURATION = 650;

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
    // The animation can still finish if storage is unavailable.
  }
}

const Preloader = () => {
  const [visible, setVisible] = useState(() => !hasSeenPreloader());

  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;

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
          @keyframes blissora-preloader-reveal {
            from {
              opacity: 0;
              transform: translateY(26px);
              filter: blur(8px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
              filter: blur(0);
            }
          }

          @keyframes blissora-preloader-symbol {
            0% {
              opacity: 0;
              transform: scale(0.65) rotate(-32deg);
            }
            55% {
              opacity: 1;
              transform: scale(1.08) rotate(5deg);
            }
            100% {
              opacity: 1;
              transform: scale(1) rotate(0deg);
            }
          }

          @keyframes blissora-preloader-progress {
            from {
              transform: scaleX(0);
            }
            to {
              transform: scaleX(1);
            }
          }

          @keyframes blissora-preloader-pulse {
            0%, 100% {
              opacity: 0.45;
              transform: scale(1);
            }
            50% {
              opacity: 1;
              transform: scale(1.4);
            }
          }

          @keyframes blissora-preloader-orbit {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }

          @keyframes blissora-preloader-overlay-exit {
            from {
              opacity: 1;
              transform: translateY(0);
              border-radius: 0;
            }
            to {
              opacity: 0;
              transform: translateY(-100%);
              border-radius: 0 0 50% 50%;
            }
          }

          .blissora-preloader {
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            background: #101010;
            color: #ffffff;
            isolation: isolate;
          }

          .blissora-preloader--exiting {
            animation:
              blissora-preloader-overlay-exit
              650ms cubic-bezier(0.76, 0, 0.24, 1)
              forwards;
            pointer-events: none;
          }

          .blissora-preloader__ambient {
            position: absolute;
            width: min(72vw, 620px);
            aspect-ratio: 1;
            border-radius: 50%;
            background:
              radial-gradient(
                circle,
                rgba(255, 0, 73, 0.075) 0%,
                rgba(255, 0, 73, 0.025) 38%,
                transparent 70%
              );
            pointer-events: none;
          }

          .blissora-preloader__content {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            width: min(90%, 440px);
            text-align: center;
          }

          .blissora-preloader__symbol {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 88px;
            height: 88px;
            margin-bottom: 34px;
            animation:
              blissora-preloader-symbol
              1050ms cubic-bezier(0.16, 1, 0.3, 1)
              both;
          }

          .blissora-preloader__orbit {
            position: absolute;
            inset: 0;
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-top-color: #ff0049;
            border-radius: 50%;
            animation:
              blissora-preloader-orbit 5s linear infinite;
          }

          .blissora-preloader__flower {
            position: relative;
            width: 44px;
            height: 44px;
          }

          .blissora-preloader__brand {
            margin: 0;
            font-family: "Outfit", "Inter", sans-serif;
            font-size: clamp(52px, 10vw, 76px);
            font-weight: 700;
            line-height: 1;
            letter-spacing: -0.075em;
            color: #ffffff;
            animation:
              blissora-preloader-reveal
              950ms 250ms both;
          }

          .blissora-preloader__brand span {
            color: #ff0049;
          }

          .blissora-preloader__tagline {
            margin-top: 22px;
            font-family: "Plus Jakarta Sans", "Inter", sans-serif;
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.33em;
            text-transform: uppercase;
            color: rgba(255, 255, 255, 0.55);
            animation:
              blissora-preloader-reveal
              900ms 600ms both;
          }

          .blissora-preloader__progress {
            position: relative;
            width: min(240px, 70%);
            height: 2px;
            margin-top: 54px;
            overflow: hidden;
            background: rgba(255, 255, 255, 0.13);
            border-radius: 99px;
            animation:
              blissora-preloader-reveal
              500ms 650ms both;
          }

          .blissora-preloader__progress-fill {
            width: 100%;
            height: 100%;
            background: #ff0049;
            transform-origin: left;
            animation:
              blissora-preloader-progress
              1600ms 700ms
              cubic-bezier(0.65, 0, 0.35, 1)
              both;
          }

          .blissora-preloader__footer {
            position: absolute;
            bottom: 38px;
            left: 0;
            right: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            color: rgba(255, 255, 255, 0.35);
            font-family: "Plus Jakarta Sans", "Inter", sans-serif;
            font-size: 10px;
            font-weight: 500;
            letter-spacing: 0.19em;
            text-transform: uppercase;
            animation:
              blissora-preloader-reveal
              800ms 850ms both;
          }

          .blissora-preloader__dot {
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: #ff0049;
            animation:
              blissora-preloader-pulse
              1.5s ease-in-out infinite;
          }

          @media (prefers-reduced-motion: reduce) {
            .blissora-preloader,
            .blissora-preloader * {
              animation: none !important;
            }
          }
        `}
      </style>

      <div
        className={`blissora-preloader ${
          exiting ? "blissora-preloader--exiting" : ""
        }`}
        role="status"
        aria-label="Welcome to Blissora"
        aria-live="polite"
      >
        <div className="blissora-preloader__ambient" />

        <div className="blissora-preloader__content">
          {/* Animated brand emblem */}
          <div className="blissora-preloader__symbol" aria-hidden="true">
            <div className="blissora-preloader__orbit" />

            <svg
              className="blissora-preloader__flower"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g fill="#FF0049">
                <ellipse cx="32" cy="17" rx="8" ry="15" />

                <ellipse cx="32" cy="47" rx="8" ry="15" />

                <ellipse cx="17" cy="32" rx="15" ry="8" />

                <ellipse cx="47" cy="32" rx="15" ry="8" />

                <ellipse
                  cx="21.4"
                  cy="21.4"
                  rx="7"
                  ry="13"
                  transform="rotate(-45 21.4 21.4)"
                />

                <ellipse
                  cx="42.6"
                  cy="42.6"
                  rx="7"
                  ry="13"
                  transform="rotate(-45 42.6 42.6)"
                />

                <ellipse
                  cx="42.6"
                  cy="21.4"
                  rx="7"
                  ry="13"
                  transform="rotate(45 42.6 21.4)"
                />

                <ellipse
                  cx="21.4"
                  cy="42.6"
                  rx="7"
                  ry="13"
                  transform="rotate(45 21.4 42.6)"
                />
              </g>

              <circle cx="32" cy="32" r="7" fill="#101010" />

              <circle cx="32" cy="32" r="3" fill="#FFFFFF" />
            </svg>
          </div>

          {/* Brand name */}
          <h1 className="blissora-preloader__brand">
            blissora<span>.</span>
          </h1>

          {/* Tagline */}
          <p className="blissora-preloader__tagline">
            Your beauty, your moment
          </p>

          {/* Loading animation */}
          <div className="blissora-preloader__progress" aria-hidden="true">
            <div className="blissora-preloader__progress-fill" />
          </div>
        </div>

        {/* Bottom signature */}
        <div className="blissora-preloader__footer" aria-hidden="true">
          <span className="blissora-preloader__dot" />
          <span>Experience Blissora</span>
        </div>
      </div>
    </>
  );
};

export default Preloader;
