import { useEffect, useState } from "react";

import { getStaffReviews } from "../../api/staffWorkspace.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";

import { formatBookingDate } from "../../utils/booking";

const CARD = `
  flex min-w-0 flex-col gap-4 rounded-card
  border border-line bg-surface p-5 shadow-soft
`;

const SECONDARY = `
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:opacity-50
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

function parseNumber(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function ReviewRating({ rating }) {
  const value = parseNumber(rating);

  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return <span className="text-xs text-muted">Rating unavailable</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <span
        role="img"
        aria-label={`${value} out of 5 stars`}
        className="text-xl tracking-wide text-brand"
      >
        {"★".repeat(value)}

        <span className="text-brand-accent">{"☆".repeat(5 - value)}</span>
      </span>

      <span className="text-xs font-semibold text-muted">{value}/5</span>
    </div>
  );
}

function ReviewCard({ review }) {
  const customerName =
    review.customerName ||
    review.customer?.name ||
    review.appointment?.customer?.name ||
    "Customer";

  const serviceName = review.serviceName || review.appointment?.serviceName;

  const initials =
    customerName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "C";

  return (
    <article className={CARD}>
      {/* Customer identity */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="
              flex h-11 w-11 shrink-0 items-center
              justify-center rounded-full bg-brand-soft
              font-display text-sm font-bold text-brand
            "
          >
            {initials}
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="break-words !text-sm !font-bold text-ink">
              {customerName}
            </h2>

            {serviceName && (
              <p className="break-words text-xs text-muted">{serviceName}</p>
            )}
          </div>
        </div>

        {review.createdAt && (
          <span className="text-xs text-muted">
            {formatBookingDate(review.createdAt)}
          </span>
        )}
      </header>

      {/* Customer rating */}
      <ReviewRating rating={review.rating} />

      {/* Written feedback */}
      <div className="rounded-xl border border-line bg-canvas p-4">
        {review.comment ? (
          <p
            className="
            whitespace-pre-line break-words
            text-sm leading-7 text-muted
          "
          >
            {review.comment}
          </p>
        ) : (
          <p className="text-sm italic text-muted">
            No written feedback provided.
          </p>
        )}
      </div>
    </article>
  );
}

function RatingSummary({ average, total, averageLabel, totalLabel }) {
  return (
    <section
      aria-label="Customer rating summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <article className={CARD}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted">{averageLabel}</span>

          <span
            className="
            flex h-11 w-11 items-center justify-center
            rounded-xl bg-brand-soft text-2xl text-brand
          "
          >
            ☆
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span
            className="
            font-display text-4xl font-extrabold
            tracking-headline text-ink
          "
          >
            {average !== null ? average.toFixed(1) : "—"}
          </span>

          {average !== null && <span className="text-sm text-muted">/ 5</span>}
        </div>

        <p className="text-xs leading-5 text-muted">
          {average !== null
            ? "Based on submitted customer ratings."
            : "No ratings available yet."}
        </p>
      </article>

      <article className={CARD}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted">{totalLabel}</span>

          <span
            className="
            flex h-11 w-11 items-center justify-center
            rounded-xl bg-brand-soft text-brand
          "
          >
            <BrandIcon name="grid" size={22} />
          </span>
        </div>

        <p
          className="
          font-display !text-4xl !font-extrabold
          !tracking-headline text-ink
        "
        >
          {total}
        </p>

        <p className="text-xs leading-5 text-muted">
          Feedback received from your customers.
        </p>
      </article>
    </section>
  );
}

function ReviewsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading customer reviews"
      className="flex animate-pulse flex-col gap-4 motion-reduce:animate-none"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className={CARD}>
            <div className="h-4 w-28 rounded bg-line" />
            <div className="h-10 w-20 rounded bg-brand-soft" />
            <div className="h-3 w-2/3 rounded bg-line" />
          </div>
        ))}
      </div>

      {[0, 1, 2].map((index) => (
        <div key={index} className={CARD}>
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-brand-soft" />

            <div className="flex flex-1 flex-col gap-3">
              <div className="h-4 w-1/3 rounded bg-line" />
              <div className="h-3 w-1/4 rounded bg-brand-soft" />
            </div>
          </div>

          <div className="h-6 w-32 rounded bg-brand-soft" />
          <div className="h-16 rounded-xl bg-canvas" />
        </div>
      ))}
    </div>
  );
}

export default function StaffReviewsPage() {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;
  const error = current?.error;
  const reviews = current?.reviews || [];

  // Retrieve feedback belonging to the authenticated staff member.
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
          error:
            (error?.response ? getErrorInfo(error).message : error?.message) ||
            "Unable to load your customer reviews.",
        });
      }
    }

    void loadReviews();

    return () => controller.abort();
  }, [attempt]);

  // Prefer backend-provided aggregate statistics.
  const reportedAverage = parseNumber(current?.averageRating);

  const hasReportedAverage =
    reportedAverage !== null && reportedAverage >= 1 && reportedAverage <= 5;

  const reportedTotal = parseNumber(
    current?.totalReviews ?? current?.pagination?.total,
  );

  const hasReportedTotal =
    Number.isSafeInteger(reportedTotal) && reportedTotal >= reviews.length;

  // Calculate the average of loaded reviews only when necessary.
  const validRatings = reviews
    .map((review) => parseNumber(review.rating))
    .filter((rating) => Number.isInteger(rating) && rating >= 1 && rating <= 5);

  const loadedAverage = validRatings.length
    ? validRatings.reduce((sum, rating) => sum + rating, 0) /
      validRatings.length
    : null;

  const average = hasReportedAverage ? reportedAverage : loadedAverage;

  const total = hasReportedTotal ? reportedTotal : reviews.length;

  const partial =
    total > reviews.length || Number(current?.pagination?.totalPages) > 1;

  function refresh() {
    setAttempt((previous) => previous + 1);
  }

  return (
    <section
      aria-labelledby="staff-reviews-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Page heading */}
      <header
        className="
        flex flex-col gap-4 sm:flex-row
        sm:items-start sm:justify-between
      "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <h1
            id="staff-reviews-title"
            className="
              font-display !text-3xl !font-extrabold
              !tracking-headline text-ink
            "
          >
            Customer reviews
          </h1>

          <p className="max-w-xl text-sm leading-6 text-muted">
            Explore customer ratings and feedback about the treatments you have
            provided.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refresh}
          className={`${SECONDARY} shrink-0 self-start`}
        >
          Refresh reviews
        </button>
      </header>

      {loading ? (
        <ReviewsSkeleton />
      ) : error ? (
        <div className={CARD}>
          <div
            role="alert"
            className="
              flex items-start gap-3 rounded-xl
              bg-danger-soft p-4 text-sm text-danger
            "
          >
            <span className="shrink-0">
              <BrandIcon name="info" size={18} />
            </span>

            <p>{error}</p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Rating statistics */}
          <RatingSummary
            average={average}
            total={total}
            averageLabel={
              hasReportedAverage ? "Average rating" : "Loaded review average"
            }
            totalLabel={hasReportedTotal ? "Total reviews" : "Reviews loaded"}
          />

          {/* Feedback history */}
          <section
            aria-labelledby="received-feedback-title"
            className="flex flex-col gap-4"
          >
            <header className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="received-feedback-title"
                className="font-display !text-lg !font-extrabold text-ink"
              >
                Received feedback
              </h2>

              <span role="status" className="text-xs text-muted">
                {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </span>
            </header>

            {reviews.length ? (
              reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))
            ) : (
              <div className={`${CARD} items-center py-10 text-center`}>
                <span
                  className="
                  flex h-16 w-16 items-center justify-center
                  rounded-2xl bg-brand-soft text-3xl text-brand
                "
                >
                  ☆
                </span>

                <h3 className="font-display !text-xl !font-extrabold text-ink">
                  No reviews yet
                </h3>

                <p className="max-w-sm text-sm leading-6 text-muted">
                  Customer feedback submitted after completed appointments will
                  appear here.
                </p>
              </div>
            )}

            {partial && (
              <p className="text-center text-xs leading-5 text-muted">
                Showing {reviews.length} reviews returned by the current API
                request.
              </p>
            )}
          </section>
        </>
      )}
    </section>
  );
}
