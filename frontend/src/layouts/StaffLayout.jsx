import { useId, useState } from "react";

import { NavLink, Outlet, useLocation, matchPath } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import TopNav from "../components/layout/TopNav";
import BrandIcon from "../components/brand/BrandIcon";

import "../styles/blissora-ui.css";

// ============================================================
// STAFF WORKSPACE NAVIGATION
// ============================================================

const WORKSPACE_LINKS = [
  {
    to: "/staff/dashboard",
    label: "Dashboard",
    description: "Your workspace overview",
    icon: "grid",
    end: true,
  },
  {
    to: "/staff/appointments",
    label: "Appointments",
    description: "Manage assigned bookings",
    icon: "calendar",
  },
  {
    to: "/staff/reviews",
    label: "Reviews",
    description: "View customer feedback",
    icon: "heart",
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
    (name || "Staff member")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "S"
  );
}

function getActiveSection(pathname) {
  return (
    WORKSPACE_LINKS.find((link) =>
      matchPath(
        {
          path: link.to,
          end: link.end ?? false,
        },
        pathname,
      ),
    ) || WORKSPACE_LINKS[0]
  );
}

// ============================================================
// STAFF AVATAR
// ============================================================

function StaffAvatar({ name, compact = false }) {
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
// STAFF IDENTITY
// ============================================================

function StaffIdentity({ user }) {
  const name = user?.name?.trim() || "Staff member";

  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <StaffAvatar name={name} />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p title={name} className="truncate text-sm font-bold text-ink">
            {name}
          </p>

          <p className="text-xs text-muted">Staff member</p>
        </div>
      </div>

      {user?.email && (
        <p title={user.email} className="truncate text-xs text-muted">
          {user.email}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-line pt-3">
        <BrandIcon name="scissors" size={16} className="text-brand-text" />

        <span className="text-[11px] font-semibold text-brand-text">
          Salon professional
        </span>
      </div>
    </div>
  );
}

// ============================================================
// WORKSPACE NAVIGATION ITEM
// ============================================================

function WorkspaceNavItem({ to, label, description, icon, end, onNavigate }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `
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
        `
      }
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
              shrink-0 transition-transform duration-200
              motion-reduce:transition-none
              motion-reduce:transform-none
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
// STAFF NAVIGATION
// ============================================================

function StaffNavigation({ onNavigate }) {
  return (
    <nav
      aria-label="Staff workspace navigation"
      className="flex min-w-0 flex-col gap-4"
    >
      {/* Workspace links */}

      <div className="flex min-w-0 flex-col gap-2">
        <p
          className="
            px-3 text-[10px] font-bold uppercase
            tracking-[0.14em] text-muted
          "
        >
          Workspace
        </p>

        <div className="grid min-w-0 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
          {WORKSPACE_LINKS.map((link) => (
            <WorkspaceNavItem key={link.to} {...link} onNavigate={onNavigate} />
          ))}
        </div>
      </div>

      {/* Account preferences */}

      <div className="flex min-w-0 flex-col gap-2 border-t border-line pt-4">
        <p
          className="
            px-3 text-[10px] font-bold uppercase
            tracking-[0.14em] text-muted
          "
        >
          Preferences
        </p>

        <WorkspaceNavItem {...ACCOUNT_LINK} onNavigate={onNavigate} />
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
          BLISSORA PROFESSIONAL
        </span>
      </div>

      <p
        className="
          font-display text-[26px]
          font-extrabold leading-tight
          tracking-headline text-ink
        "
      >
        Staff workspace
        <span className="text-brand">.</span>
      </p>

      <p className="text-xs leading-6 text-muted">
        Manage your appointments, customer feedback and professional account.
      </p>
    </div>
  );
}

// ============================================================
// WORKSPACE INFORMATION
// ============================================================

function WorkspaceInformation() {
  return (
    <aside
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-surface p-4
      "
    >
      {/* Appointment timezone */}

      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-lg bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="clock" size={19} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-xs font-bold text-ink">Appointment timezone</p>

          <p className="text-xs leading-5 text-muted">
            All appointment times are displayed in Indian Standard Time (IST).
          </p>

          <span
            className="
              self-start rounded-full
              bg-secondary px-2.5 py-1
              text-[10px] font-semibold text-muted
            "
          >
            UTC +5:30
          </span>
        </div>
      </div>

      {/* Staff responsibilities */}

      <div className="flex min-w-0 items-start gap-3 border-t border-line pt-4">
        <span
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-lg bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="calendar" size={19} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-xs font-bold text-ink">Appointment management</p>

          <p className="text-xs leading-5 text-muted">
            Keep your assigned appointments up to date by recording completed
            visits and no-shows.
          </p>
        </div>
      </div>
    </aside>
  );
}

// ============================================================
// DESKTOP STAFF SIDEBAR
// ============================================================

function StaffSidebar({ user }) {
  return (
    <aside
      aria-label="Staff sidebar"
      className="
        hidden min-w-0 lg:sticky lg:top-24
        lg:flex lg:max-h-[calc(100dvh-7rem)]
        lg:flex-col lg:gap-5
        lg:overflow-y-auto
        lg:overscroll-contain
        lg:pr-1 lg:pb-2
        [scrollbar-width:thin]
      "
    >
      {/* Workspace heading */}

      <WorkspaceIntroduction />

      {/* Professional identity and navigation */}

      <div
        className="
          flex min-w-0 shrink-0 flex-col gap-5
          rounded-panel border border-line
          bg-surface p-3 shadow-card
        "
      >
        <StaffIdentity user={user} />

        <StaffNavigation />
      </div>

      {/* Workspace guidance */}

      <WorkspaceInformation />
    </aside>
  );
}

// ============================================================
// MOBILE STAFF NAVIGATION
// ============================================================

function MobileStaffNavigation({ user, pathname }) {
  const menuId = useId();

  const [open, setOpen] = useState(false);

  const activeSection = getActiveSection(pathname);

  const name = user?.name?.trim() || "Staff member";

  function closeMenu() {
    setOpen(false);
  }

  return (
    <aside
      aria-label="Mobile staff workspace"
      className="flex min-w-0 flex-col gap-4 lg:hidden"
    >
      {/* Compact professional identity */}

      <div
        className="
          flex min-w-0 items-center gap-3
          rounded-card border border-line
          bg-surface p-4 shadow-card
        "
      >
        <StaffAvatar name={name} compact />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.12em] text-brand-text
            "
          >
            STAFF WORKSPACE
          </span>

          <p title={name} className="truncate text-sm font-bold text-ink">
            {name}
          </p>
        </div>

        <span
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft text-brand-text
          "
        >
          <BrandIcon name="scissors" size={20} />
        </span>
      </div>

      {/* Collapsible workspace menu */}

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
          onClick={() => setOpen((previous) => !previous)}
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
          {/* Currently selected workspace section */}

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

              <span className="break-words text-sm font-bold text-ink">
                {activeSection.label}
              </span>
            </span>
          </span>

          {/* Expand / collapse indicator */}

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

        {/* Expanded workspace navigation */}

        <div id={menuId} hidden={!open}>
          <div className="flex min-w-0 flex-col gap-4 border-t border-line p-3">
            <StaffNavigation onNavigate={closeMenu} />

            <WorkspaceInformation />
          </div>
        </div>
      </div>
    </aside>
  );
}

// ============================================================
// WORKSPACE FOOTER
// ============================================================

function StaffWorkspaceFooter() {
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

        <span className="text-xs text-muted">· Staff workspace</span>
      </div>

      <span
        className="
          inline-flex items-center gap-1.5
          text-[11px] font-medium text-muted
        "
      >
        <BrandIcon name="clock" size={14} />
        All appointment times in IST
      </span>
    </footer>
  );
}

// ============================================================
// MAIN STAFF LAYOUT
// ============================================================

export default function StaffLayout() {
  const { user } = useAuth();
  const location = useLocation();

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
        href="#staff-main-content"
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

      {/* Staff workspace */}

      <div
        className="
          mx-auto w-full max-w-[1600px] flex-1
          px-4 py-6
          sm:px-6 sm:py-8
          lg:px-8 lg:py-10
          xl:px-10
        "
      >
        <div
          className="
            grid min-w-0 items-start gap-6
            lg:grid-cols-[248px_minmax(0,1fr)]
            lg:gap-7
            xl:grid-cols-[264px_minmax(0,1fr)]
            xl:gap-9
          "
        >
          {/* Desktop sidebar */}

          <StaffSidebar user={user} />

          {/* Mobile and tablet navigation */}

          <MobileStaffNavigation
            key={location.pathname}
            user={user}
            pathname={location.pathname}
          />

          {/* Nested staff pages */}

          <div className="min-w-0">
            <main
              id="staff-main-content"
              tabIndex={-1}
              className="min-w-0 scroll-mt-28"
            >
              <Outlet />
            </main>

            <StaffWorkspaceFooter />
          </div>
        </div>
      </div>
    </div>
  );
}
