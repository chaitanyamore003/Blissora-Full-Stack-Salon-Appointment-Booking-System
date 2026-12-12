import { forwardRef } from "react";

const BASE = `
  inline-flex shrink-0 items-center justify-center gap-2.5
  rounded-xl font-sans font-semibold
  transition-colors duration-200
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
  disabled:cursor-not-allowed
  disabled:opacity-50
  motion-reduce:transition-none
`;

const VARIANTS = {
  primary: `
    border border-transparent
    bg-brand text-brand-on
    hover:bg-brand-hover
  `,

  secondary: `
    border border-line
    bg-surface text-ink
    hover:border-brand
    hover:bg-brand-soft
    hover:text-brand-text
  `,

  ghost: `
    border border-transparent
    bg-transparent text-ink
    hover:bg-secondary
    hover:text-brand-text
  `,

  danger: `
    border border-transparent
    bg-danger-soft text-danger
    hover:border-danger
  `,

  outline: `
    border border-line-strong
    bg-transparent text-ink
    hover:border-brand
    hover:bg-brand-soft
    hover:text-brand-text
  `,
};

const SIZES = {
  sm: "min-h-[36px] px-3.5 py-2 text-xs",
  md: "min-h-[44px] px-5 py-2.5 text-sm",
  lg: "min-h-[50px] px-6 py-3 text-base",
};

const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    type = "button",
    loading = false,
    fullWidth = false,
    className = "",
    children,
    disabled = false,
    ...props
  },
  ref,
) {
  const resolvedVariant = VARIANTS[variant] ? variant : "primary";

  return (
    <button
      {...props}
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        BASE,
        VARIANTS[resolvedVariant],
        SIZES[size] || SIZES.md,
        fullWidth ? "w-full" : "",
        className,
      ].join(" ")}
    >
      {loading && <ButtonSpinner />}

      {children}
    </button>
  );
});

export default Button;

// ============================================================
// BUTTON LOADING SPINNER
// ============================================================

function ButtonSpinner() {
  return (
    <span
      aria-hidden="true"
      className="
        h-4 w-4 shrink-0 rounded-full
        border-2 border-current
        border-r-transparent
        animate-spin
        motion-reduce:animate-none
      "
    />
  );
}
