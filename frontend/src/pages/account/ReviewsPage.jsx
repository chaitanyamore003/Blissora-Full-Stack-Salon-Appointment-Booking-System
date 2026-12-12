import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { getMyReviews, updateReview, deleteReview } from "../../api/review.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";
import ReviewForm from "../../components/reviews/ReviewForm";

import { formatBookingDate } from "../../utils/booking";

// ============================================================
// CONFIGURATION
// ============================================================

const NUMBER_FORMAT = new Intl.NumberFormat("en-IN");

const COMPLETED_APPOINTMENTS_PATH = "/account/appointments?status=COMPLETED";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

// ============================================================
// STYLES
// ============================================================

const CARD = `
  flex min-w-0 flex-col gap-5
  rounded-panel border border-line
  bg-surface p-5 text-ink
  shadow-card sm:p-6
`;

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

const PRIMARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[44px]
  items-center justify-center gap-2.5
  rounded-xl border border-transparent
  bg-brand px-5 py-2.5
  text-sm font-semibold !text-brand-on
  transition-colors duration-200
  hover:bg-brand-hover
  motion-reduce:transition-none
`;

const SECONDARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[44px]
  items-center justify-center gap-2
  rounded-xl border border-line
  bg-surface px-4 py-2.5
  text-sm font-semibold !text-ink
  transition-colors duration-200
  hover:border-brand hover:bg-brand-soft
  hover:!text-brand-text
  motion-reduce:transition-none
`;

// ============================================================
// HELPERS
// ============================================================

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function parseInteger(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function parseRating(value) {
  const rating = Number(value);

  return Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null;
}

function getAppointmentId(review) {
  return review.appointmentId ?? review.appointment?.id;
}

function getServiceName(review) {
  return (
    review.serviceName ||
    review.appointment?.serviceName ||
    review.appointment?.service?.name ||
    "Salon appointment"
  );
}

function getStaffName(review) {
  return (
    review.staffName ||
    review.appointment?.staff?.user?.name ||
    review.appointment?.staffName ||
    null
  );
}

function getInitials(name) {
  return (
    (name || "Professional")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "P"
  );
}

// ============================================================
// ICONS
// ============================================================

function StarIcon({ className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="
          M12 2.5
          14.94 8.46
          21.52 9.42
          16.76 14.06
          17.88 20.61
          12 17.52
          6.12 20.61
          7.24 14.06
          2.48 9.42
          9.06 8.46
          Z
        "
      />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d="M20 11a8 8 0 1 0-2 6" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15Z" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
    </svg>
  );
}

// ============================================================
// PAGE HEADER
// ============================================================

function PageHeader() {
  return (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          YOUR EXPERIENCES
        </span>

        <h1
          id="my-reviews-title"
          className="
            font-display !text-3xl
            !font-extrabold !leading-tight
            !tracking-headline !text-ink
            sm:!text-4xl
          "
        >
          My reviews
          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          View and manage the ratings and experiences you have shared about your
          Blissora appointments.
        </p>
      </div>

      <Link to={COMPLETED_APPOINTMENTS_PATH} className={PRIMARY_LINK}>
        <StarIcon className="h-[18px] w-[18px]" />
        Review an appointment
        <BrandIcon name="arrow" size={17} />
      </Link>
    </header>
  );
}

// ============================================================
// STAR RATING
// ============================================================

function RatingStars({ rating, large = false }) {
  const value = rating == null ? 0 : Number(rating);

  if (!Number.isFinite(value) || value < 0 || value > 5) {
    return null;
  }

  const size = large ? "h-6 w-6" : "h-5 w-5";

  return (
    <div
      role="img"
      aria-label={
        rating == null
          ? "No ratings available"
          : `${Number(value.toFixed(1))} out of 5 stars`
      }
      className="inline-flex shrink-0 items-center gap-1"
    >
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.max(0, Math.min(100, (value - index) * 100));

        return (
          <span
            key={index}
            aria-hidden="true"
            className={`relative block shrink-0 ${size}`}
          >
            {/* Unfilled star */}

            <StarIcon className={`${size} text-line-strong`} />

            {/* Filled star portion */}

            <span
              className="
                absolute inset-y-0 left-0
                overflow-hidden text-brand
              "
              style={{ width: `${fill}%` }}
            >
              <StarIcon className={`${size} max-w-none`} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

// ============================================================
// REVIEW RATING
// ============================================================

function ReviewRating({ rating }) {
  const value = parseRating(rating);

  if (value === null) {
    return <span className="text-xs text-muted">Rating unavailable</span>;
  }

  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-4
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand
            font-display text-xl
            font-extrabold text-brand-on
          "
        >
          {value}

          <span className="ml-0.5 text-[10px] font-semibold">/5</span>
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-sm font-bold text-ink">{RATING_LABELS[value]}</p>

          <RatingStars rating={value} />
        </div>
      </div>

      <span className="text-[11px] font-medium text-muted">Your rating</span>
    </div>
  );
}

// ============================================================
// REVIEW STATISTICS
// ============================================================

function ReviewSummary({ reviews, total, hasTotal, partial }) {
  const ratings = reviews
    .map((review) => parseRating(review.rating))
    .filter((rating) => rating !== null);

  const average = ratings.length
    ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
    : null;

  return (
    <section
      aria-label="Your review statistics"
      className="grid min-w-0 gap-4 sm:grid-cols-2"
    >
      {/* Submitted reviews */}

      <article className={CARD}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <span
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl bg-brand text-brand-on
            "
          >
            <BrandIcon name="heart" size={24} />
          </span>

          <span
            className="
              rounded-full bg-brand-soft
              px-3 py-1.5 text-[11px]
              font-semibold text-brand-text
            "
          >
            Your feedback
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium text-muted">
            {hasTotal ? "Total reviews" : "Reviews loaded"}
          </span>

          <p
            className="
              font-display !text-[48px]
              !font-extrabold !leading-none
              !tracking-headline tabular-nums
              !text-ink
            "
          >
            {NUMBER_FORMAT.format(total)}
          </p>
        </div>

        <p className="mt-auto border-t border-line pt-4 text-xs leading-6 text-muted">
          Reviews you have shared following completed salon appointments.
        </p>
      </article>

      {/* Average submitted rating */}

      <article className={CARD}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <span
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <StarIcon className="h-6 w-6" />
          </span>

          <span
            className="
              rounded-full bg-secondary
              px-3 py-1.5 text-[11px]
              font-medium text-muted
            "
          >
            Your ratings
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium text-muted">
            {partial ? "Loaded review average" : "Average rating given"}
          </span>

          <div className="flex items-baseline gap-2">
            <span
              className="
                font-display text-[48px]
                font-extrabold leading-none
                tracking-headline tabular-nums
                text-ink
              "
            >
              {average !== null ? average.toFixed(1) : "—"}
            </span>

            {average !== null && (
              <span className="text-base text-muted">/ 5</span>
            )}
          </div>

          <RatingStars rating={average} large />
        </div>

        <p className="mt-auto border-t border-line pt-4 text-xs leading-6 text-muted">
          {average !== null
            ? "Calculated from the valid ratings currently loaded."
            : "No submitted ratings available yet."}
        </p>
      </article>
    </section>
  );
}

// ============================================================
// REVIEW IDENTITY
// ============================================================

function ReviewIdentity({ review }) {
  const appointmentId = getAppointmentId(review);

  return (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-4">
        <span
          className="
            flex h-14 w-14 shrink-0
            items-center justify-center
            rounded-2xl bg-brand text-brand-on
          "
        >
          <BrandIcon name="scissors" size={26} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.12em] text-brand-text
            "
          >
            REVIEWED TREATMENT
          </span>

          <h3
            className="
              break-words font-display
              !text-xl !font-extrabold
              !tracking-tight !text-ink
            "
          >
            {getServiceName(review)}
          </h3>

          {appointmentId != null && (
            <span className="text-xs text-muted">
              Appointment #{appointmentId}
            </span>
          )}
        </div>
      </div>

      {review.createdAt && (
        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-secondary
            px-3 py-1.5 text-[11px]
            font-medium text-muted
          "
        >
          <BrandIcon name="calendar" size={14} />

          {formatBookingDate(review.createdAt)}
        </span>
      )}
    </header>
  );
}

// ============================================================
// REVIEWED PROFESSIONAL
// ============================================================

function ProfessionalInformation({ name }) {
  if (!name) return null;

  return (
    <div
      className="
        flex min-w-0 items-center gap-3
        rounded-card border border-line
        bg-canvas p-3.5
      "
    >
      <span
        aria-hidden="true"
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-xl bg-brand-soft
          text-sm font-extrabold text-brand-text
        "
      >
        {getInitials(name)}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[11px] font-medium text-muted">
          Your salon professional
        </span>

        <p className="break-words text-sm font-bold text-ink">{name}</p>
      </div>

      <BrandIcon name="user" size={19} className="text-muted" />
    </div>
  );
}

// ============================================================
// WRITTEN FEEDBACK
// ============================================================

function WrittenFeedback({ comment }) {
  const hasComment = typeof comment === "string" && Boolean(comment.trim());

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2">
        <BrandIcon name="heart" size={17} className="text-brand-text" />

        <h4 className="!text-sm !font-bold !text-ink">Your feedback</h4>
      </div>

      <div
        className="
          relative min-w-0 rounded-card
          border border-line bg-canvas
          px-4 pb-4 pt-10 sm:px-5
        "
      >
        <span
          aria-hidden="true"
          className="
            absolute left-4 top-2
            font-serif text-4xl
            leading-none text-brand-text
          "
        >
          “
        </span>

        {hasComment ? (
          <p className="whitespace-pre-line break-words text-sm leading-7 text-ink">
            {comment}
          </p>
        ) : (
          <p className="text-sm italic leading-6 text-muted">
            No written feedback provided.
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================
// DELETE CONFIRMATION
// ============================================================

function DeleteConfirmation({ busy, error, onConfirm, onCancel }) {
  return (
    <section
      aria-label="Confirm review deletion"
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-danger/20
        bg-danger-soft p-4 sm:p-5
      "
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl border border-danger/20
            bg-surface text-danger
          "
        >
          <DeleteIcon />
        </span>

        <div className="flex min-w-0 flex-col gap-2">
          <h4
            className="
              font-display !text-base
              !font-extrabold !text-danger
            "
          >
            Delete this review?
          </h4>

          <p className="text-xs leading-6 text-muted">
            Your rating and written feedback will be permanently removed. This
            action cannot be undone.
          </p>
        </div>
      </div>

      <FormError message={error} />

      <div className="flex min-w-0 flex-col gap-3 border-t border-danger/20 pt-4 sm:flex-row">
        <Button
          variant="danger"
          loading={busy}
          disabled={busy}
          onClick={onConfirm}
        >
          {!busy && <DeleteIcon />}

          {busy ? "Deleting review..." : "Confirm deletion"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Keep review
        </Button>
      </div>
    </section>
  );
}

// ============================================================
// REVIEW CARD
// ============================================================

function ReviewCard({
  review,
  mode,
  busy,
  controlsDisabled,
  error,
  onEdit,
  onDelete,
  onConfirmDelete,
  onCancel,
  onSave,
}) {
  const appointmentId = getAppointmentId(review);

  const staffName = getStaffName(review);

  return (
    <article
      className={`
        ${CARD}
        scroll-mt-28 transition-colors duration-200
        motion-reduce:transition-none

        ${
          mode === "edit"
            ? "!border-brand/30"
            : mode === "delete"
              ? "!border-danger/30"
              : ""
        }
      `}
    >
      {/* Treatment and review information */}

      <ReviewIdentity review={review} />

      <ProfessionalInformation name={staffName} />

      {mode === "edit" ? (
        <>
          {/* Editing information */}

          <div
            className="
              flex items-start gap-3
              rounded-xl border border-brand/10
              bg-brand-soft p-4
            "
          >
            <BrandIcon
              name="info"
              size={19}
              className="mt-0.5 text-brand-text"
            />

            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="text-xs font-bold text-brand-text">
                Editing your review
              </p>

              <p className="text-xs leading-6 text-muted">
                Update your rating and written feedback about this appointment.
              </p>
            </div>
          </div>

          {/* Existing shared review form */}

          <ReviewForm
            key={review.id}
            initialReview={review}
            disabled={busy}
            onSubmit={onSave}
            onCancel={onCancel}
          />
        </>
      ) : (
        <>
          {/* Submitted rating */}

          <ReviewRating rating={review.rating} />

          {/* Submitted comment */}

          <WrittenFeedback comment={review.comment} />

          {/* Management controls */}

          {mode === "delete" ? (
            <DeleteConfirmation
              busy={busy}
              error={error}
              onConfirm={onConfirmDelete}
              onCancel={onCancel}
            />
          ) : (
            <footer
              className="
                flex min-w-0 flex-wrap
                items-center justify-between gap-4
                border-t border-line pt-5
              "
            >
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  disabled={controlsDisabled}
                  onClick={onEdit}
                >
                  <EditIcon />
                  Edit review
                </Button>

                <Button
                  variant="danger"
                  disabled={controlsDisabled}
                  onClick={onDelete}
                >
                  <DeleteIcon />
                  Delete
                </Button>
              </div>

              {appointmentId != null && (
                <Link
                  to={`/account/appointments/${encodeURIComponent(appointmentId)}`}
                  className={`
                    ${FOCUS}
                    inline-flex min-h-[40px]
                    items-center gap-2 rounded-lg
                    px-2 py-2 text-xs font-semibold
                    !text-brand-text
                    hover:bg-brand-soft
                    motion-reduce:transition-none
                  `}
                >
                  View appointment
                  <BrandIcon name="arrow" size={16} />
                </Link>
              )}
            </footer>
          )}
        </>
      )}
    </article>
  );
}

// ============================================================
// REVIEW RESULTS TOOLBAR
// ============================================================

function ResultsToolbar({
  loading,
  error,
  count,
  total,
  partial,
  disabled,
  onRefresh,
}) {
  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface px-4 py-3
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <BrandIcon name="heart" size={20} className="text-brand-text" />

        <p role="status" aria-live="polite" className="text-sm text-muted">
          {loading ? (
            "Loading your reviews..."
          ) : error ? (
            "Reviews currently unavailable"
          ) : (
            <>
              <strong className="font-bold tabular-nums text-ink">
                {NUMBER_FORMAT.format(count)}
              </strong>{" "}
              {count === 1 ? "review" : "reviews"}
              {partial && total > count
                ? ` of ${NUMBER_FORMAT.format(total)}`
                : ""}
              {partial ? " loaded" : " submitted"}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-secondary
            px-3 py-1.5 text-[11px]
            font-medium text-muted
          "
        >
          <BrandIcon name="clock" size={14} />
          Newest first
        </span>

        <Button
          variant="secondary"
          size="sm"
          disabled={loading || disabled}
          onClick={onRefresh}
        >
          <RefreshIcon />
          Refresh
        </Button>
      </div>
    </div>
  );
}

// ============================================================
// REVIEW LOADING SKELETON
// ============================================================

function ReviewSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your reviews"
      className="
        flex min-w-0 animate-pulse
        flex-col gap-5
        motion-reduce:animate-none
      "
    >
      {/* Statistics skeleton */}

      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className={CARD} aria-hidden="true">
            <div className="flex items-center justify-between gap-3">
              <div className="h-12 w-12 rounded-xl bg-brand-soft" />

              <div className="h-6 w-24 rounded-full bg-secondary" />
            </div>

            <div className="h-4 w-32 rounded bg-line" />

            <div className="h-12 w-20 rounded-lg bg-secondary" />

            <div className="border-t border-line pt-4">
              <div className="h-3 w-3/4 rounded bg-secondary" />
            </div>
          </div>
        ))}
      </div>

      {/* Individual review skeletons */}

      {[0, 1, 2].map((index) => (
        <div key={index} className={CARD} aria-hidden="true">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className="h-14 w-14 shrink-0 rounded-2xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-3 w-24 rounded bg-secondary" />

                <div className="h-6 w-2/3 rounded bg-line" />

                <div className="h-3 w-28 rounded bg-secondary" />
              </div>
            </div>

            <div className="h-6 w-24 rounded-full bg-secondary" />
          </div>

          {/* Professional information */}

          <div className="h-16 rounded-card bg-secondary" />

          {/* Rating */}

          <div className="flex items-center gap-3 rounded-card border border-line bg-canvas p-4">
            <div className="h-12 w-12 shrink-0 rounded-xl bg-brand-soft" />

            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="h-4 w-24 rounded bg-line" />

              <div className="h-5 w-28 rounded bg-secondary" />
            </div>
          </div>

          {/* Written feedback */}

          <div className="flex flex-col gap-3 rounded-card border border-line bg-canvas p-4">
            <div className="h-3 w-32 rounded bg-line" />

            <div className="h-3 w-full rounded bg-secondary" />

            <div className="h-3 w-2/3 rounded bg-secondary" />
          </div>

          {/* Review management */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <div className="flex gap-3">
              <div className="h-11 w-28 rounded-xl bg-secondary" />

              <div className="h-11 w-20 rounded-xl bg-secondary" />
            </div>

            <div className="h-4 w-28 rounded bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ERROR STATE
// ============================================================

function ReviewError({ error, onRetry }) {
  return (
    <section className={CARD}>
      <div className="flex min-w-0 items-start gap-4">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-danger-soft text-danger
          "
        >
          <BrandIcon name="info" size={23} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 className="font-display !text-lg !font-extrabold !text-ink">
            Unable to load reviews
          </h2>

          <p className="text-xs leading-6 text-muted">
            Your submitted reviews could not be retrieved.
          </p>
        </div>
      </div>

      <FormError message={error} />

      <Button variant="secondary" onClick={onRetry} className="self-start">
        <RefreshIcon />
        Try again
      </Button>
    </section>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ partial }) {
  return (
    <section
      className={`
        ${CARD}
        items-center gap-5
        py-12 text-center sm:py-16
      `}
    >
      <span
        className="
          flex h-20 w-20 shrink-0
          items-center justify-center
          rounded-2xl bg-brand-soft
          text-brand-text
        "
      >
        <StarIcon className="h-10 w-10" />
      </span>

      <div className="flex flex-col gap-3">
        <h2
          className="
            font-display !text-2xl
            !font-extrabold !tracking-tight
            !text-ink
          "
        >
          {partial ? "No reviews in the current results" : "No reviews yet"}
        </h2>

        <p className="max-w-sm text-sm leading-7 text-muted">
          {partial
            ? "No individual reviews were returned by the current API request."
            : "Share your experience after completing a salon appointment. Your ratings and feedback will appear here."}
        </p>
      </div>

      <Link to={COMPLETED_APPOINTMENTS_PATH} className={PRIMARY_LINK}>
        <BrandIcon name="calendar" size={18} />
        View completed appointments
        <BrandIcon name="arrow" size={17} />
      </Link>
    </section>
  );
}

// ============================================================
// REVIEW GUIDANCE
// ============================================================

function ReviewGuidance() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-4
        rounded-panel border border-brand/20
        bg-brand-soft p-5 sm:p-6
      "
    >
      <span
        className="
          flex h-11 w-11 shrink-0
          items-center justify-center
          rounded-xl bg-brand text-brand-on
        "
      >
        <BrandIcon name="heart" size={23} />
      </span>

      <div className="flex min-w-0 flex-col gap-3">
        <h2
          className="
            font-display !text-base
            !font-extrabold !text-ink
          "
        >
          Your experience matters.
        </h2>

        <p className="text-xs leading-6 text-muted">
          Your feedback helps other customers discover treatments and
          professionals that are right for them. You can submit one review for
          each completed appointment.
        </p>

        <p className="text-xs leading-6 text-muted">
          Submitted reviews are publicly visible. You can update or delete your
          own reviews from this page at any time.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// REVIEW DISCOVERY SHORTCUT
// ============================================================

function ReviewShortcut() {
  return (
    <section
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-5
        rounded-panel border border-line
        bg-surface p-5 sm:p-6
      "
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="calendar" size={23} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 className="!text-sm !font-bold !text-ink">
            Recently visited Blissora?
          </h2>

          <p className="text-xs leading-6 text-muted">
            Select a completed appointment to share your salon experience.
          </p>
        </div>
      </div>

      <Link to={COMPLETED_APPOINTMENTS_PATH} className={SECONDARY_LINK}>
        Completed appointments
        <BrandIcon name="arrow" size={17} />
      </Link>
    </section>
  );
}

// ============================================================
// MAIN CUSTOMER REVIEWS PAGE
// ============================================================

export default function ReviewsPage() {
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [activeReview, setActiveReview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const selectedReviewRef = useRef(null);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;

  const reviews = current?.reviews || [];

  const error = current?.error;

  const selectionOpen = Boolean(activeReview);

  const controlsDisabled = busy || selectionOpen;

  // ==========================================================
  // LOAD AUTHENTICATED CUSTOMER REVIEWS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        const data = await getMyReviews(
          {},
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.reviews;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected customer reviews response.");
        }

        // Display newest reviews first.

        const sorted = [...records].sort(
          (a, b) =>
            (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
        );

        setResult({
          attempt,
          reviews: sorted,
          pagination: data?.pagination,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          attempt,

          error: errorMessage(error, "Unable to load your reviews."),
        });
      }
    }

    void loadReviews();

    return () => controller.abort();
  }, [attempt]);

  // ==========================================================
  // SCROLL TO SELECTED REVIEW
  // ==========================================================

  useEffect(() => {
    if (activeReview) {
      selectedReviewRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [activeReview]);

  // ==========================================================
  // REVIEW STATISTICS
  // ==========================================================

  const reportedTotal = parseInteger(current?.pagination?.total);

  const hasReportedTotal =
    reportedTotal !== null && reportedTotal >= reviews.length;

  const total = hasReportedTotal ? reportedTotal : reviews.length;

  const partial =
    Number(current?.pagination?.totalPages) > 1 || total > reviews.length;

  // ==========================================================
  // REVIEW SELECTION
  // ==========================================================

  function resetSelection() {
    setActiveReview(null);
    setActionError("");
  }

  function closeSelection() {
    if (actionLock.current) return;

    resetSelection();
  }

  function openReview(reviewId, mode) {
    if (
      actionLock.current ||
      selectionOpen ||
      !["edit", "delete"].includes(mode)
    ) {
      return;
    }

    const reviewExists = reviews.some((review) => review.id === reviewId);

    if (!reviewExists) return;

    setActionError("");

    setActiveReview({
      id: reviewId,
      mode,
    });
  }

  // ==========================================================
  // REFRESH REVIEWS
  // ==========================================================

  function refresh() {
    if (actionLock.current || selectionOpen) {
      return;
    }

    resetSelection();

    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // UPDATE CUSTOMER REVIEW
  // ==========================================================

  async function handleSave(reviewId, values) {
    if (
      actionLock.current ||
      activeReview?.id !== reviewId ||
      activeReview?.mode !== "edit"
    ) {
      throw new Error("This review cannot be updated right now.");
    }

    actionLock.current = true;

    setBusy(true);
    setActionError("");

    try {
      await updateReview(reviewId, values);

      showToast("Review updated successfully.", "success");

      resetSelection();

      // Retrieve authoritative review data.

      setAttempt((previous) => previous + 1);
    } finally {
      actionLock.current = false;
      setBusy(false);
    }

    // ReviewForm handles rejected submission promises
    // and displays its own validation and server errors.
  }

  // ==========================================================
  // DELETE CUSTOMER REVIEW
  // ==========================================================

  async function handleDelete(reviewId) {
    if (
      actionLock.current ||
      activeReview?.id !== reviewId ||
      activeReview?.mode !== "delete"
    ) {
      return;
    }

    actionLock.current = true;

    setBusy(true);
    setActionError("");

    try {
      await deleteReview(reviewId);

      showToast("Review deleted successfully.", "success");

      resetSelection();

      setAttempt((previous) => previous + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to delete your review."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="my-reviews-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page introduction */}

      <PageHeader />

      {/* Review statistics */}

      {!loading && !error && (
        <ReviewSummary
          reviews={reviews}
          total={total}
          hasTotal={hasReportedTotal}
          partial={partial}
        />
      )}

      {/* Submitted reviews */}

      <section
        aria-labelledby="review-history-title"
        className="flex min-w-0 flex-col gap-4"
      >
        <header className="flex min-w-0 flex-col gap-1.5">
          <h2
            id="review-history-title"
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Your submitted reviews
          </h2>

          <p className="text-xs leading-5 text-muted">
            Manage the ratings and feedback you have shared.
          </p>
        </header>

        {/* Results toolbar */}

        <ResultsToolbar
          loading={loading}
          error={error}
          count={reviews.length}
          total={total}
          partial={partial}
          disabled={controlsDisabled}
          onRefresh={refresh}
        />

        {/* Review results */}

        <div aria-busy={loading} className="min-w-0">
          {loading ? (
            <ReviewSkeleton />
          ) : error ? (
            <ReviewError error={error} onRetry={refresh} />
          ) : reviews.length === 0 ? (
            <EmptyState partial={partial} />
          ) : (
            <div className="flex min-w-0 flex-col gap-5">
              {reviews.map((review) => {
                const selected = activeReview?.id === review.id;

                return (
                  <div
                    key={review.id}
                    ref={selected ? selectedReviewRef : null}
                    className="min-w-0 scroll-mt-28"
                  >
                    <ReviewCard
                      review={review}
                      mode={selected ? activeReview.mode : null}
                      busy={selected && busy}
                      controlsDisabled={controlsDisabled}
                      error={selected ? actionError : ""}
                      onEdit={() => openReview(review.id, "edit")}
                      onDelete={() => openReview(review.id, "delete")}
                      onConfirmDelete={() => handleDelete(review.id)}
                      onCancel={closeSelection}
                      onSave={(values) => handleSave(review.id, values)}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Loaded review scope */}

        {!loading && !error && partial && (
          <div
            className="
              flex min-w-0 items-start gap-3
              rounded-xl border border-line
              bg-surface p-4
            "
          >
            <BrandIcon
              name="info"
              size={18}
              className="mt-0.5 text-brand-text"
            />

            <p className="text-xs leading-6 text-muted">
              Showing {NUMBER_FORMAT.format(reviews.length)} reviews returned by
              the current API request.
              {total > reviews.length && (
                <>
                  {" "}
                  The reported total includes additional reviews that are not
                  currently displayed.
                </>
              )}
            </p>
          </div>
        )}
      </section>

      {/* Completed appointment shortcut */}

      {!loading && !error && reviews.length > 0 && <ReviewShortcut />}

      {/* Review information */}

      <ReviewGuidance />
    </section>
  );
}
