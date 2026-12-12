import { useEffect, useState } from "react";

import { getStaffReviews } from "../../api/staffWorkspace.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { formatBookingDate } from "../../utils/booking";

// ============================================================
// STYLES
// ============================================================

const CARD = `
  flex min-w-0 flex-col gap-5
  rounded-panel border border-line
  bg-surface p-5 text-ink
  shadow-card sm:p-6
`;

const NUMBER_FORMAT = new Intl.NumberFormat("en-IN");

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

// ============================================================
// HELPERS
// ============================================================

function parseNumber(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function isValidRating(value) {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

function getInitials(name) {
  return (
    (name || "Customer")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "C"
  );
}

function getCustomerName(review) {
  return (
    review.customerName ||
    review.customer?.name ||
    review.appointment?.customer?.name ||
    "Customer"
  );
}

function getServiceName(review) {
  return review.serviceName || review.appointment?.serviceName || null;
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

// ============================================================
// REFRESH ICON
// ============================================================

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

// ============================================================
// PAGE HEADER
// ============================================================

function PageHeader({ loading, onRefresh }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          CUSTOMER EXPERIENCE
        </span>

        <h1
          id="staff-reviews-title"
          className="
            font-display !text-3xl
            !font-extrabold !tracking-headline
            !text-ink sm:!text-4xl
          "
        >
          Customer reviews
          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          Explore customer ratings and feedback about your treatments and
          professional services.
        </p>
      </div>

      <Button variant="secondary" disabled={loading} onClick={onRefresh}>
        <RefreshIcon />
        Refresh reviews
      </Button>
    </header>
  );
}

// ============================================================
// STAR ICON
// ============================================================

function StarIcon({ className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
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

// ============================================================
// STAR RATING
// ============================================================

function RatingStars({ rating, large = false }) {
  const value = parseNumber(rating);

  if (value === null || value < 1 || value > 5) {
    return null;
  }

  const size = large ? "h-6 w-6" : "h-5 w-5";

  return (
    <div
      role="img"
      aria-label={`${Number(value.toFixed(1))} out of 5 stars`}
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

            {/* Filled portion */}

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
// INDIVIDUAL REVIEW RATING
// ============================================================

function ReviewRating({ rating }) {
  const value = parseNumber(rating);

  if (!isValidRating(value)) {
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
          <span className="text-sm font-bold text-ink">
            {RATING_LABELS[value]}
          </span>

          <RatingStars rating={value} />
        </div>
      </div>

      <span className="text-[11px] font-medium text-muted">
        Customer rating
      </span>
    </div>
  );
}

// ============================================================
// AVERAGE RATING CARD
// ============================================================

function AverageRatingCard({ average, label }) {
  return (
    <article className={CARD}>
      {/* Metric heading */}

      <div className="flex items-start justify-between gap-3">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand text-brand-on
          "
        >
          <StarIcon className="h-6 w-6" />
        </span>

        <span
          className="
            rounded-full bg-brand-soft
            px-3 py-1.5 text-[11px]
            font-semibold text-brand-text
          "
        >
          Customer satisfaction
        </span>
      </div>

      {/* Average rating */}

      <div className="flex min-w-0 flex-col gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>

        <div className="flex items-baseline gap-2">
          <span
            className="
              font-display text-[48px]
              font-extrabold leading-none
              tracking-headline tabular-nums
              text-ink sm:text-[56px]
            "
          >
            {average !== null ? average.toFixed(1) : "—"}
          </span>

          {average !== null && (
            <span className="text-lg font-medium text-muted">/ 5</span>
          )}
        </div>

        {average !== null ? (
          <RatingStars rating={average} large />
        ) : (
          <div aria-hidden="true" className="flex items-center gap-1">
            {Array.from({ length: 5 }, (_, index) => (
              <StarIcon key={index} className="h-6 w-6 text-line-strong" />
            ))}
          </div>
        )}
      </div>

      {/* Statistic description */}

      <div className="mt-auto border-t border-line pt-4">
        <p className="text-xs leading-6 text-muted">
          {average !== null
            ? "Based on submitted customer ratings."
            : "No customer ratings are available yet."}
        </p>
      </div>
    </article>
  );
}

// ============================================================
// TOTAL REVIEWS CARD
// ============================================================

function TotalReviewsCard({ total, label, loadedCount }) {
  return (
    <article className={CARD}>
      <div className="flex items-start justify-between gap-3">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="heart" size={25} />
        </span>

        <span
          className="
            rounded-full bg-secondary
            px-3 py-1.5 text-[11px]
            font-medium text-muted
          "
        >
          Customer feedback
        </span>
      </div>

      {/* Total reviews */}

      <div className="flex min-w-0 flex-col gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>

        <p
          className="
            font-display !text-[48px]
            !font-extrabold !leading-none
            !tracking-headline tabular-nums
            !text-ink sm:!text-[56px]
          "
        >
          {NUMBER_FORMAT.format(total)}
        </p>

        <span className="flex items-center gap-2 text-xs text-muted">
          <BrandIcon name="grid" size={15} className="text-brand-text" />
          {NUMBER_FORMAT.format(loadedCount)}{" "}
          {loadedCount === 1
            ? "review currently displayed"
            : "reviews currently displayed"}
        </span>
      </div>

      <div className="mt-auto border-t border-line pt-4">
        <p className="text-xs leading-6 text-muted">
          Feedback received from customers after their completed salon
          appointments.
        </p>
      </div>
    </article>
  );
}

// ============================================================
// RATING SUMMARY
// ============================================================

function RatingSummary({
  average,
  total,
  averageLabel,
  totalLabel,
  loadedCount,
}) {
  return (
    <section
      aria-labelledby="rating-summary-title"
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="rating-summary-title"
          className="
            font-display !text-lg
            !font-extrabold !text-ink
          "
        >
          Feedback overview
        </h2>

        <span className="text-xs font-medium text-muted">
          Your professional ratings
        </span>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <AverageRatingCard average={average} label={averageLabel} />

        <TotalReviewsCard
          total={total}
          label={totalLabel}
          loadedCount={loadedCount}
        />
      </div>
    </section>
  );
}

// ============================================================
// CUSTOMER AVATAR
// ============================================================

function CustomerAvatar({ name }) {
  return (
    <span
      aria-hidden="true"
      className="
        flex h-12 w-12 shrink-0
        items-center justify-center
        rounded-xl bg-brand-soft
        font-display text-base
        font-extrabold text-brand-text
      "
    >
      {getInitials(name)}
    </span>
  );
}

// ============================================================
// REVIEW CARD
// ============================================================

function ReviewCard({ review }) {
  const customerName = getCustomerName(review);
  const serviceName = getServiceName(review);

  const hasComment =
    typeof review.comment === "string" && Boolean(review.comment.trim());

  return (
    <article
      className={`
        ${CARD}
        transition-colors duration-200
        hover:border-line-strong
        motion-reduce:transition-none
      `}
    >
      {/* Customer identity */}

      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <CustomerAvatar name={customerName} />

          <div className="flex min-w-0 flex-col gap-1.5">
            <h3
              className="
                break-words !text-sm
                !font-bold !text-ink
              "
            >
              {customerName}
            </h3>

            <span className="text-xs text-muted">Blissora customer</span>
          </div>
        </div>

        {review.createdAt && (
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <BrandIcon name="calendar" size={14} />

            {formatBookingDate(review.createdAt)}
          </span>
        )}
      </header>

      {/* Customer rating */}

      <ReviewRating rating={review.rating} />

      {/* Reviewed treatment */}

      {serviceName && (
        <div
          className="
            flex min-w-0 items-center gap-3
            rounded-xl border border-line
            bg-canvas p-3.5
          "
        >
          <span
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-lg bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="scissors" size={19} />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-muted">Reviewed treatment</span>

            <span className="break-words text-xs font-semibold text-ink">
              {serviceName}
            </span>
          </div>
        </div>
      )}

      {/* Written customer feedback */}

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-center gap-2">
          <BrandIcon name="heart" size={16} className="text-brand-text" />

          <h4 className="!text-xs !font-bold !text-ink">Customer feedback</h4>
        </div>

        <div
          className="
            relative min-w-0 rounded-card
            border border-line bg-canvas
            px-4 pb-4 pt-10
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
            <p
              className="
                whitespace-pre-line break-words
                text-sm leading-7 text-ink
              "
            >
              {review.comment}
            </p>
          ) : (
            <p className="text-xs italic leading-6 text-muted">
              No written feedback provided.
            </p>
          )}
        </div>
      </div>

      {/* Review information */}

      <footer
        className="
          mt-auto flex min-w-0 flex-wrap
          items-center justify-between gap-3
          border-t border-line pt-4
        "
      >
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
          <BrandIcon name="check" size={15} className="text-success" />
          Customer-submitted review
        </span>

        {review.id != null && (
          <span className="text-[11px] text-muted">Review #{review.id}</span>
        )}
      </footer>
    </article>
  );
}

// ============================================================
// FEEDBACK TOOLBAR
// ============================================================

function FeedbackToolbar({ count, total, partial }) {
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

        <p role="status" className="text-sm text-muted">
          <strong className="font-bold tabular-nums text-ink">
            {NUMBER_FORMAT.format(count)}
          </strong>{" "}
          {count === 1 ? "review" : "reviews"}
          {partial && total > count ? ` of ${NUMBER_FORMAT.format(total)}` : ""}
          {" displayed"}
        </p>
      </div>

      <span
        className="
          inline-flex items-center gap-1.5
          rounded-full bg-secondary
          px-3 py-1.5 text-xs
          font-medium text-muted
        "
      >
        <BrandIcon name="clock" size={14} />
        Newest first
      </span>
    </div>
  );
}

// ============================================================
// EMPTY REVIEW STATE
// ============================================================

function EmptyState({ partial }) {
  return (
    <div
      className={`
        ${CARD}
        items-center gap-4
        py-14 text-center
      `}
    >
      <span
        className="
          flex h-16 w-16 items-center
          justify-center rounded-2xl
          bg-brand-soft text-brand-text
        "
      >
        <StarIcon className="h-8 w-8" />
      </span>

      <h3
        className="
          font-display !text-xl
          !font-extrabold !text-ink
        "
      >
        {partial ? "No reviews in the current results" : "No reviews yet"}
      </h3>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {partial
          ? "No individual reviews were returned by the current request."
          : "Customer ratings and feedback submitted after completed appointments will appear here."}
      </p>

      <span
        className="
          inline-flex items-center gap-2
          rounded-full bg-secondary
          px-3.5 py-2 text-xs
          font-medium text-muted
        "
      >
        <BrandIcon name="heart" size={15} />
        Customer experience
      </span>
    </div>
  );
}

// ============================================================
// REVIEW HISTORY
// ============================================================

function ReviewHistory({ reviews, total, partial }) {
  return (
    <section
      aria-labelledby="received-feedback-title"
      className="flex min-w-0 flex-col gap-4"
    >
      {/* Section heading */}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            id="received-feedback-title"
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Received feedback
          </h2>

          <p className="text-xs leading-5 text-muted">
            Read feedback shared by your customers.
          </p>
        </div>
      </div>

      {/* Results summary */}

      <FeedbackToolbar count={reviews.length} total={total} partial={partial} />

      {/* Customer reviews */}

      {reviews.length ? (
        <div className="grid min-w-0 gap-5 xl:grid-cols-2">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      ) : (
        <EmptyState partial={partial} />
      )}

      {/* Scope of loaded feedback */}

      {partial && (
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
            className="mt-0.5 shrink-0 text-brand-text"
          />

          <p className="text-xs leading-6 text-muted">
            Showing {reviews.length} reviews returned by the current API
            request.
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
  );
}

// ============================================================
// REVIEWS LOADING SKELETON
// ============================================================

function ReviewsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading customer reviews"
      className="
        flex min-w-0 animate-pulse
        flex-col gap-6
        motion-reduce:animate-none
      "
    >
      {/* Rating statistics skeleton */}

      <div className="h-5 w-40 rounded-lg bg-line" />

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className={CARD}>
            <div className="flex items-center justify-between gap-3">
              <div className="h-12 w-12 shrink-0 rounded-xl bg-brand-soft" />

              <div className="h-6 w-28 rounded-full bg-secondary" />
            </div>

            <div className="h-4 w-28 rounded bg-line" />

            <div className="h-14 w-24 rounded-lg bg-secondary" />

            <div className="flex gap-2">
              {Array.from({ length: 5 }, (_, star) => (
                <div key={star} className="h-5 w-5 rounded bg-brand-soft" />
              ))}
            </div>

            <div className="border-t border-line pt-4">
              <div className="h-3 w-3/4 rounded bg-secondary" />
            </div>
          </div>
        ))}
      </div>

      {/* Review history skeleton */}

      <div className="h-5 w-44 rounded-lg bg-line" />

      <div className="h-12 rounded-card border border-line bg-surface" />

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={CARD}>
            {/* Customer identity */}

            <div className="flex min-w-0 items-center gap-3">
              <div className="h-12 w-12 shrink-0 rounded-xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-4 w-2/3 rounded bg-line" />

                <div className="h-3 w-1/2 rounded bg-secondary" />
              </div>
            </div>

            {/* Rating */}

            <div className="flex items-center gap-3 rounded-card border border-line bg-canvas p-4">
              <div className="h-12 w-12 shrink-0 rounded-xl bg-brand-soft" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-4 w-20 rounded bg-line" />

                <div className="h-5 w-28 rounded bg-secondary" />
              </div>
            </div>

            {/* Treatment */}

            <div className="h-14 rounded-xl bg-secondary" />

            {/* Written feedback */}

            <div className="flex flex-col gap-3">
              <div className="h-4 w-32 rounded bg-line" />

              <div className="flex flex-col gap-3 rounded-card border border-line bg-canvas p-4">
                <div className="h-3 w-full rounded bg-secondary" />

                <div className="h-3 w-full rounded bg-secondary" />

                <div className="h-3 w-2/3 rounded bg-secondary" />
              </div>
            </div>

            {/* Review footer */}

            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <div className="h-3 w-28 rounded bg-secondary" />

              <div className="h-3 w-16 rounded bg-line" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// ERROR STATE
// ============================================================

function ErrorState({ error, onRetry }) {
  return (
    <section className={CARD}>
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-danger-soft text-danger
          "
        >
          <BrandIcon name="info" size={22} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            className="
              font-display !text-lg
              !font-extrabold !text-ink
            "
          >
            Customer reviews unavailable
          </h2>

          <p className="text-xs leading-5 text-muted">
            Your customer feedback could not be loaded.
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
// REVIEW INFORMATION
// ============================================================

function ReviewInformation() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-3
        rounded-card border border-brand/10
        bg-brand-soft p-4 sm:p-5
      "
    >
      <BrandIcon
        name="shield"
        size={20}
        className="mt-0.5 shrink-0 text-brand-text"
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-xs font-bold text-brand-text">
          Customer feedback and professional growth
        </p>

        <p className="text-xs leading-6 text-muted">
          Reviews are submitted by customers after completed appointments. This
          workspace allows you to view feedback associated with your
          professional services. Customer reviews cannot be edited or deleted
          from the staff workspace.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// MAIN STAFF REVIEWS PAGE
// ============================================================

export default function StaffReviewsPage() {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;
  const error = current?.error;

  const reviews = current?.reviews || [];

  // ==========================================================
  // LOAD CUSTOMER REVIEWS
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        const data = await getStaffReviews({}, { signal: controller.signal });

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.reviews;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected staff reviews response.");
        }

        // Display the newest reviews first.

        const sorted = [...records].sort(
          (a, b) =>
            (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
        );

        setResult({
          attempt,
          reviews: sorted,
          averageRating: data?.averageRating,
          totalReviews: data?.totalReviews,
          pagination: data?.pagination,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          attempt,

          error: errorMessage(error, "Unable to load your customer reviews."),
        });
      }
    }

    void loadReviews();

    return () => controller.abort();
  }, [attempt]);

  // ==========================================================
  // BACKEND AGGREGATE STATISTICS
  // ==========================================================

  const reportedAverage = parseNumber(current?.averageRating);

  const hasReportedAverage =
    reportedAverage !== null && reportedAverage >= 1 && reportedAverage <= 5;

  const reportedTotal = parseNumber(
    current?.totalReviews ?? current?.pagination?.total,
  );

  const hasReportedTotal =
    Number.isSafeInteger(reportedTotal) && reportedTotal >= reviews.length;

  // ==========================================================
  // FALLBACK STATISTICS
  // ==========================================================

  const validRatings = reviews
    .map((review) => parseNumber(review.rating))
    .filter(isValidRating);

  const loadedAverage = validRatings.length
    ? validRatings.reduce((sum, rating) => sum + rating, 0) /
      validRatings.length
    : null;

  // Prefer authoritative backend statistics.

  const average = hasReportedAverage ? reportedAverage : loadedAverage;

  const total = hasReportedTotal ? reportedTotal : reviews.length;

  // Identify partial review results.

  const partial =
    total > reviews.length || Number(current?.pagination?.totalPages) > 1;

  // ==========================================================
  // REFRESH REVIEWS
  // ==========================================================

  function refresh() {
    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="staff-reviews-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page introduction */}

      <PageHeader loading={loading} onRefresh={refresh} />

      {/* Review data */}

      <div
        aria-busy={loading}
        className="
          flex min-w-0 flex-col gap-6
          sm:gap-8
        "
      >
        {loading ? (
          <ReviewsSkeleton />
        ) : error ? (
          <ErrorState error={error} onRetry={refresh} />
        ) : (
          <>
            {/* Customer rating statistics */}

            <RatingSummary
              average={average}
              total={total}
              loadedCount={reviews.length}
              averageLabel={
                hasReportedAverage ? "Average rating" : "Loaded review average"
              }
              totalLabel={hasReportedTotal ? "Total reviews" : "Reviews loaded"}
            />

            {/* Review history */}

            <ReviewHistory reviews={reviews} total={total} partial={partial} />
          </>
        )}
      </div>

      {/* Staff review permissions */}

      <ReviewInformation />
    </section>
  );
}
