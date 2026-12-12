import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import TopNav from "../components/layout/TopNav";

import "../styles/blissora-ui.css";

const ADMIN_LINKS = [
  {
    to: "/admin",
    label: "Dashboard",
    description: "Business overview",
    icon: "dashboard",
    end: true,
  },
  {
    to: "/admin/users",
    label: "Users",
    description: "Manage user accounts",
    icon: "users",
  },
  {
    to: "/admin/services",
    label: "Services",
    description: "Manage treatments",
    icon: "services",
  },
  {
    to: "/admin/staff",
    label: "Staff",
    description: "Manage professionals",
    icon: "staff",
  },
  {
    to: "/admin/appointments",
    label: "Appointments",
    description: "Manage salon bookings",
    icon: "calendar",
  },
  {
    to: "/admin/scheduling",
    label: "Scheduling",
    description: "Hours and availability",
    icon: "clock",
  },
];

const ACCOUNT_LINK = {
  to: "/account",
  label: "Account settings",
  description: "Profile and security",
  icon: "settings",
};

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

  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
      <path d="M16 5a3.5 3.5 0 0 1 0 7M22 20v-2a5 5 0 0 0-4-4.9" />
    </>
  ),

  services: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="m8.2 8.2 13 13M8.2 15.8 21 3M12 12l2 2" />
    </>
  ),

  staff: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18M10 13v2h4v-2" />
    </>
  ),

  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
      <path d="m9 15 2 2 4-4" />
    </>
  ),

  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),

  settings: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    </>
  ),

  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),

  chevron: <path d="m9 18 6-6-6-6" />,
};

function AdminIcon({ name, className = "h-5 w-5" }) {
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

function AdminNavItem({ to, label, description, icon, end }) {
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
          "transition-colors motion-reduce:transition-none",
          "lg:min-h-[62px] lg:flex-row lg:justify-start",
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
            <AdminIcon name={icon} />
          </span>

          <span className="min-w-0 lg:flex-1">
            <span className="block break-words leading-5">{label}</span>

            <span
              className="
                mt-1 hidden text-[11px] font-normal
                leading-4 text-muted lg:block
              "
            >
              {description}
            </span>
          </span>

          <AdminIcon
            name="chevron"
            className="hidden h-4 w-4 shrink-0 text-muted/60 lg:block"
          />
        </>
      )}
    </NavLink>
  );
}

function AdminIdentity({ user }) {
  const name = user?.name?.trim() || "Administrator";

  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "A";

  return (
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
          justify-center rounded-full bg-brand
          font-display font-bold text-white
        "
      >
        {initials}
      </span>

      <div className="min-w-0 flex-1">
        <p title={name} className="truncate text-sm font-semibold text-ink">
          {name}
        </p>

        <p className="mt-1 text-xs text-muted">Administrator</p>
      </div>

      <AdminIcon name="shield" className="h-5 w-5 shrink-0 text-brand" />
    </div>
  );
}

function AdminSidebar({ user }) {
  return (
    <aside className="flex min-w-0 flex-col gap-5">
      {/* Workspace introduction */}
      <div className="flex flex-col gap-2">
        <p
          className="
            text-[11px] font-semibold uppercase
            tracking-eyebrow text-brand
          "
        >
          Blissora management
        </p>

        <p
          className="
            font-display text-[28px] font-extrabold
            leading-tight tracking-headline text-ink
          "
        >
          Admin workspace.
        </p>

        <p className="text-sm leading-6 text-muted">
          Manage your salon, professionals and customer experiences in one
          place.
        </p>
      </div>

      <AdminIdentity user={user} />

      {/* Management navigation */}
      <nav
        aria-label="Administrator workspace navigation"
        className="
          flex flex-col gap-3 rounded-card
          border border-line bg-surface p-2 shadow-soft
        "
      >
        <p
          className="
            hidden px-3 pt-2 text-[10px] font-semibold
            uppercase tracking-eyebrow text-muted lg:block
          "
        >
          Management
        </p>

        <div
          className="
            grid grid-cols-2 gap-1.5
            min-[480px]:grid-cols-3 lg:grid-cols-1
          "
        >
          {ADMIN_LINKS.map((link) => (
            <AdminNavItem key={link.to} {...link} />
          ))}
        </div>

        {/* Shared account settings */}
        <div className="border-t border-line pt-2">
          <AdminNavItem {...ACCOUNT_LINK} />
        </div>
      </nav>

      {/* Payment environment */}
      <div
        className="
          flex items-start gap-3 rounded-card
          border border-brand-accent/30 bg-brand-soft p-4
        "
      >
        <AdminIcon
          name="shield"
          className="mt-0.5 h-5 w-5 shrink-0 text-brand"
        />

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-xs font-semibold text-brand">Test environment</p>

          <p className="text-xs leading-5 text-muted">
            Payments operate in Razorpay Test Mode. Revenue figures represent
            verified test transactions, not actual business income.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default function AdminLayout() {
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
        href="#admin-main-content"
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

      {/* Admin workspace container */}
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
            lg:gap-8 xl:gap-10
          "
        >
          <AdminSidebar user={user} />

          {/* Nested administrative pages */}
          <main
            id="admin-main-content"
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
