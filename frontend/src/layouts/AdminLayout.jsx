import { useId, useState } from "react";

import { NavLink, Outlet, useLocation, matchPath } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import TopNav from "../components/layout/TopNav";
import BrandIcon from "../components/brand/BrandIcon";

import "../styles/blissora-ui.css";

// ============================================================
// ADMIN NAVIGATION
// ============================================================

const ADMIN_LINKS = [
  {
    to: "/admin",
    label: "Dashboard",
    description: "Business overview",
    icon: "grid",
    end: true,
  },
  {
    to: "/admin/users",
    label: "Users",
    description: "Manage user accounts",
    icon: "user",
  },
  {
    to: "/admin/services",
    label: "Services",
    description: "Manage treatments",
    icon: "scissors",
  },
  {
    to: "/admin/staff",
    label: "Staff",
    description: "Manage professionals",
    icon: "user",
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
  icon: "shield",
};

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

// ============================================================
// HELPERS
// ============================================================

function getInitials(name) {
  return (
    (name || "Administrator")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "A"
  );
}

function getActiveSection(pathname) {
  return (
    ADMIN_LINKS.find((link) =>
      matchPath(
        {
          path: link.to,
          end: link.end ?? false,
        },
        pathname,
      ),
    ) || ADMIN_LINKS[0]
  );
}

// ============================================================
// ADMIN AVATAR
// ============================================================

function AdminAvatar({ name, compact = false }) {
  return (
    <span
      aria-hidden="true"
      className={`
        flex shrink-0 items-center justify-center
        bg-brand font-display font-extrabold
        tracking-tight text-brand-on
        ${
          compact
            ? "h-10 w-10 rounded-xl text-sm"
            : "h-12 w-12 rounded-xl text-lg"
        }
      `}
    >
      {getInitials(name)}
    </span>
  );
}

// ============================================================
// ADMIN IDENTITY
// ============================================================

function AdminIdentity({ user }) {
  const name = user?.name?.trim() || "Administrator";

  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <AdminAvatar name={name} />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p title={name} className="truncate text-sm font-bold text-ink">
            {name}
          </p>

          <p className="text-xs text-muted">Administrator</p>
        </div>
      </div>

      {user?.email && (
        <p title={user.email} className="truncate text-xs text-muted">
          {user.email}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-line pt-3">
        <BrandIcon name="shield" size={16} className="text-success" />

        <span className="text-[11px] font-semibold text-success">
          Administrator access
        </span>
      </div>
    </div>
  );
}

// ============================================================
// ADMIN NAVIGATION ITEM
// ============================================================

function AdminNavItem({ to, label, description, icon, end, onNavigate }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) => `
        ${FOCUS}
        group relative flex min-w-0
        items-center gap-3
        rounded-xl border px-3 py-3
        text-left transition-colors duration-200
        motion-reduce:transition-none

        ${
          isActive
            ? `
              border-brand/20
              bg-brand-soft !text-brand-text
            `
            : `
              border-transparent
              !text-muted
              hover:border-line
              hover:bg-secondary
              hover:!text-ink
            `
        }
      `}
    >
      {({ isActive }) => (
        <>
          {/* Active route indicator */}
          {isActive && (
            <span
              aria-hidden="true"
              className="
                absolute bottom-3 left-0 top-3
                w-[3px] rounded-r-full bg-brand
              "
            />
          )}

          {/* Navigation icon */}
          <span
            className={`
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-[10px]
              transition-colors duration-200
              motion-reduce:transition-none

              ${
                isActive
                  ? "bg-brand text-brand-on"
                  : `
                    bg-secondary text-muted
                    group-hover:bg-brand-soft
                    group-hover:text-brand-text
                  `
              }
            `}
          >
            <BrandIcon name={icon} size={20} />
          </span>

          {/* Navigation label */}
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span
              className={`
                break-words text-sm
                font-semibold leading-5

                ${isActive ? "text-brand-text" : "text-ink"}
              `}
            >
              {label}
            </span>

            <span className="text-[11px] leading-4 text-muted">
              {description}
            </span>
          </span>

          <BrandIcon
            name="chevron"
            size={15}
            className={`
              shrink-0
              transition-transform duration-200
              motion-reduce:transition-none

              ${
                isActive
                  ? "text-brand-text"
                  : "text-muted group-hover:translate-x-0.5"
              }
            `}
          />
        </>
      )}
    </NavLink>
  );
}

// ============================================================
// MANAGEMENT NAVIGATION
// ============================================================

function AdminNavigation({ onNavigate }) {
  return (
    <nav
      aria-label="Administrator workspace navigation"
      className="flex min-w-0 flex-col gap-4"
    >
      {/* Management links */}
      <div className="flex min-w-0 flex-col gap-2">
        <p
          className="
            px-3 text-[10px] font-bold uppercase
            tracking-[0.14em] text-muted
          "
        >
          Management
        </p>

        <div className="grid min-w-0 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
          {ADMIN_LINKS.map((link) => (
            <AdminNavItem key={link.to} {...link} onNavigate={onNavigate} />
          ))}
        </div>
      </div>

      {/* Shared account settings */}
      <div className="flex min-w-0 flex-col gap-2 border-t border-line pt-4">
        <p
          className="
            px-3 text-[10px] font-bold uppercase
            tracking-[0.14em] text-muted
          "
        >
          Preferences
        </p>

        <AdminNavItem {...ACCOUNT_LINK} onNavigate={onNavigate} />
      </div>
    </nav>
  );
}

// ============================================================
// WORKSPACE INTRODUCTION
// ============================================================

function WorkspaceIntroduction() {
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" />

        <span
          className="
            text-[10px] font-bold uppercase
            tracking-[0.14em] text-brand-text
          "
        >
          BLISSORA MANAGEMENT
        </span>
      </div>

      <p
        className="
          font-display text-[26px]
          font-extrabold leading-tight
          tracking-headline text-ink
        "
      >
        Admin workspace
        <span className="text-brand">.</span>
      </p>

      <p className="text-xs leading-6 text-muted">
        Manage your salon, professional team and customer experiences.
      </p>
    </div>
  );
}

// ============================================================
// TEST ENVIRONMENT NOTICE
// ============================================================

function TestEnvironmentNotice() {
  return (
    <div
      className="
        flex min-w-0 flex-col gap-3
        rounded-card border border-warning/20
        bg-warning-soft p-4
      "
    >
      <div className="flex items-center gap-3">
        <span
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-lg bg-surface text-warning
          "
        >
          <BrandIcon name="shield" size={19} />
        </span>

        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs font-bold text-warning">Test environment</p>

          <span className="text-[11px] text-muted">Razorpay sandbox</span>
        </div>
      </div>

      <p className="text-xs leading-5 text-muted">
        Payment transactions and revenue figures are for demonstration purposes
        only. No actual business income is generated.
      </p>
    </div>
  );
}

// ============================================================
// DESKTOP SIDEBAR
// ============================================================

function AdminSidebar({ user }) {
  return (
    <aside
      aria-label="Administrator sidebar"
      className="
        hidden min-w-0
        lg:sticky lg:top-24
        lg:flex lg:max-h-[calc(100dvh-7rem)]
        lg:flex-col lg:gap-5
        lg:overflow-y-auto
        lg:overscroll-contain
        lg:pr-2 lg:pb-3
        [scrollbar-width:thin]
        [scrollbar-color:var(--theme-border)_transparent]
      "
    >
      {/* Workspace heading */}
      <WorkspaceIntroduction />

      {/* Sidebar panel */}
      <div
        className="
          flex min-w-0 flex-col gap-5
          rounded-panel border border-line
          bg-surface p-3 shadow-card
          xl:p-4
        "
      >
        <AdminIdentity user={user} />

        <AdminNavigation />
      </div>

      {/* Payment environment */}
      <TestEnvironmentNotice />
    </aside>
  );
}

// ============================================================
// MOBILE ADMIN NAVIGATION
// ============================================================

function MobileAdminNavigation({ user }) {
  const location = useLocation();
  const menuId = useId();

  const [openLocationKey, setOpenLocationKey] = useState(null);

  const open = openLocationKey === location.key;

  const activeSection = getActiveSection(location.pathname);

  const name = user?.name?.trim() || "Administrator";

  function toggleMenu() {
    setOpenLocationKey(open ? null : location.key);
  }

  function closeMenu() {
    setOpenLocationKey(null);
  }

  return (
    <aside
      aria-label="Mobile administrator workspace"
      className="flex min-w-0 flex-col gap-4 lg:hidden"
    >
      {/* Compact administrator identity */}
      <div
        className="
          flex min-w-0 items-center gap-3
          rounded-card border border-line
          bg-surface p-4 shadow-card
        "
      >
        <AdminAvatar name={name} compact />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.12em] text-brand-text
            "
          >
            ADMIN WORKSPACE
          </span>

          <p className="truncate text-sm font-bold text-ink">{name}</p>
        </div>

        <span
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="shield" size={20} />
        </span>
      </div>

      {/* Collapsible workspace navigation */}
      <div
        className="
          min-w-0 overflow-hidden
          rounded-card border border-line
          bg-surface shadow-card
        "
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={toggleMenu}
          className={`
            ${FOCUS}
            flex w-full min-w-0 items-center
            justify-between gap-3 p-4
            text-left transition-colors duration-200
            hover:bg-secondary
            focus-visible:ring-inset
            motion-reduce:transition-none
          `}
        >
          <span className="flex min-w-0 items-center gap-3">
            <span
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl bg-brand text-brand-on
              "
            >
              <BrandIcon name={activeSection.icon} size={21} />
            </span>

            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-[11px] text-muted">Current section</span>

              <span className="text-sm font-bold text-ink">
                {activeSection.label}
              </span>
            </span>
          </span>

          <span
            className="
              flex shrink-0 items-center
              gap-2 text-muted
            "
          >
            <span className="hidden text-xs font-medium min-[380px]:block">
              {open ? "Close menu" : "Workspace menu"}
            </span>

            <span
              className={`
                flex h-8 w-8 items-center
                justify-center rounded-full
                border border-line bg-canvas
                transition-transform duration-200
                motion-reduce:transition-none

                ${open ? "rotate-180" : ""}
              `}
            >
              <BrandIcon name="down" size={17} />
            </span>
          </span>
        </button>

        <div id={menuId} hidden={!open}>
          <div
            className="
              flex min-w-0 flex-col gap-4
              border-t border-line p-3
            "
          >
            <AdminNavigation onNavigate={closeMenu} />

            <TestEnvironmentNotice />
          </div>
        </div>
      </div>
    </aside>
  );
}

// ============================================================
// WORKSPACE FOOTER
// ============================================================

function AdminWorkspaceFooter() {
  return (
    <footer
      className="
        mt-8 flex min-w-0 flex-wrap
        items-center justify-between gap-3
        border-t border-line py-5
      "
    >
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" />

        <span className="text-xs font-semibold text-ink">Blissora</span>

        <span className="text-xs text-muted">· Admin workspace</span>
      </div>

      <span
        className="
          inline-flex items-center gap-1.5
          text-[11px] font-medium text-muted
        "
      >
        <BrandIcon name="shield" size={14} />
        Demonstration environment
      </span>
    </footer>
  );
}

// ============================================================
// MAIN ADMIN LAYOUT
// ============================================================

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
      {/* Accessibility: skip navigation */}
      <a
        href="#admin-main-content"
        className="
          sr-only
          focus:not-sr-only focus:fixed
          focus:left-4 focus:top-4
          focus:z-[100] focus:rounded-xl
          focus:bg-brand focus:px-5 focus:py-3
          focus:text-sm focus:font-semibold
          focus:!text-brand-on
        "
      >
        Skip to main content
      </a>

      {/* Shared application navbar */}
      <TopNav />

      {/* Administrator workspace */}
      <div
        className="
          mx-auto w-full max-w-none flex-1
          px-4 py-6
          sm:px-6 sm:py-8
          lg:px-8 lg:py-10
          xl:px-10
          2xl:px-12
        "
      >
        <div
          className="
            grid min-w-0 items-start gap-6
            lg:grid-cols-[300px_minmax(0,1fr)]
            lg:gap-8
            xl:grid-cols-[340px_minmax(0,1fr)]
            xl:gap-10
          "
        >
          {/* Desktop navigation */}
          <AdminSidebar user={user} />

          {/* Mobile and tablet navigation */}
          <MobileAdminNavigation user={user} />

          {/* Administrative pages */}
          <div className="min-w-0">
            <main
              id="admin-main-content"
              tabIndex={-1}
              className="w-full min-w-0 scroll-mt-28"
            >
              <Outlet />
            </main>

            <AdminWorkspaceFooter />
          </div>
        </div>
      </div>
    </div>
  );
}
