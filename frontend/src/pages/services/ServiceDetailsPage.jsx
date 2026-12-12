import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getServiceById } from "../../api/service.api";
import { getStaff, getStaffServices } from "../../api/staff.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";
import StaffCard from "../../components/staff/StaffCard";
import { categories } from "../../components/discovery/catalog";
import { TreatmentState } from "../../components/discovery/TreatmentExplorer";

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const STAFF_GRID = "grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3";

const asset = (file) => `${import.meta.env.BASE_URL || "/"}blissora/${file}`;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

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

function formatPrice(price) {
  return Number.isFinite(price)
    ? currencyFormatter.format(price)
    : "Unavailable";
}

function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return "Unavailable";
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) return `${remaining} min`;

  return remaining ? `${hours} hr ${remaining} min` : `${hours} hr`;
}

// Find professionals assigned to the selected treatment.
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

      // Fetch assignments separately when the listing omits them.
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

      return eligible ? { ...member, services: activeServices } : null;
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

function ClockIcon({ className = "h-5 w-5" }) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function CalendarIcon({ className = "h-5 w-5" }) {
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

// Treatment details loading state.
function ServiceSkeleton() {
  return (
    <div role="status" aria-label="Loading treatment details">
      <div
        aria-hidden="true"
        className="
          grid animate-pulse gap-8
          lg:grid-cols-2 motion-reduce:animate-none
        "
      >
        <div className="aspect-[5/4] rounded-panel bg-brand-soft" />

        <div
          className="
          space-y-6 rounded-panel border border-line
          bg-surface p-6 sm:p-8
        "
        >
          <div className="h-4 w-28 rounded bg-brand-soft" />
          <div className="h-10 w-4/5 rounded-lg bg-line" />

          <div className="space-y-3">
            <div className="h-4 w-full rounded bg-brand-soft" />
            <div className="h-4 w-5/6 rounded bg-brand-soft" />
            <div className="h-4 w-2/3 rounded bg-brand-soft" />
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-line pt-6">
            <div className="h-24 rounded-xl bg-brand-soft" />
            <div className="h-24 rounded-xl bg-brand-soft" />
          </div>

          <div className="h-12 rounded-xl bg-line" />
          <div className="h-11 rounded-xl bg-brand-soft" />
        </div>
      </div>
    </div>
  );
}

function ProfessionalsSkeleton() {
  return (
    <div role="status" aria-label="Loading eligible professionals">
      <div className={STAFF_GRID} aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="
              animate-pulse overflow-hidden rounded-[18px]
              border border-line bg-surface
              motion-reduce:animate-none
            "
          >
            <div
              className="
              flex items-center gap-4 border-b border-line
              bg-brand-soft/60 p-6
            "
            >
              <div className="h-[72px] w-[72px] shrink-0 rounded-2xl bg-line" />

              <div className="flex flex-1 flex-col gap-3">
                <div className="h-5 w-3/4 rounded bg-line" />
                <div className="h-3 w-1/2 rounded bg-line" />
                <div className="h-3 w-2/3 rounded bg-line" />
              </div>
            </div>

            <div className="space-y-5 p-6">
              <div className="space-y-3">
                <div className="h-3 w-full rounded bg-brand-soft" />
                <div className="h-3 w-4/5 rounded bg-brand-soft" />
              </div>

              <div className="flex gap-2">
                <div className="h-8 w-24 rounded-lg bg-brand-soft" />
                <div className="h-8 w-20 rounded-lg bg-brand-soft" />
              </div>

              <div className="border-t border-line pt-5">
                <div className="h-11 rounded-xl bg-brand-soft" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Main treatment presentation.
function ServiceDetails({ service }) {
  const fallbackImage = getFallbackImage(service.category);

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
    <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
      {/* Treatment image */}
      <div
        className="
          relative aspect-[5/4] overflow-hidden
          rounded-panel border border-line
          bg-brand-soft shadow-soft
        "
      >
        <img
          key={`${service.id}-${service.imageUrl || ""}`}
          src={service.imageUrl || fallbackImage}
          alt=""
          width={720}
          height={576}
          fetchPriority="high"
          className="h-full w-full object-cover"
          onError={(event) => {
            const image = event.currentTarget;

            if (image.getAttribute("src") !== fallbackImage) {
              image.src = fallbackImage;
            }
          }}
        />

        {service.category && (
          <span
            className="
              absolute left-4 top-4
              max-w-[calc(100%-32px)] truncate
              rounded-lg border border-white/60
              bg-white/95 px-3.5 py-2
              text-xs font-semibold text-ink shadow-soft
            "
          >
            {service.category}
          </span>
        )}
      </div>

      {/* Treatment information */}
      <article
        className="
          flex min-w-0 flex-col gap-6
          rounded-panel border border-line
          bg-surface p-6 shadow-soft sm:p-8
        "
      >
        <div className="flex flex-col gap-3">
          <p
            className="
              text-xs font-semibold uppercase
              tracking-eyebrow text-brand
            "
          >
            {service.category || "Salon treatment"}
          </p>

          <h1
            id="service-title"
            className="
              break-words font-display !text-3xl
              !font-extrabold !tracking-headline
              !leading-tight text-ink sm:!text-4xl
            "
          >
            {service.name}
          </h1>

          {service.description && (
            <p
              className="
                whitespace-pre-line break-words
                text-sm !leading-7 text-muted
              "
            >
              {service.description}
            </p>
          )}
        </div>

        {/* Price and treatment duration */}
        <dl className="grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
          <div
            className="
              flex min-w-0 flex-col gap-3 rounded-xl
              border border-line bg-canvas p-4
            "
          >
            <dt className="flex items-center gap-2 text-xs font-medium text-muted">
              <span
                className="
                  flex h-8 w-8 items-center justify-center
                  rounded-lg bg-brand-soft text-base
                  font-semibold text-brand
                "
              >
                ₹
              </span>
              Treatment price
            </dt>

            <dd
              className="
                break-words font-display text-2xl
                font-extrabold tracking-tight text-ink
              "
            >
              {formatPrice(service.price)}
            </dd>

            <dd className="text-xs text-muted">Per session</dd>
          </div>

          <div
            className="
              flex min-w-0 flex-col gap-3 rounded-xl
              border border-line bg-canvas p-4
            "
          >
            <dt className="flex items-center gap-2 text-xs font-medium text-muted">
              <span
                className="
                  flex h-8 w-8 items-center justify-center
                  rounded-lg bg-brand-soft text-brand
                "
              >
                <ClockIcon className="h-[18px] w-[18px]" />
              </span>
              Duration
            </dt>

            <dd
              className="
                break-words font-display text-2xl
                font-extrabold tracking-tight text-ink
              "
            >
              {formatDuration(service.durationMinutes)}
            </dd>

            <dd className="text-xs text-muted">Treatment time</dd>
          </div>
        </dl>

        {/* Booking information */}
        <div className="flex items-start gap-3 rounded-xl bg-brand-soft p-4">
          <span className="mt-0.5 shrink-0 text-brand">
            <BrandIcon name="info" size={19} />
          </span>

          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold text-brand">
              Make time for yourself
            </p>

            <p className="text-xs leading-6 text-muted">
              Choose your preferred professional, date and time. Appointment
              availability is checked before you complete your booking.
            </p>
          </div>
        </div>

        {/* Booking actions */}
        <div className="flex flex-col gap-3">
          <Link
            to={bookingUrl}
            className={`
              ${FOCUS}
              group flex min-h-12 w-full
              items-center justify-center gap-3
              rounded-xl bg-brand px-5 py-3
              text-sm font-semibold !text-white
              transition-colors duration-200
              hover:bg-brand-hover motion-reduce:transition-none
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
              <BrandIcon name="arrow" size={18} />
            </span>
          </Link>

          <button
            type="button"
            onClick={viewProfessionals}
            className={`
              ${FOCUS}
              flex min-h-[44px] items-center
              justify-center gap-2.5 rounded-xl
              border border-line bg-surface
              text-sm font-semibold text-ink
              transition-colors duration-200
              hover:border-brand-accent hover:bg-brand-soft
              hover:text-brand motion-reduce:transition-none
            `}
          >
            <BrandIcon name="user" size={18} />
            Explore professionals
          </button>
        </div>

        <p className="text-center text-xs leading-5 text-muted">
          Demo booking with Razorpay Test Mode. No real payment charges.
        </p>
      </article>
    </div>
  );
}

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
      } catch (err) {
        if (controller.signal.aborted) return;

        setResult({
          attempt: loadAttempt,
          error:
            getErrorInfo(err).message ||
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
      className="flex scroll-mt-28 flex-col gap-5 border-t border-line pt-8"
    >
      <header
        className="
          flex flex-col gap-4
          sm:flex-row sm:items-end sm:justify-between
        "
      >
        <div className="flex flex-col gap-2">
          <h2
            id="treatment-professionals-title"
            className="
              font-display !text-2xl
              !font-extrabold !tracking-tight text-ink
            "
          >
            Professionals for this treatment
          </h2>

          <p className="text-sm leading-6 text-muted">
            Get to know the salon professionals who offer this service.
          </p>
        </div>

        <Link
          to="/staff"
          className={`
            ${FOCUS}
            inline-flex min-h-[44px] shrink-0 items-center
            justify-center gap-2 rounded-xl border border-line
            bg-surface px-4 py-2.5
            text-sm font-semibold !text-brand
            transition-colors duration-200
            hover:border-brand-accent hover:bg-brand-soft
          `}
        >
          View all professionals
          <BrandIcon name="arrow" size={17} />
        </Link>
      </header>

      {!loading && !error && (
        <p role="status" className="text-sm text-muted">
          {professionals.length}{" "}
          {professionals.length === 1 ? "professional" : "professionals"} found
        </p>
      )}

      {!loading && !error && result.partial && (
        <p className="text-xs leading-5 text-muted">
          Results are based on the currently loaded staff records.
        </p>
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
      } catch (err) {
        if (controller.signal.aborted) return;

        const info = getErrorInfo(err);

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

        <Link to="/services" className={`${FOCUS} rounded-sm hover:text-brand`}>
          Treatments
        </Link>

        <BrandIcon name="chevron" size={14} />

        <span aria-current="page" className="font-semibold text-ink">
          {service?.name || "Treatment details"}
        </span>
      </nav>

      <Link
        to="/services"
        className={`
          ${FOCUS}
          mb-7 inline-flex min-h-[40px]
          items-center gap-2.5 rounded-xl
          border border-line bg-surface px-4 py-2
          text-sm font-semibold text-ink
          transition-colors duration-200
          hover:border-brand-accent
          hover:bg-brand-soft hover:text-brand
        `}
      >
        <span className="rotate-180">
          <BrandIcon name="arrow" size={16} />
        </span>
        All treatments
      </Link>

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
