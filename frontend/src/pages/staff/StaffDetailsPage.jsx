import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { api, getErrorInfo } from "../../api/client.api";
import { getStaffById, getStaffServices } from "../../api/staff.api";

import BrandIcon from "../../components/brand/BrandIcon";

import {
  TreatmentCard,
  TreatmentSkeleton,
  TreatmentState,
} from "../../components/discovery/TreatmentExplorer";

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

function getInitials(name) {
  return (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

function CalendarIcon({ className = "h-[18px] w-[18px]" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading professional profile">
      <div
        aria-hidden="true"
        className="
          animate-pulse rounded-panel border border-line
          bg-surface p-6 sm:p-8 motion-reduce:animate-none
        "
      >
        <div className="flex items-center gap-5">
          <div className="h-24 w-24 shrink-0 rounded-2xl bg-brand-soft" />

          <div className="flex flex-1 flex-col gap-3">
            <div className="h-3 w-24 rounded bg-line" />
            <div className="h-8 w-3/4 max-w-xs rounded bg-line" />
            <div className="h-4 w-40 rounded bg-brand-soft" />
          </div>
        </div>

        <div className="mt-7 space-y-3 border-t border-line pt-6">
          <div className="h-4 w-full rounded bg-brand-soft" />
          <div className="h-4 w-4/5 rounded bg-brand-soft" />
          <div className="h-4 w-2/3 rounded bg-brand-soft" />
        </div>
      </div>
    </div>
  );
}

function StaffProfile({ staff, services, reviews }) {
  const name = staff.user?.name?.trim() || "Salon professional";

  const experience = Number.isFinite(staff.experienceYears)
    ? staff.experienceYears
    : null;

  const average = reviews?.averageRating;
  const totalReviews = reviews?.totalReviews;

  function viewTreatments() {
    document.getElementById("staff-treatments")?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <article
      className="
        overflow-hidden rounded-panel border border-line
        bg-surface shadow-soft
      "
    >
      {/* Profile header */}
      <div
        className="
          border-b border-line bg-brand-soft/60
          p-6 sm:p-8 lg:p-10
        "
      >
        <div
          className="
            flex flex-col gap-5
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
            <div
              aria-hidden="true"
              className="
                flex h-24 w-24 shrink-0
                items-center justify-center
                rounded-[24px] border border-brand-accent/30
                bg-surface font-display text-4xl font-bold
                tracking-tight text-brand shadow-soft
                sm:h-28 sm:w-28
              "
            >
              {getInitials(name) || <BrandIcon name="user" size={40} />}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span
                className="
                  text-xs font-semibold uppercase
                  tracking-eyebrow text-brand
                "
              >
                Salon professional
              </span>

              <h1
                id="staff-profile-title"
                className="
                  break-words font-display !text-3xl
                  !font-extrabold !tracking-headline
                  !leading-tight text-ink sm:!text-4xl
                "
              >
                {name}
              </h1>

              {experience !== null && (
                <p className="text-sm font-medium text-muted">
                  {experience} {experience === 1 ? "year" : "years"} of
                  experience
                </p>
              )}
            </div>
          </div>

          {Array.isArray(services) && services.length > 0 && (
            <button
              type="button"
              onClick={viewTreatments}
              className={`
                ${FOCUS}
                inline-flex min-h-12 shrink-0
                items-center justify-center gap-2.5
                rounded-xl bg-brand px-5 py-3
                text-sm font-semibold text-white
                transition-colors duration-200
                hover:bg-brand-hover
                motion-reduce:transition-none
              `}
            >
              <CalendarIcon />
              Book with {name.split(/\s+/)[0]}
              <BrandIcon name="arrow" size={17} />
            </button>
          )}
        </div>
      </div>

      {/* Professional statistics */}
      <div
        className="
          grid divide-y divide-line
          sm:grid-cols-3 sm:divide-x sm:divide-y-0
        "
      >
        <ProfileStat
          label="Experience"
          value={
            experience === null
              ? "Not specified"
              : `${experience} ${experience === 1 ? "year" : "years"}`
          }
        />

        <ProfileStat
          label="Assigned treatments"
          value={Array.isArray(services) ? services.length : "—"}
        />

        <ProfileStat
          label="Customer rating"
          value={
            typeof average === "number" && Number.isFinite(average)
              ? `${average.toFixed(1)} / 5`
              : totalReviews === 0
                ? "Not rated yet"
                : "—"
          }
          description={
            Number.isFinite(totalReviews)
              ? `${totalReviews} ${totalReviews === 1 ? "review" : "reviews"}`
              : undefined
          }
        />
      </div>

      {/* Biography */}
      <div className="flex flex-col gap-3 border-t border-line p-6 sm:p-8">
        <h2 className="font-display !text-lg !font-bold text-ink">
          About {name.split(/\s+/)[0]}
        </h2>

        <p
          className="
            whitespace-pre-line break-words
            text-sm !leading-7 text-muted
          "
        >
          {staff.bio?.trim() || "A biography has not been provided yet."}
        </p>
      </div>
    </article>
  );
}

function ProfileStat({ label, value, description }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 px-6 py-5 sm:p-6">
      <span className="text-xs font-medium text-muted">{label}</span>

      <span
        className="
          break-words font-display text-xl
          font-extrabold tracking-tight text-ink
        "
      >
        {value}
      </span>

      {description && <span className="text-xs text-muted">{description}</span>}
    </div>
  );
}

// Preserve the shared treatment card and add a staff-specific booking action.
function StaffTreatmentCard({ service, staff }) {
  const bookingUrl = `/booking?${new URLSearchParams({
    serviceId: String(service.id),
    staffId: String(staff.id),
  }).toString()}`;

  const staffName = staff.user?.name || "this professional";

  return (
    <div className="flex h-full min-w-0 flex-col gap-3">
      <div className="min-w-0 flex-1 [&>article]:h-full">
        <TreatmentCard service={service} />
      </div>

      <Link
        to={bookingUrl}
        aria-label={`Book ${service.name} with ${staffName}`}
        className={`
          ${FOCUS}
          group flex min-h-[46px] w-full
          items-center justify-center gap-2.5
          rounded-xl bg-brand px-4 py-3
          text-sm font-semibold !text-white
          transition-colors duration-200
          hover:bg-brand-hover
          motion-reduce:transition-none
        `}
      >
        <CalendarIcon />
        Book appointment
        <span
          className="
            transition-transform duration-200
            group-hover:translate-x-0.5
            motion-reduce:transform-none
          "
        >
          <BrandIcon name="arrow" size={17} />
        </span>
      </Link>
    </div>
  );
}

function ReviewCard({ review }) {
  const name = review.customerName || "Customer";
  const rating = Number(review.rating);

  const validRating = Number.isInteger(rating) && rating >= 1 && rating <= 5;

  const date = formatDate(review.createdAt);

  return (
    <article
      className="
        flex min-w-0 flex-col gap-4 rounded-card
        border border-line bg-surface p-5 shadow-soft
      "
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center rounded-full
              bg-brand-soft text-xs font-bold text-brand
            "
          >
            {getInitials(name)}
          </span>

          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-ink">{name}</p>

            {date && <p className="mt-1 text-xs text-muted">{date}</p>}
          </div>
        </div>

        {validRating && (
          <span
            role="img"
            aria-label={`${rating} out of 5 stars`}
            className="shrink-0 text-base tracking-wide text-brand"
          >
            {"★".repeat(rating)}

            <span className="text-muted/40">{"☆".repeat(5 - rating)}</span>
          </span>
        )}
      </div>

      {review.serviceName && (
        <span
          className="
            w-fit max-w-full break-words rounded-lg bg-canvas
            px-3 py-1.5 text-xs font-medium text-muted
          "
        >
          {review.serviceName}
        </span>
      )}

      {review.comment && (
        <p className="whitespace-pre-line break-words text-sm leading-6 text-muted">
          {review.comment}
        </p>
      )}
    </article>
  );
}

export default function StaffDetailsPage() {
  const { id } = useParams();

  const [result, setResult] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const requestKey = JSON.stringify([id, loadAttempt]);

  const current = result?.key === requestKey ? result : null;

  const staff = current?.staff;
  const services = current?.services;
  const reviews = current?.reviews;
  const error = current?.error;

  function retry() {
    setLoadAttempt((attempt) => attempt + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadProfile() {
      try {
        const response = await getStaffById(id, { signal });

        const profile = response?.staff || response;

        if (signal.aborted) return;

        if (!profile || profile.id == null) {
          throw new Error("Unexpected professional profile response.");
        }

        // Display the profile while treatments and reviews load.
        setResult({
          key: requestKey,
          staff: profile,
          services: null,
          reviews: null,
        });

        const [serviceResult, reviewResult] = await Promise.allSettled([
          getStaffServices(id, { signal }).then((data) => {
            const records = Array.isArray(data) ? data : data?.services;

            if (!Array.isArray(records)) {
              throw new Error("Unexpected assigned treatments response.");
            }

            // Only show valid, active treatment assignments.
            return records.filter(
              (service) => service?.id != null && service.isActive !== false,
            );
          }),

          api
            .get("/reviews", {
              params: {
                staffId: id,
                page: 1,
                limit: 5,
              },
              signal,
            })
            .then((response) => {
              const data = response.data.data;

              if (!Array.isArray(data?.reviews)) {
                throw new Error("Unexpected reviews response.");
              }

              return data;
            }),
        ]);

        if (signal.aborted) return;

        setResult({
          key: requestKey,
          staff: profile,

          services:
            serviceResult.status === "fulfilled" ? serviceResult.value : null,

          servicesError:
            serviceResult.status === "rejected"
              ? getErrorInfo(serviceResult.reason).message ||
                "Unable to load assigned treatments."
              : null,

          reviews:
            reviewResult.status === "fulfilled" ? reviewResult.value : null,

          reviewsError:
            reviewResult.status === "rejected"
              ? getErrorInfo(reviewResult.reason).message ||
                "Unable to load customer reviews."
              : null,
        });
      } catch (err) {
        if (signal.aborted) return;

        const info = getErrorInfo(err);

        setResult({
          key: requestKey,
          error: {
            status: info.status,
            message: info.message || "Unable to load professional profile.",
          },
        });
      }
    }

    void loadProfile();

    return () => controller.abort();
  }, [id, requestKey]);

  return (
    <section
      aria-label="Professional profile"
      className="bl-container min-h-[70vh] pb-16 pt-8 sm:pt-10"
    >
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-7 flex flex-wrap items-center gap-2 text-xs text-muted"
      >
        <Link to="/" className={`${FOCUS} rounded-sm hover:text-brand`}>
          Home
        </Link>

        <BrandIcon name="chevron" size={14} />

        <Link to="/staff" className={`${FOCUS} rounded-sm hover:text-brand`}>
          Professionals
        </Link>

        <BrandIcon name="chevron" size={14} />

        <span aria-current="page" className="font-semibold text-ink">
          {staff?.user?.name || "Profile"}
        </span>
      </nav>

      <Link
        to="/staff"
        className={`
          ${FOCUS}
          mb-7 inline-flex min-h-[40px] items-center gap-2
          rounded-xl border border-line bg-surface
          px-4 py-2 text-sm font-semibold text-ink
          transition-colors duration-200
          hover:border-brand-accent hover:bg-brand-soft
          hover:text-brand motion-reduce:transition-none
        `}
      >
        <span className="rotate-180">
          <BrandIcon name="arrow" size={16} />
        </span>
        All professionals
      </Link>

      {!current ? (
        <ProfileSkeleton />
      ) : error ? (
        <TreatmentState
          icon="info"
          title={
            error.status === 404
              ? "Professional unavailable"
              : "Unable to load profile"
          }
          description={
            error.status === 404
              ? "This professional may no longer be available."
              : error.message
          }
          actionLabel={error.status === 404 ? undefined : "Try again"}
          onAction={error.status === 404 ? undefined : retry}
        />
      ) : (
        <div className="flex flex-col gap-10">
          <StaffProfile staff={staff} services={services} reviews={reviews} />

          {/* Assigned treatments */}
          <section
            id="staff-treatments"
            aria-labelledby="staff-treatments-title"
            className="flex scroll-mt-28 flex-col gap-5"
          >
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h2
                  id="staff-treatments-title"
                  className="
                    font-display !text-2xl
                    !font-extrabold !tracking-tight text-ink
                  "
                >
                  Available treatments
                </h2>

                <p className="text-sm leading-6 text-muted">
                  Choose a treatment to book an appointment with{" "}
                  {staff.user?.name || "this professional"}.
                </p>
              </div>

              {services && (
                <span className="text-xs font-medium text-muted">
                  {services.length}{" "}
                  {services.length === 1 ? "treatment" : "treatments"}
                </span>
              )}
            </header>

            {Array.isArray(services) && services.length > 0 && (
              <div
                className="
                  flex items-start gap-3 rounded-xl
                  border border-brand-accent/20
                  bg-brand-soft p-4
                "
              >
                <span className="mt-0.5 shrink-0 text-brand">
                  <BrandIcon name="info" size={18} />
                </span>

                <p className="text-xs leading-6 text-muted">
                  Your selected professional and treatment will be automatically
                  carried over to the booking page. Choose a date to check
                  available appointment times.
                </p>
              </div>
            )}

            {current.servicesError ? (
              <TreatmentState
                icon="info"
                title="Unable to load treatments"
                description={current.servicesError}
                actionLabel="Try again"
                onAction={retry}
              />
            ) : services === null ? (
              <TreatmentSkeleton />
            ) : services.length === 0 ? (
              <TreatmentState
                title="No treatments available"
                description="This professional has no treatments available at the moment."
              />
            ) : (
              <div className="bl-category-grid">
                {services.map((service) => (
                  <StaffTreatmentCard
                    key={service.id}
                    service={service}
                    staff={staff}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Customer reviews */}
          <section
            aria-labelledby="staff-reviews-title"
            className="flex flex-col gap-5 border-t border-line pt-8"
          >
            <header className="flex flex-col gap-2">
              <h2
                id="staff-reviews-title"
                className="
                  font-display !text-2xl
                  !font-extrabold !tracking-tight text-ink
                "
              >
                Customer reviews
              </h2>

              <p className="text-sm text-muted">
                Feedback from customers who have visited this professional.
              </p>
            </header>

            {current.reviewsError ? (
              <TreatmentState
                icon="info"
                title="Unable to load reviews"
                description={current.reviewsError}
                actionLabel="Try again"
                onAction={retry}
              />
            ) : reviews === null ? (
              <div
                role="status"
                className="
                  rounded-card border border-line
                  bg-surface p-6 text-sm text-muted
                "
              >
                Loading customer reviews…
              </div>
            ) : reviews.reviews.length === 0 ? (
              <TreatmentState
                icon="info"
                title="No reviews yet"
                description="Customer reviews will appear here when they are submitted."
              />
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {reviews.reviews.map((review) => (
                    <ReviewCard key={review.id} review={review} />
                  ))}
                </div>

                {reviews.totalReviews > reviews.reviews.length && (
                  <p className="text-center text-xs text-muted">
                    Showing {reviews.reviews.length} of {reviews.totalReviews}{" "}
                    customer reviews
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
