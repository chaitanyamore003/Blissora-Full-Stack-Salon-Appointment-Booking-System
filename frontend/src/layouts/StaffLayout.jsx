import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import TopNav from "../components/layout/TopNav";

import "../styles/blissora-ui.css";

const WORKSPACE_LINKS = [
  {
    to: "/staff/dashboard",
    label: "Dashboard",
    description: "Your workspace overview",
    icon: "dashboard",
    end: true,
  },
  {
    to: "/staff/appointments",
    label: "Appointments",
    description: "Manage assigned appointments",
    icon: "calendar",
  },
  {
    to: "/staff/reviews",
    label: "Reviews",
    description: "View customer feedback",
    icon: "star",
  },
  {
    to: "/account",
    label: "Account settings",
    description: "Profile and security",
    icon: "user",
  },
];

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const ICONS = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),

  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
      <path d="m9 15 2 2 4-4" />
    </>
  ),

  star: (
    <path d="m12 3 2.8 5.7 6.3.9-4.55 4.45 1.07 6.3L12 17.4l-5.62 2.95 1.07-6.3L2.9 9.6l6.3-.9L12 3Z" />
  ),

  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    </>
  ),

  chevron: <path d="m9 18 6-6-6-6" />,

  workspace: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18M10 13v2h4v-2" />
    </>
  ),
};

function WorkspaceIcon({ name, className = "h-5 w-5" }) {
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

function WorkspaceNavItem({ to, label, description, icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          FOCUS,

          "group flex min-w-0 flex-col items-center",
          "justify-center gap-2 rounded-xl border",
          "px-2 py-3 text-center text-xs font-semibold",
          "transition-colors duration-200",
          "motion-reduce:transition-none",

          "lg:min-h-[64px] lg:flex-row lg:justify-start",
          "lg:gap-3 lg:px-3 lg:text-left lg:text-sm",

          isActive
            ? "border-brand-accent/50 bg-brand-soft !text-brand"
            : "border-transparent !text-muted hover:bg-canvas hover:!text-ink",
        ].join(" ")
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={[
              "flex h-9 w-9 shrink-0 items-center",
              "justify-center rounded-[10px]",

              isActive
                ? "bg-brand text-white"
                : "bg-canvas text-muted group-hover:text-brand",
            ].join(" ")}
          >
            <WorkspaceIcon name={icon} />
          </span>

          <span className="min-w-0 lg:flex-1">
            <span className="block break-words leading-5">{label}</span>

            <span
              className="
                mt-1 hidden text-[11px]
                font-normal leading-4 text-muted lg:block
              "
            >
              {description}
            </span>
          </span>

          <WorkspaceIcon
            name="chevron"
            className="
              hidden h-4 w-4 shrink-0
              text-muted/60 lg:block
            "
          />
        </>
      )}
    </NavLink>
  );
}

function StaffSidebar({ user }) {
  const name = user?.name?.trim() || "Staff member";

  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "S";

  return (
    <aside className="flex min-w-0 flex-col gap-5">
      {/* Workspace heading */}
      <div className="flex flex-col gap-2">
        <p
          className="
            text-[11px] font-semibold uppercase
            tracking-eyebrow text-brand
          "
        >
          Blissora professional
        </p>

        <p
          className="
            font-display text-[28px] font-extrabold
            leading-tight tracking-headline text-ink
          "
        >
          Staff workspace.
        </p>

        <p className="text-sm leading-6 text-muted">
          Manage your appointments and customer experiences.
        </p>
      </div>

      {/* Authenticated staff identity */}
      <div
        className="
          flex items-center gap-3 rounded-card
          border border-line bg-surface p-4 shadow-soft
        "
      >
        <span
          aria-hidden="true"
          className="
            flex h-12 w-12 shrink-0 items-center
            justify-center rounded-full bg-brand-soft
            font-display font-bold text-brand
          "
        >
          {initials}
        </span>

        <div className="min-w-0 flex-1">
          <p title={name} className="truncate text-sm font-semibold text-ink">
            {name}
          </p>

          <p className="mt-1 text-xs text-muted">Staff member</p>
        </div>

        <WorkspaceIcon
          name="workspace"
          className="h-5 w-5 shrink-0 text-brand"
        />
      </div>

      {/* Responsive workspace navigation */}
      <nav
        aria-label="Staff workspace navigation"
        className="
          grid grid-cols-2 gap-1.5 rounded-card
          border border-line bg-surface p-2 shadow-soft
          min-[480px]:grid-cols-4 lg:grid-cols-1
        "
      >
        {WORKSPACE_LINKS.map((link) => (
          <WorkspaceNavItem key={link.to} {...link} />
        ))}
      </nav>

      {/* Workspace information */}
      <div
        className="
          hidden items-start gap-3 border-t
          border-line px-1 pt-5 lg:flex
        "
      >
        <WorkspaceIcon
          name="calendar"
          className="mt-0.5 h-4 w-4 shrink-0 text-brand"
        />

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-ink">
            Appointment management
          </p>

          <p className="text-xs leading-5 text-muted">
            All appointment times are displayed in IST. Keep your assigned
            appointment statuses up to date.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default function StaffLayout() {
  const { user } = useAuth();

  return (
    <div
      className="
        bl-shell flex min-h-screen flex-col
        bg-canvas font-sans text-ink antialiased
        supports-[height:100dvh]:min-h-dvh
      "
    >
      {/* Accessibility */}
      <a
        href="#staff-main-content"
        className="
          sr-only focus:not-sr-only focus:fixed
          focus:left-4 focus:top-4 focus:z-[100]
          focus:rounded-lg focus:bg-brand
          focus:px-5 focus:py-3 focus:text-sm
          focus:font-semibold focus:text-white
        "
      >
        Skip to main content
      </a>

      <TopNav />

      {/* Workspace container */}
      <div
        className="
          mx-auto w-full max-w-content flex-1
          px-4 py-6 sm:px-6 sm:py-10
          lg:px-10 lg:py-10
        "
      >
        <div
          className="
            grid min-w-0 items-start gap-8
            lg:grid-cols-[16rem_minmax(0,1fr)]
            lg:gap-8 xl:gap-12
          "
        >
          <StaffSidebar user={user} />

          {/* Nested staff pages */}
          <main
            id="staff-main-content"
            tabIndex={-1}
            className="min-w-0 scroll-mt-24"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
