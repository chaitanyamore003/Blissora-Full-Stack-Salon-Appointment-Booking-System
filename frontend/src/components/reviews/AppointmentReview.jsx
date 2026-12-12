import { useEffect, useRef, useState } from "react";

import {
  getAppointmentReview,
  createReview,
  updateReview,
  deleteReview,
} from "../../api/review.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import ReviewForm from "./ReviewForm";
import BrandIcon from "../brand/BrandIcon";

const CARD = `
  flex min-w-0 flex-col gap-5 rounded-[18px]
  border border-line bg-surface p-5 shadow-soft sm:p-6
`;

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const PRIMARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl bg-brand px-5 py-3
  text-sm font-semibold text-white
  transition-colors hover:bg-brand-hover
  disabled:cursor-not-allowed disabled:opacity-50
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-5 py-3 text-sm font-semibold text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:opacity-50
`;

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function ReviewNotice({ children }) {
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

function ReviewRating({ rating }) {
  const value = Number(rating);

  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return <span className="text-sm text-muted">Rating unavailable</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span
        role="img"
        aria-label={`${value} out of 5 stars`}
        className="text-2xl tracking-wide text-brand"
      >
        {"★".repeat(value)}

        <span className="text-brand-accent">{"☆".repeat(5 - value)}</span>
      </span>

      <span className="text-sm font-semibold text-ink">{value} / 5</span>
    </div>
  );
}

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

  // Load the review associated with this appointment.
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

  // Create or update the appointment review.
  async function handleSave(values) {
    if (actionLock.current || !current || current.error) return;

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

  // Delete only after explicit confirmation.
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

  // Loading state.
  if (!current) {
    return (
      <section
        role="status"
        aria-label="Loading appointment review"
        className={`${CARD} animate-pulse motion-reduce:animate-none`}
      >
        <div className="h-6 w-32 rounded bg-line" />
        <div className="h-5 w-40 rounded bg-brand-soft" />
        <div className="h-4 w-full rounded bg-brand-soft" />
        <div className="h-4 w-2/3 rounded bg-brand-soft" />
      </section>
    );
  }

  // Error state.
  if (current.error) {
    return (
      <section className={CARD}>
        <h2 className="font-display !text-lg !font-extrabold text-ink">
          Your review
        </h2>

        <ReviewNotice>{current.error}</ReviewNotice>

        <button
          type="button"
          onClick={refresh}
          className={`${SECONDARY} self-start`}
        >
          Try again
        </button>
      </section>
    );
  }

  // Create or edit review form.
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

  return (
    <section className={CARD}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display !text-xl !font-extrabold text-ink">
          Your review
        </h2>

        {review && (
          <span
            className="
              rounded-full bg-success-soft px-3 py-1.5
              text-xs font-semibold text-success
            "
          >
            Submitted
          </span>
        )}
      </header>

      {review ? (
        <>
          {/* Existing review */}
          <div
            className="
            flex flex-col gap-4 rounded-xl
            border border-line bg-canvas p-4
          "
          >
            <ReviewRating rating={review.rating} />

            {review.comment ? (
              <p className="whitespace-pre-line break-words text-sm leading-7 text-muted">
                {review.comment}
              </p>
            ) : (
              <p className="text-sm italic text-muted">
                No written feedback provided.
              </p>
            )}
          </div>

          {mode === "delete" ? (
            <div
              className="
                flex flex-col gap-4 rounded-xl
                border border-danger/20 bg-danger-soft p-4
              "
            >
              <p className="text-sm font-semibold text-danger">
                Delete your review?
              </p>

              <p className="text-sm leading-6 text-muted">
                Your rating and feedback will be removed. This action cannot be
                undone.
              </p>

              {actionError && <ReviewNotice>{actionError}</ReviewNotice>}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className={`${PRIMARY} !bg-danger hover:opacity-90`}
                >
                  {busy ? "Deleting…" : "Confirm deletion"}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => openMode(null)}
                  className={SECONDARY}
                >
                  Keep review
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => openMode("form")}
                className={SECONDARY}
              >
                Edit review
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => openMode("delete")}
                className={`
                  ${SECONDARY}
                  !text-danger hover:!bg-danger-soft
                `}
              >
                Delete review
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Review invitation */}
          <div className="flex items-start gap-4 rounded-xl bg-brand-soft p-5">
            <span
              aria-hidden="true"
              className="
                flex h-12 w-12 shrink-0 items-center
                justify-center rounded-xl bg-surface
                text-2xl text-brand
              "
            >
              ☆
            </span>

            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-sm font-semibold text-ink">
                How was your salon experience?
              </p>

              <p className="text-sm leading-6 text-muted">
                Share your feedback about your completed appointment and help
                other customers choose their next treatment.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => openMode("form")}
            className={`${PRIMARY} self-start`}
          >
            Write a review
            <BrandIcon name="arrow" size={17} />
          </button>
        </>
      )}
    </section>
  );
}
