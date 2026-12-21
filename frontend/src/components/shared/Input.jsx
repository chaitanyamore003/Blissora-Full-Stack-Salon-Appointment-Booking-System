import { forwardRef, useId, useState } from "react";

const Input = forwardRef(function Input(
  {
    label,
    error,
    hint,
    id,
    type = "text",
    className = "",
    inputClassName = "",
    showPasswordToggle = true,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const [showPassword, setShowPassword] = useState(false);

  const inputId = id || props.name || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const hasError = Boolean(error);

  const isPassword = type === "password";
  const canTogglePassword = isPassword && showPasswordToggle && !props.disabled;
  const resolvedType = canTogglePassword && showPassword ? "text" : type;

  const descriptionIds = [
    describedBy,
    hasError ? errorId : undefined,
    !hasError && hint ? hintId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`min-w-0 ${className}`}>
      {/* Field label */}

      {label && (
        <label
          htmlFor={inputId}
          className="
            mb-2 block text-sm
            font-semibold text-ink
          "
        >
          {label}
        </label>
      )}

      {/* Input field + password toggle */}

      <div className="relative">
        <input
          {...props}
          ref={ref}
          id={inputId}
          type={resolvedType}
          aria-invalid={hasError ? true : ariaInvalid}
          aria-describedby={descriptionIds || undefined}
          className={[
            `
              bl-input-control
              block min-h-[46px] w-full min-w-0
              rounded-xl border
              bg-canvas px-4 py-3
              font-sans text-base text-ink
              placeholder:text-placeholder
              caret-brand
              transition-colors duration-200
              focus-visible:outline
              focus-visible:outline-2
              focus-visible:outline-offset-2
              disabled:cursor-not-allowed
              disabled:bg-secondary
              disabled:text-muted
              disabled:opacity-60
              motion-reduce:transition-none
            `,

            hasError
              ? `
                  border-danger
                  focus:border-danger
                  focus-visible:outline-danger
                `
              : `
                  border-line
                  hover:border-line-strong
                  focus:border-brand
                  focus-visible:outline-brand
                `,

            // Reserve room for the toggle so long passwords don't run under it.
            // Tailwind orders `pr-*` after `px-*`, so this wins over `px-4`.
            canTogglePassword ? "pr-12" : "",

            inputClassName,
          ]
            .filter(Boolean)
            .join(" ")}
        />

        {canTogglePassword && (
          <button
            type="button"
            // Keeps focus in the input while clicking with the mouse,
            // so the user can keep typing without re-focusing.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-controls={inputId}
            className="
              absolute inset-y-0 right-0
              flex items-center
              rounded-lg px-3
              text-muted
              transition-colors duration-200
              hover:text-ink
              focus-visible:outline
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-brand
              motion-reduce:transition-none
            "
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>

      {/* Validation error */}

      {hasError && (
        <p
          id={errorId}
          role="alert"
          className="
            mt-2 flex items-start gap-2
            text-xs font-medium leading-5
            text-danger
          "
        >
          <WarningIcon />

          <span className="min-w-0 break-words">{error}</span>
        </p>
      )}

      {/* Supporting information */}

      {!hasError && hint && (
        <p
          id={hintId}
          className="
            mt-2 text-xs leading-5 text-muted
          "
        >
          {hint}
        </p>
      )}
    </div>
  );
});

export default Input;

// ============================================================
// VALIDATION ICON
// ============================================================

function WarningIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className="mt-0.5 h-4 w-4 shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M8 2.5L14.5 14H1.5L8 2.5z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      <path
        d="M8 6.5v3"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      <circle cx="8" cy="11.8" r="0.7" fill="currentColor" />
    </svg>
  );
}

// ============================================================
// PASSWORD VISIBILITY ICONS
// ============================================================

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M1.75 10S4.75 4.25 10 4.25 18.25 10 18.25 10 15.25 15.75 10 15.75 1.75 10 1.75 10Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M1.75 10S4.75 4.25 10 4.25 18.25 10 18.25 10 15.25 15.75 10 15.75 1.75 10 1.75 10Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3.5 3.5l13 13"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
