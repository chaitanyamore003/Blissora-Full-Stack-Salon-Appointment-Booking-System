import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { getMyReviews, updateReview, deleteReview } from "../../api/review.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import ReviewForm from "../../components/reviews/ReviewForm";

import { formatBookingDate } from "../../utils/booking";

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const CARD = `
  flex min-w-0 flex-col gap-5 rounded-[18px]
  border border-line bg-surface p-5 shadow-soft sm:p-6
`;

const PRIMARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center gap-2
  rounded-xl bg-brand px-5 py-3 text-sm font-semibold
  !text-white transition-colors hover:bg-brand-hover
  disabled:cursor-not-allowed disabled:opacity-50
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center gap-2
  rounded-xl border border-line bg-surface px-4 py-2.5
  text-sm font-semibold !text-ink transition-colors
  hover:border-brand-accent hover:bg-brand-soft
  disabled:cursor-not-allowed disabled:opacity-50
`;

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function Rating({ rating }) {
  const value = Number(rating);

  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return <span className="text-xs text-muted">Rating unavailable</span>;
  }

  return (
    <div className="flex items-center gap-3">
      <span
        role="img"
        aria-label={`${value} out of 5 stars`}
        className="text-xl tracking-wide text-brand"
      >
        {"★".repeat(value)}

        <span className="text-brand-accent">{"☆".repeat(5 - value)}</span>
      </span>

      <span className="text-sm font-semibold text-ink">{value}/5</span>
    </div>
  );
}

function ErrorNotice({ children }) {
  return (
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

      <p>{children}</p>
    </div>
  );
}

function ReviewSkeleton() {
  return (
    <div role="status" aria-label="Loading your reviews">
      <div className="flex flex-col gap-4" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className={`${CARD} animate-pulse motion-reduce:animate-none`}
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-brand-soft" />

              <div className="flex flex-1 flex-col gap-3">
                <div className="h-5 w-1/2 rounded bg-line" />
                <div className="h-3 w-1/3 rounded bg-brand-soft" />
              </div>
            </div>

            <div className="h-6 w-32 rounded bg-brand-soft" />
            <div className="h-4 w-full rounded bg-line" />
            <div className="h-4 w-2/3 rounded bg-brand-soft" />

            <div className="flex gap-3 border-t border-line pt-4">
              <div className="h-10 w-24 rounded-xl bg-brand-soft" />
              <div className="h-10 w-24 rounded-xl bg-brand-soft" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewCard({
  review,
  mode,
  busy,
  error,
  onEdit,
  onDelete,
  onConfirmDelete,
  onCancel,
  onSave,
}) {
  const appointmentId = review.appointmentId ?? review.appointment?.id;

  const serviceName =
    review.serviceName ||
    review.appointment?.serviceName ||
    "Salon appointment";

  const staffName = review.staffName || review.appointment?.staff?.user?.name;

  if (mode === "edit") {
    return (
      <ReviewForm
        key={review.id}
        initialReview={review}
        disabled={busy}
        onSubmit={onSave}
        onCancel={onCancel}
      />
    );
  }

  return (
    <article className={CARD}>
      {/* Review identity */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="
              flex h-12 w-12 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft text-brand
            "
          >
            <BrandIcon name="scissors" size={23} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <h2
              className="
              break-words font-display !text-lg
              !font-extrabold !tracking-tight text-ink
            "
            >
              {serviceName}
            </h2>

            {staffName && (
              <p className="text-sm text-muted">With {staffName}</p>
            )}

            {appointmentId != null && (
              <span className="text-xs text-muted">
                Appointment #{appointmentId}
              </span>
            )}
          </div>
        </div>

        {review.createdAt && (
          <span className="text-xs text-muted">
            {formatBookingDate(review.createdAt)}
          </span>
        )}
      </header>

      {/* Rating and feedback */}
      <div
        className="
        flex flex-col gap-4 rounded-xl
        border border-line bg-canvas p-4
      "
      >
        <Rating rating={review.rating} />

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

      {/* Delete confirmation */}
      {mode === "delete" ? (
        <div
          className="
          flex flex-col gap-4 rounded-xl
          border border-danger/20 bg-danger-soft p-4
        "
        >
          <p className="text-sm font-semibold text-danger">
            Delete this review?
          </p>

          <p className="text-sm leading-6 text-muted">
            Your rating and feedback will be permanently removed. This action
            cannot be undone.
          </p>

          {error && <ErrorNotice>{error}</ErrorNotice>}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={onConfirmDelete}
              className={`${PRIMARY} !bg-danger hover:opacity-90`}
            >
              {busy ? "Deleting…" : "Confirm deletion"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className={SECONDARY}
            >
              Keep review
            </button>
          </div>
        </div>
      ) : (
        <footer
          className="
          flex flex-wrap items-center justify-between
          gap-3 border-t border-line pt-4
        "
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onEdit}
              className={SECONDARY}
            >
              Edit review
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onDelete}
              className={`${SECONDARY} !text-danger hover:!bg-danger-soft`}
            >
              Delete
            </button>
          </div>

          {appointmentId != null && (
            <Link
              to={`/account/appointments/${encodeURIComponent(appointmentId)}`}
              className={`
                ${FOCUS}
                inline-flex min-h-[44px] items-center gap-2
                rounded-lg px-2 text-xs font-semibold
                !text-brand hover:underline
              `}
            >
              View appointment
              <BrandIcon name="arrow" size={16} />
            </Link>
          )}
        </footer>
      )}
    </article>
  );
}

export default function ReviewsPage() {
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [activeReview, setActiveReview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);

  const current = result?.attempt === attempt ? result : null;

  const loading = !current;
  const reviews = current?.reviews || [];
  const error = current?.error;

  // Fetch reviews belonging to the authenticated customer.
  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        const data = await getMyReviews({}, { signal: controller.signal });

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.reviews;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected customer reviews response.");
        }

        const sorted = [...records].sort((a, b) => {
          const first = Date.parse(a.createdAt) || 0;
          const second = Date.parse(b.createdAt) || 0;

          return second - first;
        });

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

  function resetSelection() {
    setActiveReview(null);
    setActionError("");
  }

  function refresh() {
    if (actionLock.current) return;

    resetSelection();
    setAttempt((previous) => previous + 1);
  }

  function openReview(reviewId, mode) {
    if (actionLock.current) return;

    setActionError("");
    setActiveReview({ id: reviewId, mode });
  }

  // Update the selected review.
  async function handleSave(reviewId, values) {
    if (actionLock.current) return;

    actionLock.current = true;
    setBusy(true);

    try {
      await updateReview(reviewId, values);

      showToast("Review updated successfully.", "success");

      resetSelection();
      setAttempt((previous) => previous + 1);
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // Delete only after explicit confirmation.
  async function handleDelete(reviewId) {
    if (
      actionLock.current ||
      activeReview?.id !== reviewId ||
      activeReview.mode !== "delete"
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

  const total = current?.pagination?.total;
  const partial =
    Number(current?.pagination?.totalPages) > 1 ||
    (total != null && Number(total) > reviews.length);

  return (
    <section
      aria-labelledby="my-reviews-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Page heading */}
      <header
        className="
        flex flex-col gap-4
        sm:flex-row sm:items-start sm:justify-between
      "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <h1
            id="my-reviews-title"
            className="
              font-display !text-3xl !font-extrabold
              !tracking-headline text-ink
            "
          >
            My reviews
          </h1>

          <p className="text-sm leading-6 text-muted">
            View and manage the feedback you have shared about your Blissora
            appointments.
          </p>
        </div>

        <Link
          to="/account/appointments?status=COMPLETED"
          className={`${PRIMARY} shrink-0`}
        >
          Review an appointment
          <BrandIcon name="arrow" size={17} />
        </Link>
      </header>

      {/* Results toolbar */}
      <div
        className="
        flex flex-wrap items-center justify-between gap-3
        rounded-xl border border-line bg-surface p-4
      "
      >
        <p role="status" className="text-sm font-medium text-muted">
          {loading
            ? "Loading reviews…"
            : error
              ? "Reviews unavailable"
              : `${reviews.length} ${
                  reviews.length === 1 ? "review" : "reviews"
                } ${partial ? "loaded" : "submitted"}`}
        </p>

        <button
          type="button"
          disabled={loading || busy}
          onClick={refresh}
          className={`
            ${FOCUS}
            rounded-lg px-3 py-2 text-xs font-semibold
            text-brand hover:bg-brand-soft disabled:opacity-50
          `}
        >
          Refresh
        </button>
      </div>

      {/* Loading, error and empty states */}
      {loading ? (
        <ReviewSkeleton />
      ) : error ? (
        <div className={CARD}>
          <ErrorNotice>{error}</ErrorNotice>

          <button
            type="button"
            onClick={refresh}
            className={`${SECONDARY} self-start`}
          >
            Try again
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <div className={`${CARD} items-center py-10 text-center`}>
          <span
            className="
            flex h-16 w-16 items-center justify-center
            rounded-2xl bg-brand-soft text-3xl text-brand
          "
          >
            ☆
          </span>

          <h2 className="font-display !text-xl !font-extrabold text-ink">
            No reviews yet
          </h2>

          <p className="max-w-sm text-sm leading-6 text-muted">
            Share your experience after completing an appointment. Your reviews
            will appear here.
          </p>

          <Link to="/account/appointments?status=COMPLETED" className={PRIMARY}>
            View completed appointments
            <BrandIcon name="arrow" size={17} />
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {reviews.map((review) => {
            const selected = activeReview?.id === review.id;

            return (
              <ReviewCard
                key={review.id}
                review={review}
                mode={selected ? activeReview.mode : null}
                busy={busy}
                error={selected ? actionError : ""}
                onEdit={() => openReview(review.id, "edit")}
                onDelete={() => openReview(review.id, "delete")}
                onConfirmDelete={() => handleDelete(review.id)}
                onCancel={resetSelection}
                onSave={(values) => handleSave(review.id, values)}
              />
            );
          })}

          {partial && (
            <p className="text-center text-xs leading-5 text-muted">
              Showing the reviews returned by the current API request.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
