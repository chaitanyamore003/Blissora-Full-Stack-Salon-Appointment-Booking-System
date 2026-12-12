import { useId, useRef, useState } from "react";

import { getErrorInfo } from "../../api/client.api";
import BrandIcon from "../brand/BrandIcon";

const MAX_COMMENT_LENGTH = 1000;

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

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

  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const busy = submitting || disabled;
  const displayedRating = hoverRating || rating;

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
        flex min-w-0 flex-col gap-6 rounded-[18px]
        border border-line bg-surface p-5 shadow-soft sm:p-6
      "
    >
      {/* Form heading */}
      <header className="flex flex-col gap-2">
        <h2
          className="
            font-display !text-xl !font-extrabold
            !tracking-tight text-ink
          "
        >
          {isEditing ? "Edit your review" : "Share your experience"}
        </h2>

        <p className="text-sm leading-6 text-muted">
          {isEditing
            ? "Update your rating and feedback about your appointment."
            : "Tell us about your salon visit and help other customers make informed choices."}
        </p>
      </header>

      {/* Interactive star rating */}
      <fieldset disabled={busy} className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-semibold text-ink">
          How was your experience?
        </legend>

        <div
          className="
            flex flex-col gap-3 rounded-xl
            border border-line bg-canvas p-4
          "
        >
          <div
            className="flex flex-wrap items-center gap-1"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                onMouseEnter={() => {
                  if (!busy) setHoverRating(value);
                }}
                className={
                  busy ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                }
              >
                <input
                  type="radio"
                  name={`${formId}-rating`}
                  value={value}
                  checked={rating === value}
                  onChange={() => {
                    setRating(value);
                    setError("");
                  }}
                  aria-label={`${value} ${
                    value === 1 ? "star" : "stars"
                  } — ${RATING_LABELS[value]}`}
                  className="peer sr-only"
                />

                <span
                  aria-hidden="true"
                  className={[
                    "flex h-11 w-11 items-center justify-center",
                    "rounded-lg transition-colors duration-150",
                    "peer-focus-visible:ring-2",
                    "peer-focus-visible:ring-brand",
                    "peer-focus-visible:ring-offset-2",
                    "motion-reduce:transition-none",
                    value <= displayedRating
                      ? "text-brand"
                      : "text-brand-accent",
                  ].join(" ")}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill={value <= displayedRating ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-8 w-8"
                  >
                    <path d="m12 3 2.8 5.7 6.3.9-4.55 4.45 1.07 6.3L12 17.4l-5.62 2.95 1.07-6.3L2.9 9.6l6.3-.9L12 3Z" />
                  </svg>
                </span>
              </label>
            ))}
          </div>

          <p className="text-sm font-semibold text-brand">
            {displayedRating
              ? `${displayedRating} / 5 · ${RATING_LABELS[displayedRating]}`
              : "Select your rating"}
          </p>
        </div>
      </fieldset>

      {/* Optional written review */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor={`${formId}-comment`}
          className="text-sm font-semibold text-ink"
        >
          Your feedback
          <span className="ml-2 text-xs font-normal text-muted">Optional</span>
        </label>

        <textarea
          id={`${formId}-comment`}
          value={comment}
          rows={5}
          maxLength={MAX_COMMENT_LENGTH}
          disabled={busy}
          aria-describedby={`${formId}-counter`}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Tell us about your treatment, professional and overall experience..."
          className={`
            ${FOCUS}
            w-full resize-y rounded-xl border border-line
            bg-surface px-4 py-3 text-sm leading-6 text-ink
            placeholder:text-muted/70
            transition-colors hover:border-brand-accent
            disabled:cursor-not-allowed disabled:opacity-60
          `}
        />

        <div className="flex flex-wrap justify-between gap-2">
          <span className="text-xs text-muted">
            Please keep your feedback respectful and relevant.
          </span>

          <span
            id={`${formId}-counter`}
            className="text-xs tabular-nums text-muted"
          >
            {comment.length} / {MAX_COMMENT_LENGTH}
          </span>
        </div>
      </div>

      {/* Submission error */}
      {error && (
        <div
          role="alert"
          className="
            flex items-start gap-3 rounded-xl
            bg-danger-soft p-4 text-sm text-danger
          "
        >
          <span className="mt-0.5 shrink-0">
            <BrandIcon name="info" size={18} />
          </span>

          <p>{error}</p>
        </div>
      )}

      {/* Form actions */}
      <footer
        className="
        flex flex-col gap-3 border-t border-line pt-5
        sm:flex-row sm:items-center
      "
      >
        <button
          type="submit"
          disabled={busy || rating === 0}
          className={`
            ${FOCUS}
            inline-flex min-h-12 items-center justify-center
            gap-2 rounded-xl bg-brand px-6 py-3
            text-sm font-semibold text-white
            transition-colors hover:bg-brand-hover
            disabled:cursor-not-allowed disabled:opacity-50
            motion-reduce:transition-none
          `}
        >
          {submitting && (
            <span
              aria-hidden="true"
              className="
                h-4 w-4 animate-spin rounded-full
                border-2 border-white/40 border-t-white
              "
            />
          )}

          {submitting
            ? "Saving review…"
            : isEditing
              ? "Save changes"
              : "Submit review"}

          {!submitting && <BrandIcon name="check" size={18} />}
        </button>

        {onCancel && (
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className={`
              ${FOCUS}
              inline-flex min-h-12 items-center justify-center
              rounded-xl border border-line bg-surface
              px-6 py-3 text-sm font-semibold text-ink
              transition-colors hover:border-brand-accent
              hover:bg-brand-soft
              disabled:cursor-not-allowed disabled:opacity-50
            `}
          >
            Cancel
          </button>
        )}
      </footer>

      <p className="text-xs leading-5 text-muted">
        Your rating and feedback may appear publicly on the corresponding
        treatment and professional profiles.
      </p>
    </form>
  );
}
