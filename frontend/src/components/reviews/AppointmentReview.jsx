import { useEffect, useRef, useState } from "react";

import {
  getAppointmentReview,
  createReview,
  updateReview,
  deleteReview,
} from "../../api/review.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import Button from "../shared/Button";
import ReviewForm from "./ReviewForm";
import BrandIcon from "../brand/BrandIcon";

// ============================================================
// STYLES
// ============================================================

const CARD = `
  flex min-w-0 flex-col gap-5
  rounded-panel border border-line
  bg-surface p-5 text-ink
  shadow-card sm:p-6
`;

// ============================================================
// HELPERS
// ============================================================

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

// ============================================================
// ERROR NOTICE
// ============================================================

function ReviewNotice({ children }) {
  return (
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

      <p className="min-w-0 break-words">{children}</p>
    </div>
  );
}

// ============================================================
// REVIEW RATING
// ============================================================

function ReviewRating({ rating }) {
  const value = Number(rating);

  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return <span className="text-sm text-muted">Rating unavailable</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Rating score */}

      <div
        className="
          flex h-14 w-14 shrink-0
          items-center justify-center
          rounded-xl bg-brand
          text-brand-on
        "
      >
        <span className="text-2xl font-extrabold tracking-tight">
          {value}
          <span className="text-xs font-medium">/5</span>
        </span>
      </div>

      {/* Rating stars */}

      <div className="flex flex-col gap-1">
        <span
          role="img"
          aria-label={`${value} out of 5 stars`}
          className="flex items-center gap-1"
        >
          {Array.from({ length: 5 }, (_, index) => {
            const filled = index < value;

            return (
              <svg
                key={index}
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill={filled ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                aria-hidden="true"
                className={filled ? "text-brand" : "text-line-strong"}
              >
                <path
                  d="
                    m12 3 2.8 5.7 6.2.9
                    -4.5 4.4 1.1 6.2
                    -5.6-3-5.6 3
                    1.1-6.2L3 9.6l6.2-.9L12 3Z
                  "
                />
              </svg>
            );
          })}
        </span>

        <span className="text-xs font-medium text-muted">
          Your experience rating
        </span>
      </div>
    </div>
  );
}

// ============================================================
// LOADING STATE
// ============================================================

function ReviewSkeleton() {
  return (
    <section
      role="status"
      aria-label="Loading appointment review"
      className={`${CARD} animate-pulse motion-reduce:animate-none`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-6 w-32 rounded-lg bg-line" />

        <div className="h-7 w-20 rounded-full bg-secondary" />
      </div>

      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-xl bg-secondary" />

        <div className="flex flex-col gap-2">
          <div className="h-5 w-32 rounded-lg bg-line" />

          <div className="h-3 w-24 rounded bg-secondary" />
        </div>
      </div>

      <div className="h-4 w-full rounded bg-secondary" />

      <div className="h-4 w-2/3 rounded bg-secondary" />
    </section>
  );
}

// ============================================================
// REVIEW INVITATION
// ============================================================

function ReviewInvitation({ busy, onWrite }) {
  return (
    <div
      className="
        flex flex-col gap-5
        rounded-card border border-line
        bg-canvas p-5 sm:p-6
      "
    >
      <div className="flex items-start gap-4">
        <div
          aria-hidden="true"
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft
            text-brand-text
          "
        >
          <svg
            viewBox="0 0 24 24"
            width="25"
            height="25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          >
            <path
              d="
                m12 3 2.8 5.7 6.2.9
                -4.5 4.4 1.1 6.2
                -5.6-3-5.6 3
                1.1-6.2L3 9.6l6.2-.9L12 3Z
              "
            />
          </svg>
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <h3
            className="
              font-display !text-base
              !font-bold !text-ink
            "
          >
            How was your salon experience?
          </h3>

          <p className="text-sm leading-6 text-muted">
            Share your feedback about your completed appointment and help other
            customers choose their next treatment.
          </p>
        </div>
      </div>

      <Button
        type="button"
        disabled={busy}
        onClick={onWrite}
        className="w-full self-start sm:w-auto"
      >
        Write a review
        <BrandIcon name="arrow" size={17} />
      </Button>
    </div>
  );
}

// ============================================================
// APPOINTMENT REVIEW
// ============================================================

export default function AppointmentReview({ appointmentId }) {
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [mode, setMode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);

  const requestKey = JSON.stringify([appointmentId, attempt]);

  const current = result?.key === requestKey ? result : null;

  const review = current?.review;

  // ==========================================================
  // LOAD APPOINTMENT REVIEW
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadReview() {
      try {
        const data = await getAppointmentReview(appointmentId, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!data || (data.review !== null && data.review?.id == null)) {
          throw new Error("Unexpected review response.");
        }

        setResult({
          key: requestKey,
          review: data.review,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error: errorMessage(error, "Unable to load your review."),
        });
      }
    }

    void loadReview();

    return () => controller.abort();
  }, [appointmentId, requestKey]);

  // ==========================================================
  // REVIEW ACTIONS
  // ==========================================================

  function refresh() {
    setMode(null);
    setActionError("");
    setAttempt((previous) => previous + 1);
  }

  function openMode(nextMode) {
    if (actionLock.current) return;

    setActionError("");
    setMode(nextMode);
  }

  // Create or update the review.

  async function handleSave(values) {
    if (actionLock.current || !current || current.error) {
      return;
    }

    actionLock.current = true;
    setBusy(true);

    try {
      if (review) {
        await updateReview(review.id, values);

        showToast("Review updated successfully.", "success");
      } else {
        await createReview({
          appointmentId,
          ...values,
        });

        showToast("Review submitted successfully.", "success");
      }

      refresh();
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // Delete after explicit confirmation.

  async function handleDelete() {
    if (actionLock.current || !review?.id || mode !== "delete") {
      return;
    }

    actionLock.current = true;
    setBusy(true);
    setActionError("");

    try {
      await deleteReview(review.id);

      showToast("Review deleted successfully.", "success");

      refresh();
    } catch (error) {
      setActionError(errorMessage(error, "Unable to delete your review."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // ==========================================================
  // LOADING STATE
  // ==========================================================

  if (!current) {
    return <ReviewSkeleton />;
  }

  // ==========================================================
  // ERROR STATE
  // ==========================================================

  if (current.error) {
    return (
      <section className={CARD}>
        <h2
          className="
            font-display !text-xl
            !font-extrabold !text-ink
            tracking-tight
          "
        >
          Your review
        </h2>

        <ReviewNotice>{current.error}</ReviewNotice>

        <Button variant="secondary" onClick={refresh} className="self-start">
          Try again
        </Button>
      </section>
    );
  }

  // ==========================================================
  // CREATE / EDIT FORM
  // ==========================================================

  if (mode === "form") {
    return (
      <ReviewForm
        key={review?.id ?? `new-${appointmentId}`}
        initialReview={review}
        onSubmit={handleSave}
        onCancel={() => openMode(null)}
        disabled={busy}
      />
    );
  }

  // ==========================================================
  // REVIEW DISPLAY
  // ==========================================================

  return (
    <section className={CARD}>
      {/* Section header */}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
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
              font-display !text-2xl
              !font-extrabold !text-ink
              tracking-tight
            "
          >
            Your review
            <span className="text-brand">.</span>
          </h2>
        </div>

        {review && (
          <span
            className="
              inline-flex items-center gap-1.5
              rounded-full bg-success-soft
              px-3 py-1.5 text-xs
              font-semibold text-success
            "
          >
            <BrandIcon name="check" size={14} />
            Submitted
          </span>
        )}
      </header>

      {review ? (
        <>
          {/* Existing review */}

          <div
            className="
              flex flex-col gap-5
              rounded-card border border-line
              bg-canvas p-5
            "
          >
            <ReviewRating rating={review.rating} />

            <div className="border-t border-line pt-4">
              <p
                className="
                  mb-2 text-xs font-semibold
                  uppercase tracking-wider text-muted
                "
              >
                Your feedback
              </p>

              {review.comment ? (
                <p
                  className="
                    whitespace-pre-line break-words
                    text-sm leading-7 text-ink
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
          </div>

          {/* Delete confirmation */}

          {mode === "delete" ? (
            <div
              className="
                flex flex-col gap-4
                rounded-xl border border-danger/20
                bg-danger-soft p-4 sm:p-5
              "
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-danger">
                  <BrandIcon name="info" size={21} />
                </span>

                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-sm font-bold text-danger">
                    Delete your review?
                  </p>

                  <p className="text-sm leading-6 text-muted">
                    Your rating and feedback will be removed. This action cannot
                    be undone.
                  </p>
                </div>
              </div>

              {actionError && <ReviewNotice>{actionError}</ReviewNotice>}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  variant="danger"
                  loading={busy}
                  disabled={busy}
                  onClick={handleDelete}
                  className="border-danger"
                >
                  {busy ? "Deleting..." : "Confirm deletion"}
                </Button>

                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => openMode(null)}
                >
                  Keep review
                </Button>
              </div>
            </div>
          ) : (
            /* Review management actions */

            <div
              className="
                flex flex-col gap-3
                border-t border-line pt-4
                sm:flex-row
              "
            >
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => openMode("form")}
              >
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
                >
                  <path d="m14 5 5 5M4 20l5-1 12-12-5-5L4 14l-1 7 7-2" />
                </svg>
                Edit review
              </Button>

              <Button
                variant="danger"
                disabled={busy}
                onClick={() => openMode("delete")}
              >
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
                >
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />
                </svg>
                Delete review
              </Button>
            </div>
          )}
        </>
      ) : (
        <ReviewInvitation busy={busy} onWrite={() => openMode("form")} />
      )}
    </section>
  );
}
