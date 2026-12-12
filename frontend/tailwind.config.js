/** @type {import('tailwindcss').Config} */

// Supports CSS theme variables with Tailwind opacity modifiers.
// Examples: bg-brand/10, border-brand/30, text-muted/80.
const themeColor = (token) =>
  `color-mix(in srgb, var(--theme-${token}) calc(<alpha-value> * 100%), transparent)`;

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],

  darkMode: "class",

  theme: {
    extend: {
      colors: {
        // ====================================================
        // LEGACY COMPATIBILITY
        // ====================================================

        lavender: themeColor("brand"),
        cream: themeColor("secondary"),
        charcoal: themeColor("text"),

        // ====================================================
        // BLISSORA BRAND IDENTITY
        // ====================================================

        brand: {
          DEFAULT: themeColor("brand"),
          hover: themeColor("brand-hover"),
          accent: themeColor("brand-text"),
          soft: themeColor("brand-soft"),
          text: themeColor("brand-text"),
          on: themeColor("on-brand"),
        },

        // ====================================================
        // SEMANTIC INTERFACE COLORS
        // ====================================================

        canvas: themeColor("background"),
        surface: themeColor("surface"),
        secondary: themeColor("secondary"),
        elevated: themeColor("elevated"),

        ink: themeColor("text"),
        muted: themeColor("muted"),
        placeholder: themeColor("placeholder"),

        line: themeColor("border"),
        "line-strong": themeColor("border-strong"),

        // ====================================================
        // FEEDBACK STATES
        // ====================================================

        success: {
          DEFAULT: themeColor("success"),
          soft: themeColor("success-soft"),
        },

        warning: {
          DEFAULT: themeColor("warning"),
          soft: themeColor("warning-soft"),
        },

        danger: {
          DEFAULT: themeColor("danger"),
          soft: themeColor("danger-soft"),
        },
      },

      // ======================================================
      // TYPOGRAPHY
      // ======================================================

      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],

        display: ["Inter", "system-ui", "sans-serif"],

        // Preserve compatibility with existing heading classes.
        serif: ["Inter", "system-ui", "sans-serif"],

        editorial: ['"Cormorant Garamond"', "Georgia", "serif"],
      },

      letterSpacing: {
        headline: "-0.055em",
        eyebrow: "0.12em",
      },

      // ======================================================
      // LAYOUT
      // ======================================================

      maxWidth: {
        content: "80rem",
      },

      borderRadius: {
        card: "1rem",
        panel: "1.5rem",
        island: "9999px",
      },

      // ======================================================
      // THEME-AWARE SHADOWS
      // ======================================================

      boxShadow: {
        soft: "0 2px 8px rgb(0 0 0 / 5%)",
        card: "var(--theme-shadow)",
        floating: "var(--theme-shadow-floating)",
      },

      // ======================================================
      // ANIMATIONS
      // ======================================================

      transitionTimingFunction: {
        spring: "cubic-bezier(0.22, 1, 0.36, 1)",
      },

      transitionDuration: {
        400: "400ms",
        600: "600ms",
      },

      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },

        "fade-up": {
          "0%": {
            opacity: "0",
            transform: "translateY(16px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },

        "scale-in": {
          "0%": {
            opacity: "0",
            transform: "scale(0.96)",
          },
          "100%": {
            opacity: "1",
            transform: "scale(1)",
          },
        },

        "slide-down": {
          "0%": {
            opacity: "0",
            transform: "translateY(-8px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
      },

      animation: {
        "fade-in": "fade-in 350ms ease-out both",
        "fade-up": "fade-up 500ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "scale-in": "scale-in 300ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-down": "slide-down 250ms ease-out both",
      },
    },
  },

  plugins: [],
};
