import { useTheme } from "../../context/ThemeContext";

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />

      <path
        d="
          M12 2v2
          M12 20v2
          M4.93 4.93l1.42 1.42
          M17.65 17.65l1.42 1.42
          M2 12h2
          M20 12h2
          M4.93 19.07l1.42-1.42
          M17.65 6.35l1.42-1.42
        "
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z" />
    </svg>
  );
}

export default function ThemeToggle({ className = "" }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`bl-theme-toggle ${className}`}
    >
      <span className="bl-theme-toggle-icons" data-dark={isDark}>
        <span className="bl-theme-sun">
          <SunIcon />
        </span>

        <span className="bl-theme-moon">
          <MoonIcon />
        </span>
      </span>
    </button>
  );
}
