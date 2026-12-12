import { useId, useState } from "react";

import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  matchPath,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getRoleHome } from "../routes/rolePaths";

import TopNav from "../components/layout/TopNav";
import BrandIcon from "../components/brand/BrandIcon";

import "../styles/blissora-ui.css";

// ============================================================
// ACCOUNT NAVIGATION
// ============================================================

const OVERVIEW_TAB = {
  to: "/account",
  label: "Overview",
  description: "Your account at a glance",
  icon: "grid",
  end: true,
};

const CUSTOMER_TABS = [
  {
    to: "/account/appointments",
    label: "My appointments",
    description: "View and manage bookings",
    icon: "calendar",
  },
  {
    to: "/account/reviews",
    label: "My reviews",
    description: "Manage your feedback",
    icon: "heart",
  },
];

const SETTINGS_TABS = [
  {
    to: "/account/profile",
    label: "Profile",
    description: "Personal information",
    icon: "user",
  },
  {
    to: "/account/password",
    label: "Password",
    description: "Password and security",
    icon: "lock",
  },
];

const ROLE_CONFIG = {
  CUSTOMER: {
    label: "Customer account",
    workspace: null,
  },

  STAFF: {
    label: "Staff account",
    workspace: "Staff dashboard",
  },

  ADMIN: {
    label: "Administrator account",
    workspace: "Admin workspace",
  },
};

const DEFAULT_ROLE_CONFIG = {
  label: "Your account",
  workspace: null,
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

function getRoleConfig(role) {
  return Object.hasOwn(ROLE_CONFIG, role)
    ? ROLE_CONFIG[role]
    : DEFAULT_ROLE_CONFIG;
}

function getAccountTabs(role) {
  return [
    OVERVIEW_TAB,

    ...(role === "CUSTOMER" ? CUSTOMER_TABS : []),

    ...SETTINGS_TABS,
  ];
}

function getActiveSection(pathname, role) {
  return (
    getAccountTabs(role).find((tab) =>
      matchPath(
        {
          path: tab.to,
          end: tab.end ?? false,
        },
        pathname,
      ),
    ) || OVERVIEW_TAB
  );
}

function getInitials(name) {
  return (
    (name || "Blissora member")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "B"
  );
}

// ============================================================
// ACCOUNT AVATAR
// ============================================================

function AccountAvatar({ name, compact = false }) {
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
// ACCOUNT IDENTITY
// ============================================================

function AccountIdentity({ user }) {
  const name = user?.name?.trim() || "Blissora member";

  const roleConfig = getRoleConfig(user?.role);

  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-line
        bg-canvas p-4
      "
    >
      {/* Account information */}

      <div className="flex min-w-0 items-center gap-3">
        <AccountAvatar name={name} />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p title={name} className="truncate text-sm font-bold text-ink">
            {name}
          </p>

          <p className="text-xs leading-5 text-muted">{roleConfig.label}</p>
        </div>
      </div>

      {/* Account email */}

      {user?.email && (
        <div className="flex min-w-0 items-center gap-2">
          <BrandIcon name="mail" size={15} className="text-muted" />

          <p title={user.email} className="min-w-0 truncate text-xs text-muted">
            {user.email}
          </p>
        </div>
      )}

      {/* Account role */}

      <div className="flex items-center gap-2 border-t border-line pt-3">
        <BrandIcon name="shield" size={16} className="text-brand-text" />

        <span className="text-[11px] font-semibold text-brand-text">
          Personal account
        </span>
      </div>
    </div>
  );
}

// ============================================================
// ACCOUNT NAVIGATION ITEM
// ============================================================

function AccountNavItem({ to, label, description, icon, end, onNavigate }) {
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

          {/* Navigation text */}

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

          {/* Navigation arrow */}

          <BrandIcon
            name="chevron"
            size={15}
            className={`
              shrink-0
              transition-transform duration-200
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
// NAVIGATION GROUP
// ============================================================

function NavigationGroup({ title, tabs, separated = false, onNavigate }) {
  return (
    <div
      className={`
        flex min-w-0 flex-col gap-2

        ${separated ? "border-t border-line pt-4" : ""}
      `}
    >
      <p
        className="
          px-3 text-[10px] font-bold uppercase
          tracking-[0.14em] text-muted
        "
      >
        {title}
      </p>

      <div className="grid min-w-0 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
        {tabs.map((tab) => (
          <AccountNavItem key={tab.to} {...tab} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  );
}

// ============================================================
// ROLE-AWARE ACCOUNT NAVIGATION
// ============================================================

function AccountNavigation({ role, onNavigate }) {
  const isCustomer = role === "CUSTOMER";

  return (
    <nav aria-label="Account sections" className="flex min-w-0 flex-col gap-4">
      {/* Overview and customer account pages */}

      <NavigationGroup
        title="My account"
        tabs={[OVERVIEW_TAB, ...(isCustomer ? CUSTOMER_TABS : [])]}
        onNavigate={onNavigate}
      />

      {/* Shared account settings */}

      <NavigationGroup
        title="Preferences"
        tabs={SETTINGS_TABS}
        separated
        onNavigate={onNavigate}
      />
    </nav>
  );
}

// ============================================================
// ACCOUNT INTRODUCTION
// ============================================================

function AccountIntroduction({ role }) {
  const isCustomer = role === "CUSTOMER";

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
          {isCustomer ? "YOUR PERSONAL SPACE" : "ACCOUNT SETTINGS"}
        </span>
      </div>

      <p
        className="
          font-display text-[28px]
          font-extrabold leading-tight
          tracking-headline text-ink
        "
      >
        Your account
        <span className="text-brand">.</span>
      </p>

      <p className="text-xs leading-6 text-muted">
        {isCustomer
          ? "Manage your appointments, reviews and personal information."
          : "Manage your personal information and account security."}
      </p>
    </div>
  );
}

// ============================================================
// PROFESSIONAL WORKSPACE SHORTCUT
// ============================================================

function WorkspaceShortcut({ role, onNavigate }) {
  const roleConfig = getRoleConfig(role);

  if (!roleConfig.workspace) {
    return null;
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p
        className="
          px-1 text-[10px] font-bold uppercase
          tracking-[0.14em] text-muted
        "
      >
        PROFESSIONAL WORKSPACE
      </p>

      <Link
        to={getRoleHome(role)}
        onClick={onNavigate}
        className={`
          ${FOCUS}
          group flex min-w-0 items-center gap-3
          rounded-card border border-line
          bg-surface p-4 shadow-card
          transition-colors duration-200
          hover:border-brand hover:bg-brand-soft
          motion-reduce:transition-none
        `}
      >
        {/* Workspace icon */}

        <span
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft
            text-brand-text
            transition-colors duration-200
            group-hover:bg-brand
            group-hover:text-brand-on
            motion-reduce:transition-none
          "
        >
          <BrandIcon
            name={role === "ADMIN" ? "shield" : "scissors"}
            size={21}
          />
        </span>

        {/* Workspace information */}

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm font-bold text-ink">
            {roleConfig.workspace}
          </span>

          <span className="text-[11px] leading-5 text-muted">
            Return to your workspace
          </span>
        </span>

        <BrandIcon
          name="diagonal"
          size={17}
          className="
            shrink-0 text-brand-text
            transition-transform duration-200
            group-hover:-translate-y-0.5
            group-hover:translate-x-0.5
            motion-reduce:transition-none
            motion-reduce:transform-none
          "
        />
      </Link>
    </div>
  );
}

// ============================================================
// ACCOUNT SECURITY NOTICE
// ============================================================

function AccountSecurityNotice() {
  return (
    <aside
      className="
        flex min-w-0 items-start gap-3
        rounded-card border border-line
        bg-surface p-4
      "
    >
      <span
        className="
          flex h-9 w-9 shrink-0
          items-center justify-center
          rounded-lg bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name="shield" size={20} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-xs font-bold text-ink">Account security</p>

        <p className="text-xs leading-5 text-muted">
          Keep your personal information up to date and protect your account
          with a strong, unique password.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// CUSTOMER BOOKING SHORTCUT
// ============================================================

function CustomerBookingShortcut({ onNavigate }) {
  return (
    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-card border border-brand/20
        bg-brand-soft p-4
      "
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-brand text-brand-on
          "
        >
          <BrandIcon name="sparkle" size={21} />
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-sm font-bold text-ink">A little time for you.</p>

          <p className="text-xs leading-5 text-muted">
            Discover treatments and book your next salon appointment.
          </p>
        </div>
      </div>

      <Link
        to="/booking"
        onClick={onNavigate}
        className={`
          ${FOCUS}
          inline-flex min-h-[40px] w-full
          items-center justify-center gap-2
          rounded-xl bg-brand px-4 py-2.5
          text-xs font-semibold !text-brand-on
          transition-colors duration-200
          hover:bg-brand-hover
          motion-reduce:transition-none
        `}
      >
        Book appointment
        <BrandIcon name="arrow" size={16} />
      </Link>
    </div>
  );
}

// ============================================================
// DESKTOP ACCOUNT SIDEBAR
// ============================================================

function AccountSidebar({ user }) {
  const role = user?.role;

  return (
    <aside
      aria-label="Account sidebar"
      className="
        hidden min-w-0
        lg:sticky lg:top-24
        lg:flex lg:max-h-[calc(100dvh-7rem)]
        lg:flex-col lg:gap-5
        lg:overflow-y-auto
        lg:overscroll-contain
        lg:pr-1 lg:pb-2
        [scrollbar-width:thin]
      "
    >
      {/* Account heading */}

      <div className="shrink-0">
        <AccountIntroduction role={role} />
      </div>

      {/* Account identity and navigation */}

      <div
        className="
          flex min-w-0 shrink-0 flex-col gap-5
          rounded-panel border border-line
          bg-surface p-3 shadow-card
        "
      >
        <AccountIdentity user={user} />

        <AccountNavigation role={role} />
      </div>

      {/* Role-specific shortcuts */}

      <div className="flex min-w-0 shrink-0 flex-col gap-4">
        {role === "CUSTOMER" ? (
          <CustomerBookingShortcut />
        ) : (
          <WorkspaceShortcut role={role} />
        )}

        <AccountSecurityNotice />
      </div>
    </aside>
  );
}

// ============================================================
// MOBILE ACCOUNT NAVIGATION
// ============================================================

function MobileAccountNavigation({ user, pathname }) {
  const menuId = useId();

  const [open, setOpen] = useState(false);

  const role = user?.role;

  const name = user?.name?.trim() || "Blissora member";

  const roleConfig = getRoleConfig(role);

  const activeSection = getActiveSection(pathname, role);

  function closeMenu() {
    setOpen(false);
  }

  return (
    <aside
      aria-label="Mobile account navigation"
      className="flex min-w-0 flex-col gap-4 lg:hidden"
    >
      {/* Compact account identity */}

      <div
        className="
          flex min-w-0 items-center gap-3
          rounded-card border border-line
          bg-surface p-4 shadow-card
        "
      >
        <AccountAvatar name={name} compact />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.12em] text-brand-text
            "
          >
            {roleConfig.label}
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
          <BrandIcon name="shield" size={20} />
        </span>
      </div>

      {/* Collapsible account menu */}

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
          {/* Active account section */}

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

          {/* Expand/collapse control */}

          <span
            className="
              flex shrink-0 items-center
              gap-2 text-muted
            "
          >
            <span className="hidden text-xs font-medium min-[380px]:block">
              {open ? "Close menu" : "Account menu"}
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

        {/* Expanded account navigation */}

        <div id={menuId} hidden={!open}>
          <div className="flex min-w-0 flex-col gap-4 border-t border-line p-3">
            <AccountNavigation role={role} onNavigate={closeMenu} />

            {role === "CUSTOMER" ? (
              <CustomerBookingShortcut onNavigate={closeMenu} />
            ) : (
              <WorkspaceShortcut role={role} onNavigate={closeMenu} />
            )}

            <AccountSecurityNotice />
          </div>
        </div>
      </div>
    </aside>
  );
}

// ============================================================
// ACCOUNT FOOTER
// ============================================================

function AccountWorkspaceFooter() {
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

        <span className="text-xs text-muted">· Your account</span>
      </div>

      <span
        className="
          inline-flex items-center gap-1.5
          text-[11px] font-medium text-muted
        "
      >
        <BrandIcon name="lock" size={14} />
        Account settings and preferences
      </span>
    </footer>
  );
}

// ============================================================
// MAIN ACCOUNT LAYOUT
// ============================================================

export default function AccountLayout() {
  const { user } = useAuth();

  const location = useLocation();

  return (
    <div
      className="
        bl-shell bl-account-shell
        flex min-h-screen flex-col
        bg-canvas font-sans text-ink antialiased
        supports-[height:100dvh]:min-h-dvh
      "
    >
      {/* Accessibility: skip navigation */}

      <a
        href="#main-content"
        className="
          sr-only
          focus:not-sr-only focus:fixed
          focus:left-4 focus:top-4
          focus:z-[100] focus:rounded-xl
          focus:bg-brand focus:px-5 focus:py-3
          focus:text-sm focus:font-semibold
          focus:!text-brand-on
          focus:outline focus:outline-2
          focus:outline-offset-4
          focus:outline-brand
        "
      >
        Skip to main content
      </a>

      {/* Shared application navbar */}

      <TopNav />

      {/* Account workspace */}

      <div
        className="
          mx-auto w-full max-w-[1440px] flex-1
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
            lg:gap-8
            xl:grid-cols-[264px_minmax(0,1fr)]
            xl:gap-10
          "
        >
          {/* Desktop sidebar */}

          <AccountSidebar user={user} />

          {/* Mobile and tablet navigation */}

          <MobileAccountNavigation
            key={`${user?.role}:${location.pathname}`}
            user={user}
            pathname={location.pathname}
          />

          {/* Nested account pages */}

          <div className="min-w-0">
            <main
              id="main-content"
              tabIndex={-1}
              className="
                bl-account-content
                min-w-0 scroll-mt-28
              "
            >
              <div className="w-full max-w-4xl">
                <Outlet />
              </div>
            </main>

            <AccountWorkspaceFooter />
          </div>
        </div>
      </div>
    </div>
  );
}
