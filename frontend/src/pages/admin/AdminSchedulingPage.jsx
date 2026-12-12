import { useSearchParams } from "react-router-dom";

import SalonHoursPanel from "../../components/admin/scheduling/SalonHoursPanel";
import StaffSchedulesPanel from "../../components/admin/scheduling/StaffSchedulesPanel";
import HolidaysPanel from "../../components/admin/scheduling/HolidaysPanel";
import StaffLeavesPanel from "../../components/admin/scheduling/StaffLeavesPanel";

import BrandIcon from "../../components/brand/BrandIcon";

const MODULES = [
  {
    id: "salon-hours",
    label: "Salon hours",
    description: "Weekly opening hours",
    icon: "clock",
    component: SalonHoursPanel,
  },
  {
    id: "staff-schedules",
    label: "Staff schedules",
    description: "Professional working hours",
    icon: "users",
    component: StaffSchedulesPanel,
  },
  {
    id: "holidays",
    label: "Holidays",
    description: "Special salon closures",
    icon: "calendar",
    component: HolidaysPanel,
  },
  {
    id: "staff-leaves",
    label: "Staff leaves",
    description: "Professional absences",
    icon: "leave",
    component: StaffLeavesPanel,
  },
];

const ICONS = {
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),

  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2" />
      <path d="M16 5a3 3 0 0 1 0 6M21 20v-2a5 5 0 0 0-4-4.9" />
    </>
  ),

  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
      <path d="M9 15h6" />
    </>
  ),

  leave: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
      <path d="m9 14 6 5m0-5-6 5" />
    </>
  ),
};

function SchedulingIcon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}

// ============================================================
// SCHEDULING NAVIGATION
// ============================================================

function SchedulingNavigation({ activeModule, onChange }) {
  return (
    <nav
      aria-label="Scheduling management sections"
      className="
        grid grid-cols-2 gap-3
        rounded-card border border-line
        bg-surface p-3 shadow-soft xl:grid-cols-4
      "
    >
      {MODULES.map((module) => {
        const active = module.id === activeModule;

        return (
          <button
            key={module.id}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onChange(module.id)}
            className={`
              group flex min-w-0 flex-col items-start
              gap-3 rounded-xl border p-3 text-left
              transition-colors motion-reduce:transition-none
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-brand focus-visible:ring-offset-2
              ${
                active
                  ? "border-brand-accent/50 bg-brand-soft"
                  : "border-transparent hover:border-line hover:bg-canvas"
              }
            `}
          >
            <span
              className={`
                flex h-10 w-10 shrink-0 items-center
                justify-center rounded-xl transition-colors
                ${
                  active
                    ? "bg-brand text-white"
                    : "bg-canvas text-muted group-hover:text-brand"
                }
              `}
            >
              <SchedulingIcon name={module.icon} />
            </span>

            <span className="flex min-w-0 flex-col gap-1">
              <span
                className={`
                  break-words text-sm font-semibold leading-5
                  ${active ? "text-brand" : "text-ink"}
                `}
              >
                {module.label}
              </span>

              <span className="text-xs leading-5 text-muted">
                {module.description}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}

// ============================================================
// AVAILABILITY INFORMATION
// ============================================================

function AvailabilityGuide() {
  return (
    <details
      className="
        rounded-card border border-brand-accent/30
        bg-brand-soft p-4 sm:p-5
      "
    >
      <summary
        className="
          cursor-pointer rounded-lg text-sm font-semibold
          text-brand focus-visible:outline-none
          focus-visible:ring-2 focus-visible:ring-brand
        "
      >
        How booking availability is calculated
      </summary>

      <div className="mt-4 flex flex-col gap-4">
        <p className="text-sm leading-6 text-muted">
          The backend combines the scheduling rules below to determine available
          appointment times.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              title: "Salon operating hours",
              description:
                "Define when the salon opens and closes each weekday.",
              icon: "clock",
            },
            {
              title: "Professional schedules",
              description:
                "Restrict bookings to each professional's working hours.",
              icon: "users",
            },
            {
              title: "Salon holidays",
              description:
                "Block booking availability across the salon on selected dates.",
              icon: "calendar",
            },
            {
              title: "Staff leaves",
              description:
                "Block availability for individual professionals during absences.",
              icon: "leave",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="
                flex items-start gap-3 rounded-xl
                border border-line bg-surface p-4
              "
            >
              <span className="mt-0.5 shrink-0 text-brand">
                <SchedulingIcon name={item.icon} />
              </span>

              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="!text-xs !font-bold text-ink">{item.title}</h3>

                <p className="text-xs leading-5 text-muted">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs leading-5 text-muted">
          Availability also considers treatment duration, buffer time, service
          assignments, existing appointments and pending payment reservations.
        </p>
      </div>
    </details>
  );
}

// ============================================================
// MAIN SCHEDULING PAGE
// ============================================================

export default function AdminSchedulingPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedModule = searchParams.get("tab");

  const activeModule =
    MODULES.find((module) => module.id === requestedModule) || MODULES[0];

  function changeModule(moduleId) {
    if (
      moduleId === activeModule.id ||
      !MODULES.some((module) => module.id === moduleId)
    ) {
      return;
    }

    const next = new URLSearchParams(searchParams);

    next.set("tab", moduleId);

    setSearchParams(next);
  }

  return (
    <section
      aria-labelledby="admin-scheduling-title"
      className="flex min-w-0 flex-col gap-6"
    >
      {/* Page introduction */}
      <header className="flex flex-col gap-3">
        <p
          className="
            text-[11px] font-semibold uppercase
            tracking-eyebrow text-brand
          "
        >
          Salon operations
        </p>

        <h1
          id="admin-scheduling-title"
          className="
            font-display !text-3xl !font-extrabold
            !tracking-headline text-ink
          "
        >
          Scheduling management
        </h1>

        <p className="max-w-xl text-sm leading-6 text-muted">
          Manage salon operating hours, professional schedules, holidays and
          staff absences from one organized workspace.
        </p>
      </header>

      {/* Timezone and availability settings */}
      <div
        className="
          grid gap-3 rounded-card border border-line
          bg-surface p-4 shadow-soft sm:grid-cols-3
        "
      >
        <div className="flex items-center gap-3">
          <span
            className="
              flex h-10 w-10 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft
              text-brand
            "
          >
            <SchedulingIcon name="clock" />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-[11px] text-muted">Salon timezone</p>

            <p className="text-sm font-bold text-ink">IST (UTC +5:30)</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="
              flex h-10 w-10 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft
              text-brand
            "
          >
            <SchedulingIcon name="calendar" />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-[11px] text-muted">Booking window</p>

            <p className="text-sm font-bold text-ink">Up to 60 days</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="
              flex h-10 w-10 shrink-0 items-center
              justify-center rounded-xl bg-brand-soft
              text-brand
            "
          >
            <SchedulingIcon name="clock" />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-[11px] text-muted">Slot interval</p>

            <p className="text-sm font-bold text-ink">15 minutes</p>
          </div>
        </div>
      </div>

      {/* Module navigation */}
      <SchedulingNavigation
        activeModule={activeModule.id}
        onChange={changeModule}
      />

      {/* Keep visited panel state when switching sections.
          Mount each panel only when first selected. */}
      <SchedulingPanels activeModule={activeModule.id} />

      {/* Availability rules */}
      <AvailabilityGuide />

      {/* Operational notice */}
      <div
        className="
          flex items-start gap-3 rounded-xl
          border border-line bg-surface p-4
        "
      >
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={19} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-ink">
            Before changing availability
          </p>

          <p className="text-xs leading-5 text-muted">
            Review affected appointments before changing operating hours, staff
            schedules or closure dates. Scheduling changes should not be treated
            as automatic appointment cancellations.
          </p>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// PANEL RENDERING
// ============================================================

function SchedulingPanels({ activeModule }) {
  return (
    <div className="min-w-0">
      {MODULES.map(({ id, component: Panel }) => (
        <PersistentPanel key={id} active={activeModule === id} Panel={Panel} />
      ))}
    </div>
  );
}

function PersistentPanel({ active, Panel }) {
  return (
    <div hidden={!active} className="min-w-0">
      <Panel />
    </div>
  );
}
