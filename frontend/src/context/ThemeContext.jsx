import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

const ThemeContext = createContext(null);

const STORAGE_KEY = "blissora-theme";
const SYSTEM_QUERY = "(prefers-color-scheme: dark)";

const VALID_THEMES = new Set(["light", "dark", "system"]);

// Read the user's saved theme preference.
function getStoredPreference() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    return VALID_THEMES.has(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

// Detect the operating system's current appearance.
function getSystemTheme() {
  return window.matchMedia(SYSTEM_QUERY).matches ? "dark" : "light";
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(getStoredPreference);

  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  // Resolve system preference into an actual visual theme.
  const theme = preference === "system" ? systemTheme : preference;

  const isDark = theme === "dark";

  // Apply the theme globally before the browser paints.
  useLayoutEffect(() => {
    const root = document.documentElement;

    root.classList.toggle("dark", isDark);
    root.dataset.theme = theme;
  }, [theme, isDark]);

  // React to operating system theme changes.
  useEffect(() => {
    const media = window.matchMedia(SYSTEM_QUERY);

    function handleSystemChange(event) {
      setSystemTheme(event.matches ? "dark" : "light");
    }

    setSystemTheme(media.matches ? "dark" : "light");

    media.addEventListener("change", handleSystemChange);

    return () => {
      media.removeEventListener("change", handleSystemChange);
    };
  }, []);

  // Synchronize preferences between browser tabs.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== STORAGE_KEY && event.key !== null) {
        return;
      }

      const stored = event.newValue;

      setPreference(VALID_THEMES.has(stored) ? stored : "system");
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Change and persist the selected preference.
  const setTheme = useCallback((nextTheme) => {
    if (!VALID_THEMES.has(nextTheme)) return;

    setPreference(nextTheme);

    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Theme switching still works if storage is unavailable.
    }
  }, []);

  // Switch between light and dark appearance.
  const toggleTheme = useCallback(() => {
    setTheme(isDark ? "light" : "dark");
  }, [isDark, setTheme]);

  // Restore automatic operating system theme detection.
  const resetTheme = useCallback(() => {
    setTheme("system");
  }, [setTheme]);

  const value = useMemo(
    () => ({
      theme,
      preference,
      systemTheme,
      isDark,
      setTheme,
      toggleTheme,
      resetTheme,
    }),
    [theme, preference, systemTheme, isDark, setTheme, toggleTheme, resetTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside <ThemeProvider>");
  }

  return context;
}
