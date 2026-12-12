import { Link } from "react-router-dom";
import BrandIcon from "../brand/BrandIcon";

const MAX_VISIBLE_SERVICES = 3;

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatExperience(years) {
  if (!Number.isFinite(years) || years < 0) return null;

  return `${years} ${years === 1 ? "year" : "years"} of experience`;
}

export default function StaffCard({ staff }) {
  const name = staff.user?.name?.trim() || "Salon professional";
  const initials = getInitials(staff.user?.name || "");
  const experience = formatExperience(staff.experienceYears);

  const services = Array.isArray(staff.services)
    ? staff.services.filter((service) => service?.name)
    : [];

  const visibleServices = services.slice(0, MAX_VISIBLE_SERVICES);
  const remainingServices = services.length - visibleServices.length;

  return (
    <article
      className="
        group flex h-full min-w-0 flex-col
        overflow-hidden rounded-[18px]
        border border-line bg-surface
        shadow-soft transition-all duration-200
        hover:border-brand-accent hover:shadow-card
        motion-reduce:transition-none
      "
    >
      {/* Professional identity */}
      <div className="relative border-b border-line bg-brand-soft/60 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="
              flex h-[72px] w-[72px] shrink-0
              items-center justify-center
              rounded-2xl border border-brand-accent/30
              bg-surface font-display text-2xl
              font-bold tracking-tight text-brand shadow-soft
            "
          >
            {initials || <BrandIcon name="user" size={30} />}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h3
              className="
                break-words font-display !text-lg
                !font-extrabold !tracking-tight text-ink
              "
            >
              {name}
            </h3>

            <p className="text-xs font-medium text-muted">Salon professional</p>

            {experience && (
              <span className="text-xs font-semibold text-brand">
                {experience}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Professional information */}
      <div className="flex flex-1 flex-col gap-5 p-5 sm:p-6">
        {staff.bio?.trim() && (
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-semibold text-ink">About</h4>

            <p className="line-clamp-3 break-words text-sm leading-6 text-muted">
              {staff.bio}
            </p>
          </div>
        )}

        {/* Assigned treatments */}
        <div className="flex flex-col gap-3">
          <h4 className="text-xs font-semibold text-ink">Treatments</h4>

          {visibleServices.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {visibleServices.map((service) => (
                <span
                  key={service.id}
                  className="
                    inline-flex max-w-full items-center
                    rounded-lg border border-line
                    bg-canvas px-3 py-1.5
                    text-xs font-medium text-muted
                  "
                >
                  <span className="truncate">{service.name}</span>
                </span>
              ))}

              {remainingServices > 0 && (
                <span
                  className="
                    inline-flex items-center
                    rounded-lg bg-brand-soft px-3 py-1.5
                    text-xs font-semibold text-brand
                  "
                >
                  +{remainingServices} more
                </span>
              )}
            </div>
          ) : (
            <p className="text-sm leading-6 text-muted">
              View the profile for treatment information.
            </p>
          )}
        </div>

        {/* Profile action */}
        <div className="mt-auto border-t border-line pt-5">
          <Link
            to={`/staff/${encodeURIComponent(staff.id)}`}
            aria-label={`View profile for ${name}`}
            className="
              flex min-h-11 w-full items-center
              justify-between gap-3 rounded-xl
              border border-brand-accent/40
              bg-brand-soft px-4 py-2.5
              text-sm font-semibold !text-brand
              transition-colors duration-200
              hover:border-brand hover:bg-brand
              hover:!text-white
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-brand
              focus-visible:ring-offset-2
              motion-reduce:transition-none
            "
          >
            View profile
            <span
              className="
                shrink-0 transition-transform duration-200
                group-hover:translate-x-0.5
                motion-reduce:transform-none
              "
            >
              <BrandIcon name="arrow" size={18} />
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
