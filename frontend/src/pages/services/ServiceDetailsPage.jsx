import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getServiceById } from "../../api/service.api";
import { getStaff, getStaffServices } from "../../api/staff.api";
import { getErrorInfo } from "../../api/client.api";

import { getServiceArtwork } from "../../utils/serviceImages";

import BrandIcon from "../../components/brand/BrandIcon";
import StaffCard from "../../components/staff/StaffCard";

import { categories } from "../../components/discovery/catalog";
import { TreatmentState } from "../../components/discovery/TreatmentExplorer";

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

const STAFF_GRID = "grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3";

const asset = (file) => `${import.meta.env.BASE_URL || "/"}blissora/${file}`;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

// ============================================================
// SERVICE IMAGE HELPERS
// ============================================================

function getFallbackImage(category) {
  const value = String(category || "")
    .trim()
    .toLowerCase();

  const metadata = categories.find((item) =>
    [item.id, item.title, item.short].some(
      (label) => label.toLowerCase() === value,
    ),
  );

  if (metadata) return asset(metadata.art);
  if (value.includes("hair")) return asset("hair.svg");
  if (value.includes("nail")) return asset("nails.svg");
  if (value.includes("spa")) return asset("spa.svg");

  return asset("hero.svg");
}

function ServiceImage({ service }) {
  const fallbackImage = getFallbackImage(service.category);

  const localArtwork = getServiceArtwork(service);

  const remoteImage =
    typeof service.imageUrl === "string" ? service.imageUrl.trim() : "";

  const imageSrc = remoteImage || localArtwork || fallbackImage;

  function handleImageError(event) {
    const image = event.currentTarget;
    const currentSrc = image.getAttribute("src");

    // If the backend image fails, try local service artwork.
    if (
      !image.dataset.triedLocal &&
      localArtwork &&
      currentSrc !== localArtwork
    ) {
      image.dataset.triedLocal = "true";
      image.src = localArtwork;
      return;
    }

    // Fall back to the existing category illustration.
    if (!image.dataset.triedCategory && currentSrc !== fallbackImage) {
      image.dataset.triedCategory = "true";
      image.src = fallbackImage;
      return;
    }

    // Prevent repeated requests if every image is unavailable.
    image.style.display = "none";
  }

  return (
    <div
      className="
        relative aspect-[5/4] overflow-hidden
        rounded-panel border border-line
        bg-brand-soft shadow-card
      "
    >
      <img
        key={`${service.id}-${imageSrc}`}
        src={imageSrc}
        alt={`${service.name} salon treatment illustration`}
        width={720}
        height={576}
        fetchPriority="high"
        decoding="async"
        onError={handleImageError}
        className="
          block h-full w-full object-cover
          transition-transform duration-500
          motion-reduce:transform-none
        "
      />

      {service.category && (
        <span
          className="
            absolute left-4 top-4
            max-w-[calc(100%-32px)]
            truncate rounded-full
            border border-line bg-surface/95
            px-4 py-2 text-xs
            font-semibold text-ink shadow-soft
            backdrop-blur-sm
          "
        >
          {service.category}
        </span>
      )}
    </div>
  );
}

// ============================================================
// FORMATTING
// ============================================================

function formatPrice(value) {
  const price = Number(value);

  return value != null &&
    String(value).trim() !== "" &&
    Number.isFinite(price) &&
    price >= 0
    ? currencyFormatter.format(price)
    : "Unavailable";
}

function formatDuration(value) {
  const minutes = Number(value);

  if (!Number.isSafeInteger(minutes) || minutes <= 0) {
    return "Unavailable";
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) return `${remaining} min`;

  return remaining ? `${hours} hr ${remaining} min` : `${hours} hr`;
}

// ============================================================
// ELIGIBLE PROFESSIONALS API HELPER
// ============================================================

async function getEligibleProfessionals(serviceId, signal) {
  const response = await getStaff({ signal });

  const records = Array.isArray(response) ? response : response?.staff;

  if (!Array.isArray(records)) {
    throw new Error("Unexpected staff response.");
  }

  const activeStaff = records.filter(
    (member) =>
      member.id != null &&
      member.isActive !== false &&
      member.user?.isActive !== false,
  );

  const professionals = await Promise.all(
    activeStaff.map(async (member) => {
      let services = member.services;

      if (!Array.isArray(services)) {
        const data = await getStaffServices(member.id, { signal });

        services = Array.isArray(data) ? data : data?.services;

        if (!Array.isArray(services)) {
          throw new Error("Unexpected staff services response.");
        }
      }

      const activeServices = services.filter(
        (service) => service && service.isActive !== false,
      );

      const eligible = activeServices.some(
        (service) => String(service.id) === String(serviceId),
      );

      return eligible
        ? {
            ...member,
            services: activeServices,
          }
        : null;
    }),
  );

  return {
    staff: professionals
      .filter(Boolean)
      .sort((a, b) => (a.user?.name || "").localeCompare(b.user?.name || "")),

    partial:
      Number(response?.pagination?.totalPages) > 1 ||
      Number(response?.pagination?.total) > records.length,
  };
}

// ============================================================
// SERVICE DETAILS SKELETON
// ============================================================

function ServiceSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading treatment details"
      className="
        grid animate-pulse gap-6
        lg:grid-cols-2 lg:gap-8
        motion-reduce:animate-none
      "
    >
      <div
        className="
          aspect-[5/4] rounded-panel bg-secondary
        "
      />

      <div
        className="
          flex flex-col gap-6 rounded-panel
          border border-line bg-surface p-6 sm:p-8
        "
      >
        <div className="h-3 w-24 rounded bg-secondary" />
        <div className="h-10 w-4/5 rounded bg-line" />

        <div className="space-y-3">
          <div className="h-4 w-full rounded bg-secondary" />
          <div className="h-4 w-5/6 rounded bg-secondary" />
          <div className="h-4 w-2/3 rounded bg-secondary" />
        </div>

        <div
          className="
            grid grid-cols-2 gap-3
            border-t border-line pt-6
          "
        >
          <div className="h-24 rounded-xl bg-secondary" />
          <div className="h-24 rounded-xl bg-secondary" />
        </div>

        <div className="h-12 rounded-xl bg-brand-soft" />
      </div>
    </div>
  );
}

// ============================================================
// PROFESSIONALS SKELETON
// ============================================================

function ProfessionalsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading eligible professionals"
      className={STAFF_GRID}
    >
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className="
            animate-pulse overflow-hidden rounded-panel
            border border-line bg-surface
            motion-reduce:animate-none
          "
        >
          <div
            className="
              flex items-center gap-4
              border-b border-line p-6
            "
          >
            <div
              className="
                h-[72px] w-[72px] shrink-0
                rounded-2xl bg-brand-soft
              "
            />

            <div className="flex flex-1 flex-col gap-3">
              <div className="h-5 w-3/4 rounded bg-line" />
              <div className="h-3 w-1/2 rounded bg-secondary" />
              <div className="h-3 w-2/3 rounded bg-secondary" />
            </div>
          </div>

          <div className="space-y-4 p-6">
            <div className="h-3 w-full rounded bg-secondary" />
            <div className="h-3 w-4/5 rounded bg-secondary" />
            <div className="h-11 rounded-xl bg-brand-soft" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// SERVICE DETAILS
// ============================================================

function ServiceDetails({ service }) {
  const bookingUrl = `/booking?${new URLSearchParams({
    serviceId: String(service.id),
  }).toString()}`;

  function viewProfessionals() {
    document.getElementById("treatment-professionals")?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <div
      className="
        grid items-start gap-6
        lg:grid-cols-2 lg:gap-8
      "
    >
      {/* Service-specific illustration */}
      <ServiceImage service={service} />

      {/* Treatment information */}
      <article
        className="
          flex min-w-0 flex-col gap-6
          rounded-panel border border-line
          bg-surface p-5 shadow-card
          sm:p-7 lg:p-8
        "
      >
        <div className="flex flex-col gap-3">
          <span
            className="
              text-[11px] font-bold uppercase
              tracking-eyebrow text-brand-text
            "
          >
            {service.category || "Salon treatment"}
          </span>

          <h1
            id="service-title"
            className="
              break-words font-display
              !text-3xl !font-extrabold
              !leading-tight !tracking-headline
              !text-ink sm:!text-4xl
            "
          >
            {service.name}
            <span className="text-brand">.</span>
          </h1>

          {service.description ? (
            <p
              className="
                whitespace-pre-line break-words
                text-sm leading-7 text-muted
              "
            >
              {service.description}
            </p>
          ) : (
            <p className="text-sm leading-7 text-muted">
              Take a little time for yourself with this Blissora treatment.
            </p>
          )}
        </div>

        {/* Price and duration */}
        <dl
          className="
            grid gap-3 border-t border-line
            pt-6 sm:grid-cols-2
          "
        >
          {/* Price */}
          <div
            className="
              flex flex-col gap-3 rounded-card
              border border-line bg-canvas p-4
            "
          >
            <dt
              className="
                flex items-center gap-2
                text-xs font-medium text-muted
              "
            >
              <span
                className="
                  flex h-9 w-9 items-center justify-center
                  rounded-xl bg-brand-soft
                  font-bold text-brand-text
                "
              >
                ₹
              </span>
              Treatment price
            </dt>

            <dd
              className="
                break-words font-display
                text-2xl font-extrabold
                tracking-tight text-ink
              "
            >
              {formatPrice(service.price)}
            </dd>

            <dd className="text-xs text-muted">Per session</dd>
          </div>

          {/* Duration */}
          <div
            className="
              flex flex-col gap-3 rounded-card
              border border-line bg-canvas p-4
            "
          >
            <dt
              className="
                flex items-center gap-2
                text-xs font-medium text-muted
              "
            >
              <span
                className="
                  flex h-9 w-9 items-center justify-center
                  rounded-xl bg-brand-soft text-brand-text
                "
              >
                <BrandIcon name="clock" size={19} />
              </span>
              Treatment duration
            </dt>

            <dd
              className="
                break-words font-display
                text-2xl font-extrabold
                tracking-tight text-ink
              "
            >
              {formatDuration(service.durationMinutes)}
            </dd>

            <dd className="text-xs text-muted">Treatment time</dd>
          </div>
        </dl>

        {/* Booking information */}
        <div
          className="
            flex items-start gap-3 rounded-xl
            border border-brand/10
            bg-brand-soft p-4
          "
        >
          <BrandIcon
            name="info"
            size={19}
            className="
              mt-0.5 shrink-0 text-brand-text
            "
          />

          <div className="flex min-w-0 flex-col gap-1.5">
            <p
              className="
                text-xs font-bold text-brand-text
              "
            >
              Make time for yourself
            </p>

            <p className="text-xs leading-6 text-muted">
              Choose your preferred professional, date and time. Availability is
              checked before your booking is created.
            </p>
          </div>
        </div>

        {/* Booking actions */}
        <div className="flex flex-col gap-3">
          <Link
            to={bookingUrl}
            className={`
              ${FOCUS}
              group inline-flex min-h-[48px]
              w-full items-center justify-center gap-3
              rounded-xl border border-transparent
              bg-brand px-5 py-3
              text-sm font-semibold !text-brand-on
              transition-colors duration-200
              hover:bg-brand-hover
              motion-reduce:transition-none
            `}
          >
            <BrandIcon name="calendar" size={19} />
            Book appointment
            <BrandIcon
              name="arrow"
              size={18}
              className="
                transition-transform duration-200
                group-hover:translate-x-0.5
                motion-reduce:transform-none
              "
            />
          </Link>

          <button
            type="button"
            onClick={viewProfessionals}
            className={`
              ${FOCUS}
              inline-flex min-h-[46px]
              items-center justify-center gap-2.5
              rounded-xl border border-line
              bg-surface px-5 py-3 text-sm
              font-semibold text-ink
              transition-colors duration-200
              hover:border-brand hover:bg-brand-soft
              hover:text-brand-text
              motion-reduce:transition-none
            `}
          >
            <BrandIcon name="user" size={18} />
            Explore professionals
          </button>
        </div>

        <p
          className="
            text-center text-xs
            leading-5 text-muted
          "
        >
          Booking payments use Razorpay Test Mode. No real money is charged.
        </p>
      </article>
    </div>
  );
}

// ============================================================
// ELIGIBLE PROFESSIONALS
// ============================================================

function EligibleProfessionals({ serviceId }) {
  const [result, setResult] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const loading = result?.attempt !== loadAttempt;

  const professionals = loading ? [] : result.staff || [];

  const error = loading ? null : result.error;

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfessionals() {
      try {
        const data = await getEligibleProfessionals(
          serviceId,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setResult({
          attempt: loadAttempt,
          ...data,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          attempt: loadAttempt,
          error:
            getErrorInfo(error).message ||
            "Unable to load professionals for this treatment.",
        });
      }
    }

    void loadProfessionals();

    return () => controller.abort();
  }, [serviceId, loadAttempt]);

  return (
    <section
      id="treatment-professionals"
      aria-labelledby="treatment-professionals-title"
      className="
        flex scroll-mt-28 flex-col gap-5
        border-t border-line pt-9 sm:pt-10
      "
    >
      <header
        className="
          flex flex-wrap items-end
          justify-between gap-5
        "
      >
        <div className="flex flex-col gap-3">
          <span
            className="
              text-[11px] font-bold uppercase
              tracking-eyebrow text-brand-text
            "
          >
            THE PEOPLE BEHIND THE SERVICE
          </span>

          <h2
            id="treatment-professionals-title"
            className="
              font-display !text-2xl
              !font-extrabold !tracking-tight
              !text-ink sm:!text-3xl
            "
          >
            Meet your professionals
            <span className="text-brand">.</span>
          </h2>

          <p
            className="
              max-w-xl text-sm
              leading-7 text-muted
            "
          >
            Get to know the salon professionals who offer this treatment.
          </p>
        </div>

        <Link
          to="/staff"
          className={`
            ${FOCUS}
            inline-flex min-h-[44px]
            items-center justify-center gap-2
            rounded-xl border border-line
            bg-surface px-4 py-2.5
            text-sm font-semibold !text-ink
            hover:border-brand hover:bg-brand-soft
            hover:!text-brand-text
          `}
        >
          All professionals
          <BrandIcon name="arrow" size={17} />
        </Link>
      </header>

      {!loading && !error && (
        <div
          className="
            flex flex-wrap items-center gap-3
          "
        >
          <span
            className="
              inline-flex items-center gap-2
              rounded-full border border-line
              bg-surface px-3 py-2
              text-xs font-medium text-muted
            "
          >
            <BrandIcon name="user" size={15} className="text-brand-text" />
            {professionals.length}{" "}
            {professionals.length === 1 ? "professional" : "professionals"}{" "}
            found
          </span>

          {result.partial && (
            <p className="text-xs leading-5 text-muted">
              Results reflect the staff records returned by the current API
              request.
            </p>
          )}
        </div>
      )}

      <div aria-busy={loading}>
        {loading ? (
          <ProfessionalsSkeleton />
        ) : error ? (
          <TreatmentState
            icon="info"
            title="Unable to load professionals"
            description={error}
            actionLabel="Try again"
            onAction={() => setLoadAttempt((attempt) => attempt + 1)}
          />
        ) : professionals.length === 0 ? (
          <TreatmentState
            icon="info"
            title="No matching professionals"
            description="No professionals offering this treatment were found in the returned staff records."
          />
        ) : (
          <div className={STAFF_GRID}>
            {professionals.map((member) => (
              <StaffCard key={member.id} staff={member} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================
// SERVICE DETAILS PAGE
// ============================================================

export default function ServiceDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const requestKey = JSON.stringify([id, loadAttempt]);

  const current = result?.key === requestKey ? result : null;

  const loading = !current;
  const service = current?.service;
  const error = current?.error;

  useEffect(() => {
    const controller = new AbortController();

    async function loadService() {
      try {
        const data = await getServiceById(id, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!data || data.id == null || !data.name) {
          throw new Error("Unexpected treatment response.");
        }

        setResult({
          key: requestKey,
          service: data,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        const info = getErrorInfo(error);

        setResult({
          key: requestKey,
          error: {
            status: info.status,
            message: info.message || "Unable to load treatment details.",
          },
        });
      }
    }

    void loadService();

    return () => controller.abort();
  }, [id, requestKey]);

  return (
    <section
      aria-label="Treatment details"
      className="
        bl-container min-h-[70vh]
        pb-14 pt-7 sm:pb-20 sm:pt-10
      "
    >
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="
          mb-7 flex min-w-0 flex-wrap
          items-center gap-2 text-xs text-muted
        "
      >
        <Link
          to="/"
          className={`
            ${FOCUS}
            rounded-md hover:text-brand-text
          `}
        >
          Home
        </Link>

        <BrandIcon name="chevron" size={14} />

        <Link
          to="/services"
          className={`
            ${FOCUS}
            rounded-md hover:text-brand-text
          `}
        >
          Treatments
        </Link>

        <BrandIcon name="chevron" size={14} />

        <span
          aria-current="page"
          className="
            min-w-0 break-words
            font-semibold text-ink
          "
        >
          {service?.name || "Treatment details"}
        </span>
      </nav>

      {/* Back to treatments */}
      <Link
        to="/services"
        className={`
          ${FOCUS}
          mb-7 inline-flex min-h-[44px]
          items-center gap-2 rounded-xl
          border border-line bg-surface
          px-4 py-2.5 text-sm
          font-semibold !text-ink
          hover:border-brand hover:bg-brand-soft
          hover:!text-brand-text
        `}
      >
        <BrandIcon name="arrow" size={17} className="rotate-180" />
        All treatments
      </Link>

      {/* Main content */}
      {loading ? (
        <ServiceSkeleton />
      ) : error?.status === 404 ? (
        <TreatmentState
          icon="info"
          title="Treatment unavailable"
          description="This treatment may no longer be available. Explore our other salon services."
          actionLabel="Browse treatments"
          onAction={() => navigate("/services")}
        />
      ) : error ? (
        <TreatmentState
          icon="info"
          title="Unable to load treatment"
          description={error.message}
          actionLabel="Try again"
          onAction={() => setLoadAttempt((attempt) => attempt + 1)}
        />
      ) : (
        <div className="flex flex-col gap-10">
          <ServiceDetails service={service} />

          <EligibleProfessionals key={service.id} serviceId={service.id} />
        </div>
      )}
    </section>
  );
}
