import { useId, useRef, useState } from "react";

import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../brand/BrandIcon";
import Button from "../shared/Button";

const MAX_COMMENT_LENGTH = 1000;

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

// ============================================================
// STAR ICON
// ============================================================

function StarIcon({ filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-8 w-8"
      aria-hidden="true"
    >
      <path
        d="
          m12 3 2.8 5.7 6.3.9
          -4.55 4.45 1.07 6.3
          L12 17.4l-5.62 2.95
          1.07-6.3L2.9 9.6l6.3-.9L12 3Z
        "
      />
    </svg>
  );
}

// ============================================================
// RATING SELECTOR
// ============================================================

function RatingSelector({ formId, rating, onChange, disabled }) {
  const [hoverRating, setHoverRating] = useState(0);

  const displayedRating = (!disabled && hoverRating) || rating;

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-3 text-sm font-semibold text-ink">
        How was your experience?
      </legend>

      <div
        className="
          flex flex-col gap-5 rounded-card
          border border-line bg-canvas
          p-4 sm:p-5
        "
      >
        <div className="flex flex-wrap items-center gap-4">
          {/* Rating score */}

          <div
            aria-hidden="true"
            className={`
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-xl transition-colors
              motion-reduce:transition-none
              ${
                displayedRating
                  ? "bg-brand text-brand-on"
                  : "bg-secondary text-muted"
              }
            `}
          >
            <span className="text-2xl font-extrabold tracking-tight">
              {displayedRating || "–"}

              <span className="text-xs font-medium">/5</span>
            </span>
          </div>

          {/* Rating description */}

          <div className="flex flex-col gap-1">
            <span className="text-base font-bold text-ink">
              {displayedRating
                ? RATING_LABELS[displayedRating]
                : "Select your rating"}
            </span>

            <span className="text-xs text-muted">
              {rating
                ? `Your selected rating: ${rating} out of 5`
                : "Choose between 1 and 5 stars"}
            </span>
          </div>
        </div>

        {/* Interactive stars */}

        <div
          className="
            flex flex-wrap items-center gap-1
            border-t border-line pt-4
          "
          onMouseLeave={() => setHoverRating(0)}
        >
          {[1, 2, 3, 4, 5].map((value) => {
            const filled = value <= displayedRating;

            return (
              <label
                key={value}
                onMouseEnter={() => {
                  if (!disabled) {
                    setHoverRating(value);
                  }
                }}
                className={
                  disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                }
              >
                <input
                  type="radio"
                  name={`${formId}-rating`}
                  value={value}
                  checked={rating === value}
                  onChange={() => onChange(value)}
                  aria-label={`${value} ${
                    value === 1 ? "star" : "stars"
                  } — ${RATING_LABELS[value]}`}
                  className="peer sr-only"
                />

                <span
                  aria-hidden="true"
                  className={[
                    `
                      flex h-11 w-11 items-center
                      justify-center rounded-xl
                      transition-all duration-150
                      peer-focus-visible:ring-2
                      peer-focus-visible:ring-brand
                      peer-focus-visible:ring-offset-2
                      peer-focus-visible:ring-offset-canvas
                      motion-reduce:transition-none
                    `,

                    filled ? "bg-brand-soft text-brand" : "text-muted",

                    !disabled
                      ? `
                          hover:scale-105
                          hover:bg-brand-soft
                          motion-reduce:transform-none
                        `
                      : "",
                  ].join(" ")}
                >
                  <StarIcon filled={filled} />
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}

// ============================================================
// REVIEW FORM
// ============================================================

export default function ReviewForm({
  initialReview = null,
  onSubmit,
  onCancel,
  disabled = false,
}) {
  const formId = useId();
  const submitLock = useRef(false);

  const isEditing = Boolean(initialReview);

  const [rating, setRating] = useState(() => {
    const value = Number(initialReview?.rating);

    return Number.isInteger(value) && value >= 1 && value <= 5 ? value : 0;
  });

  const [comment, setComment] = useState(initialReview?.comment || "");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const busy = submitting || disabled;

  // ==========================================================
  // REVIEW SUBMISSION
  // ==========================================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitLock.current || disabled) return;

    setError("");

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError("Please select a rating between 1 and 5 stars.");

      return;
    }

    if (comment.length > MAX_COMMENT_LENGTH) {
      setError("Your comment cannot exceed 1,000 characters.");

      return;
    }

    submitLock.current = true;
    setSubmitting(true);

    try {
      await onSubmit({
        rating,
        comment: comment.trim(),
      });
    } catch (err) {
      setError(
        (err?.response ? getErrorInfo(err).message : err?.message) ||
          "Unable to save your review. Please try again.",
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="
        flex min-w-0 flex-col gap-6
        rounded-panel border border-line
        bg-surface p-5 text-ink
        shadow-card sm:p-6
      "
    >
      {/* ================================================== */}
      {/* FORM HEADING */}
      {/* ================================================== */}

      <header className="flex flex-col gap-2">
        <span
          className="
            text-[10px] font-bold uppercase
            tracking-[0.14em] text-brand-text
          "
        >
          YOUR EXPERIENCE
        </span>

        <h2
          className="
            font-display !text-2xl !font-extrabold
            !tracking-tight !text-ink
          "
        >
          {isEditing ? "Edit your review" : "Share your experience"}

          <span className="text-brand">.</span>
        </h2>

        <p className="text-sm leading-6 text-muted">
          {isEditing
            ? "Update your rating and feedback about your appointment."
            : "Tell us about your salon visit and help other customers make informed choices."}
        </p>
      </header>

      {/* ================================================== */}
      {/* STAR RATING */}
      {/* ================================================== */}

      <RatingSelector
        formId={formId}
        rating={rating}
        disabled={busy}
        onChange={(value) => {
          setRating(value);
          setError("");
        }}
      />

      {/* ================================================== */}
      {/* WRITTEN FEEDBACK */}
      {/* ================================================== */}

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`${formId}-comment`}
            className="text-sm font-semibold text-ink"
          >
            Your feedback
          </label>

          <span className="text-xs font-medium text-muted">Optional</span>
        </div>

        <textarea
          id={`${formId}-comment`}
          value={comment}
          rows={5}
          maxLength={MAX_COMMENT_LENGTH}
          disabled={busy}
          aria-describedby={`${formId}-hint ${formId}-counter`}
          onChange={(event) => {
            setComment(event.target.value);
          }}
          placeholder="Tell us about your treatment, professional and overall experience..."
          className="
            block min-h-[130px] w-full min-w-0
            resize-y rounded-xl border border-line
            bg-canvas px-4 py-3
            font-sans text-base leading-6 text-ink
            caret-brand placeholder:text-placeholder
            transition-colors duration-200
            hover:border-line-strong
            focus:border-brand
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-brand
            focus-visible:ring-offset-2
            focus-visible:ring-offset-surface
            disabled:cursor-not-allowed
            disabled:opacity-60
            motion-reduce:transition-none
          "
        />

        {/* Character count and guidance */}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span id={`${formId}-hint`} className="text-xs leading-5 text-muted">
            Please keep your feedback respectful and relevant.
          </span>

          <span
            id={`${formId}-counter`}
            className={`
              text-xs font-medium tabular-nums
              ${
                comment.length >= MAX_COMMENT_LENGTH
                  ? "text-brand-text"
                  : "text-muted"
              }
            `}
          >
            {comment.length.toLocaleString()} / 1,000
          </span>
        </div>

        {/* Character usage indicator */}

        <div
          aria-hidden="true"
          className="
            h-1 w-full overflow-hidden
            rounded-full bg-secondary
          "
        >
          <div
            className="
              h-full rounded-full bg-brand
              transition-all duration-200
              motion-reduce:transition-none
            "
            style={{
              width: `${Math.min(
                (comment.length / MAX_COMMENT_LENGTH) * 100,
                100,
              )}%`,
            }}
          />
        </div>
      </div>

      {/* ================================================== */}
      {/* SUBMISSION ERROR */}
      {/* ================================================== */}

      {error && (
        <div
          role="alert"
          className="
            flex items-start gap-3
            rounded-xl border border-danger/20
            bg-danger-soft p-4
            text-sm leading-6 text-danger
          "
        >
          <span className="mt-0.5 shrink-0">
            <BrandIcon name="info" size={18} />
          </span>

          <p className="min-w-0 break-words">{error}</p>
        </div>
      )}

      {/* ================================================== */}
      {/* REVIEW VISIBILITY NOTICE */}
      {/* ================================================== */}

      <div
        className="
          flex items-start gap-3
          rounded-xl bg-secondary p-4
        "
      >
        <span className="mt-0.5 shrink-0 text-muted">
          <BrandIcon name="info" size={17} />
        </span>

        <p className="text-xs leading-5 text-muted">
          Your rating and feedback may appear publicly on the corresponding
          treatment and professional profiles.
        </p>
      </div>

      {/* ================================================== */}
      {/* FORM ACTIONS */}
      {/* ================================================== */}

      <footer
        className="
          flex flex-col gap-3 border-t border-line pt-5
          sm:flex-row sm:items-center
        "
      >
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          disabled={busy || rating === 0}
        >
          {submitting
            ? "Saving review..."
            : isEditing
              ? "Save changes"
              : "Submit review"}

          {!submitting && <BrandIcon name="check" size={18} />}
        </Button>

        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
      </footer>
    </form>
  );
}
