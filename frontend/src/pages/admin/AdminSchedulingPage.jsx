import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import SalonHoursPanel from "../../components/admin/scheduling/SalonHoursPanel";
import StaffSchedulesPanel from "../../components/admin/scheduling/StaffSchedulesPanel";
import HolidaysPanel from "../../components/admin/scheduling/HolidaysPanel";
import StaffLeavesPanel from "../../components/admin/scheduling/StaffLeavesPanel";

import BrandIcon from "../../components/brand/BrandIcon";

// ============================================================
// SCHEDULING MODULES
// ============================================================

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
    icon: "user",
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
    icon: "lock",
    component: StaffLeavesPanel,
  },
];

const SETTINGS = [
  {
    label: "Salon timezone",
    value: "IST (UTC +5:30)",
    description: "Indian Standard Time",
    icon: "clock",
  },
  {
    label: "Booking window",
    value: "60 days",
    description: "Advance booking limit",
    icon: "calendar",
  },
  {
    label: "Slot interval",
    value: "15 minutes",
    description: "Appointment time intervals",
    icon: "grid",
  },
];

const AVAILABILITY_RULES = [
  {
    title: "Salon operating hours",
    description: "Define when the salon opens and closes each weekday.",
    icon: "clock",
  },
  {
    title: "Professional schedules",
    description: "Restrict bookings to each professional's working hours.",
    icon: "user",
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
    icon: "lock",
  },
];

// ============================================================
// PAGE HEADER
// ============================================================

function SchedulingHeader() {
  return (
    <header className="flex flex-wrap items-start justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <span
          className="
            text-[11px] font-bold uppercase
            tracking-eyebrow text-brand-text
          "
        >
          SALON OPERATIONS
        </span>

        <h1
          id="admin-scheduling-title"
          className="
            font-display !text-3xl
            !font-extrabold !tracking-headline
            !text-ink sm:!text-4xl
          "
        >
          Scheduling management
          <span className="text-brand">.</span>
        </h1>

        <p className="max-w-xl text-sm leading-7 text-muted">
          Manage salon operating hours, professional schedules, holidays and
          staff absences from one organized workspace.
        </p>
      </div>

      <div
        className="
          inline-flex items-center gap-2
          rounded-full border border-line
          bg-surface px-3.5 py-2
          text-xs font-medium text-muted
        "
      >
        <BrandIcon name="calendar" size={16} className="text-brand-text" />
        Scheduling workspace
      </div>
    </header>
  );
}

// ============================================================
// SCHEDULING SETTINGS
// ============================================================

function SchedulingSettings() {
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-3">
      {SETTINGS.map((setting) => (
        <article
          key={setting.label}
          className="
            flex min-w-0 items-start gap-4
            rounded-card border border-line
            bg-surface p-5 shadow-card
          "
        >
          <div
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name={setting.icon} size={22} />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">
              {setting.label}
            </span>

            <p
              className="
                break-words font-display
                !text-lg !font-extrabold
                !tracking-tight !text-ink
              "
            >
              {setting.value}
            </p>

            <span className="text-[11px] leading-5 text-muted">
              {setting.description}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}

// ============================================================
// SCHEDULING NAVIGATION
// ============================================================

function SchedulingNavigation({ activeModule, onChange }) {
  return (
    <section
      aria-labelledby="scheduling-navigation-title"
      className="
        flex min-w-0 flex-col gap-4
        rounded-panel border border-line
        bg-surface p-4 shadow-card sm:p-5
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="scheduling-navigation-title"
          className="
            font-display !text-base
            !font-bold !text-ink
          "
        >
          Manage scheduling
        </h2>

        <span className="text-xs font-medium text-muted">
          4 management sections
        </span>
      </div>

      <nav
        aria-label="Scheduling management sections"
        className="
          grid min-w-0 grid-cols-2 gap-3
          xl:grid-cols-4
        "
      >
        {MODULES.map((module) => {
          const active = module.id === activeModule;

          return (
            <button
              key={module.id}
              type="button"
              aria-current={active ? "page" : undefined}
              aria-controls={`scheduling-panel-${module.id}`}
              onClick={() => onChange(module.id)}
              className={`
                group relative flex min-w-0
                flex-col items-start gap-4
                rounded-card border p-3.5
                text-left transition-colors duration-200
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-brand
                focus-visible:ring-offset-2
                focus-visible:ring-offset-surface
                motion-reduce:transition-none
                sm:p-4
                ${
                  active
                    ? "border-brand bg-brand-soft"
                    : `
                        border-line bg-canvas
                        hover:border-line-strong
                        hover:bg-secondary
                      `
                }
              `}
            >
              {/* Module icon and selection indicator */}

              <div className="flex w-full items-start justify-between gap-2">
                <span
                  className={`
                    flex h-11 w-11 shrink-0
                    items-center justify-center
                    rounded-xl transition-colors
                    motion-reduce:transition-none
                    ${
                      active
                        ? "bg-brand text-brand-on"
                        : `
                            bg-secondary text-muted
                            group-hover:bg-brand-soft
                            group-hover:text-brand-text
                          `
                    }
                  `}
                >
                  <BrandIcon name={module.icon} size={22} />
                </span>

                <span
                  aria-hidden="true"
                  className={`
                    flex h-5 w-5 shrink-0
                    items-center justify-center
                    rounded-full border
                    ${
                      active
                        ? "border-brand bg-brand text-brand-on"
                        : "border-line-strong"
                    }
                  `}
                >
                  {active && <BrandIcon name="check" size={13} />}
                </span>
              </div>

              {/* Module information */}

              <span className="flex min-w-0 flex-col gap-1.5">
                <span
                  className={`
                    break-words text-sm
                    font-bold leading-5
                    ${active ? "text-brand-text" : "text-ink"}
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
    </section>
  );
}

// ============================================================
// AVAILABILITY GUIDE
// ============================================================

function AvailabilityGuide() {
  return (
    <details
      className="
        group min-w-0 rounded-panel
        border border-line bg-surface
        p-4 shadow-card sm:p-5
      "
    >
      <summary
        className="
          flex cursor-pointer list-none
          items-center justify-between gap-4
          rounded-xl
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-brand
          focus-visible:ring-offset-2
          focus-visible:ring-offset-surface
          [&::-webkit-details-marker]:hidden
        "
      >
        <span className="flex min-w-0 items-center gap-3">
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="info" size={22} />
          </span>

          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-sm font-bold text-ink">
              How booking availability is calculated
            </span>

            <span className="text-xs leading-5 text-muted">
              Understand the scheduling rules
            </span>
          </span>
        </span>

        <span
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-full border border-line
            bg-canvas text-muted
            transition-transform duration-200
            group-open:rotate-180
            motion-reduce:transition-none
          "
        >
          <BrandIcon name="down" size={18} />
        </span>
      </summary>

      <div className="mt-5 flex flex-col gap-5 border-t border-line pt-5">
        <p className="text-sm leading-6 text-muted">
          The backend combines the scheduling rules below to determine available
          appointment times.
        </p>

        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {AVAILABILITY_RULES.map((item) => (
            <article
              key={item.title}
              className="
                flex min-w-0 items-start gap-3
                rounded-xl border border-line
                bg-canvas p-4
              "
            >
              <span
                className="
                  flex h-9 w-9 shrink-0
                  items-center justify-center
                  rounded-lg bg-brand-soft text-brand-text
                "
              >
                <BrandIcon name={item.icon} size={18} />
              </span>

              <div className="flex min-w-0 flex-col gap-1.5">
                <h3 className="!text-sm !font-bold !text-ink">{item.title}</h3>

                <p className="text-xs leading-5 text-muted">
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div
          className="
            flex items-start gap-3
            rounded-xl bg-brand-soft p-4
          "
        >
          <BrandIcon
            name="shield"
            size={19}
            className="mt-0.5 shrink-0 text-brand-text"
          />

          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-bold text-brand-text">
              Additional availability constraints
            </p>

            <p className="text-xs leading-5 text-muted">
              Availability also considers treatment duration, buffer time,
              service assignments, existing appointments and pending payment
              reservations.
            </p>
          </div>
        </div>
      </div>
    </details>
  );
}

// ============================================================
// OPERATIONAL NOTICE
// ============================================================

function OperationalNotice() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-3
        rounded-card border border-warning/20
        bg-warning-soft p-4 sm:p-5
      "
    >
      <BrandIcon
        name="info"
        size={21}
        className="mt-0.5 shrink-0 text-warning"
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-sm font-bold text-warning">
          Before changing availability
        </p>

        <p className="text-xs leading-6 text-muted">
          Review affected appointments before changing operating hours, staff
          schedules or closure dates. Scheduling changes should not be treated
          as automatic appointment cancellations.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// PERSISTENT PANEL
// ============================================================

function PersistentPanel({ id, active, Panel }) {
  const [hasVisited, setHasVisited] = useState(active);

  // Mount the panel when first visited.
  // Keep it mounted when switching to another section.

  if (active && !hasVisited) {
    setHasVisited(true);
  }

  return (
    <div id={`scheduling-panel-${id}`} hidden={!active} className="min-w-0">
      {(active || hasVisited) && <Panel />}
    </div>
  );
}

// ============================================================
// SCHEDULING PANELS
// ============================================================

function SchedulingPanels({ activeModule }) {
  return (
    <div className="min-w-0">
      {MODULES.map(({ id, component: Panel }) => (
        <PersistentPanel
          key={id}
          id={id}
          active={activeModule === id}
          Panel={Panel}
        />
      ))}
    </div>
  );
}

// ============================================================
// MAIN ADMIN SCHEDULING PAGE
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
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page introduction */}

      <SchedulingHeader />

      {/* Scheduling configuration overview */}

      <SchedulingSettings />

      {/* Module navigation */}

      <SchedulingNavigation
        activeModule={activeModule.id}
        onChange={changeModule}
      />

      {/* Active scheduling panel */}

      <SchedulingPanels activeModule={activeModule.id} />

      {/* Availability rules */}

      <AvailabilityGuide />

      {/* Operational notice */}

      <OperationalNotice />
    </section>
  );
}
