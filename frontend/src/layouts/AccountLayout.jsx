import { Link, NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getRoleHome } from "../routes/rolePaths";

import TopNav from "../components/layout/TopNav";

import "../styles/blissora-ui.css";

// Account navigation
const OVERVIEW_TAB = {
  to: "/account",
  label: "Overview",
  description: "Your account at a glance",
  icon: "overview",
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
    icon: "star",
  },
];

const SETTINGS_TABS = [
  {
    to: "/account/profile",
    label: "Profile",
    description: "Personal information",
    icon: "profile",
  },
  {
    to: "/account/password",
    label: "Password",
    description: "Password and security",
    icon: "password",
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

const FOCUS_CLASSES = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
`;

// Account icons
function AccountIcon({ name, className = "h-5 w-5" }) {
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
      {name === "overview" && (
        <>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </>
      )}

      {name === "calendar" && (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
          <path d="m9 15 2 2 4-4" />
        </>
      )}

      {name === "star" && (
        <path d="m12 3 2.8 5.7 6.3.9-4.55 4.45 1.07 6.3L12 17.4l-5.62 2.95 1.07-6.3L2.9 9.6l6.3-.9L12 3Z" />
      )}

      {name === "profile" && (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20v-1a5.5 5.5 0 0 1 5.5-5.5h4a5.5 5.5 0 0 1 5.5 5.5v1" />
        </>
      )}

      {name === "password" && (
        <>
          <rect x="5" y="10" width="14" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.5v2" />
        </>
      )}

      {name === "chevron" && <path d="m9 18 6-6-6-6" />}

      {name === "workspace" && (
        <>
          <rect x="3" y="7" width="18" height="14" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M3 13h18M10 13v2h4v-2" />
        </>
      )}

      {name === "external" && <path d="M7 17 17 7M7 7h10v10" />}

      {name === "shield" && (
        <>
          <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
          <path d="m9 12 2 2 4-4" />
        </>
      )}
    </svg>
  );
}

// Individual navigation item
function AccountNavItem({ to, label, description, icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          FOCUS_CLASSES,

          "group flex min-w-0 flex-col",
          "items-center justify-center gap-2",
          "rounded-xl border px-2 py-3",
          "text-center text-xs font-semibold",
          "transition-colors duration-200",
          "motion-reduce:transition-none",

          // Desktop navigation
          "lg:min-h-[68px] lg:flex-row",
          "lg:justify-start lg:gap-3",
          "lg:px-3 lg:text-left lg:text-sm",

          isActive
            ? "border-brand-accent/60 bg-brand-soft !text-brand"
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
              "transition-colors duration-200",
              "motion-reduce:transition-none",

              isActive
                ? "bg-brand text-white"
                : "bg-canvas text-muted group-hover:text-brand",
            ].join(" ")}
          >
            <AccountIcon name={icon} />
          </span>

          <span className="min-w-0 lg:flex-1">
            <span className="block break-words leading-5">{label}</span>

            <span
              className="
                mt-1 hidden text-[11px]
                font-normal leading-4 text-muted
                lg:block
              "
            >
              {description}
            </span>
          </span>

          <AccountIcon
            name="chevron"
            className={[
              "hidden h-4 w-4 shrink-0 lg:block",
              isActive ? "text-brand" : "text-muted/50",
            ].join(" ")}
          />
        </>
      )}
    </NavLink>
  );
}

// Shared account sidebar
function AccountSidebar({ user }) {
  const role = user?.role;
  const isCustomer = role === "CUSTOMER";

  const roleConfig = Object.hasOwn(ROLE_CONFIG, role)
    ? ROLE_CONFIG[role]
    : { label: "Your account", workspace: null };

  const tabs = [
    OVERVIEW_TAB,
    ...(isCustomer ? CUSTOMER_TABS : []),
    ...SETTINGS_TABS,
  ];

  const name = user?.name?.trim() || "Blissora member";

  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "B";

  return (
    <aside className="min-w-0">
      {/* Account heading */}
      <div className="mb-6 flex flex-col gap-2">
        <p
          className="
            text-[11px] font-semibold uppercase
            tracking-eyebrow text-brand
          "
        >
          {isCustomer ? "Your personal space" : "Account settings"}
        </p>

        <p
          className="
            font-display text-[30px]
            font-extrabold leading-tight
            tracking-headline text-ink
          "
        >
          Your account.
        </p>

        <p className="text-sm leading-6 text-muted">
          {isCustomer
            ? "Manage your appointments, reviews and personal information."
            : "Manage your personal information and account security."}
        </p>
      </div>

      {/* Account identity */}
      <div
        className="
          mb-4 flex items-center gap-3
          rounded-card border border-line
          bg-surface p-4
        "
      >
        <div
          aria-hidden="true"
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-full bg-brand-soft
            font-display text-base
            font-bold text-brand
          "
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <p title={name} className="truncate text-sm font-semibold text-ink">
            {name}
          </p>

          <p className="mt-1 text-xs text-muted">{roleConfig.label}</p>
        </div>

        <AccountIcon name="shield" className="h-5 w-5 shrink-0 text-brand" />
      </div>

      {/* Role-aware account navigation */}
      <nav
        aria-label="Account sections"
        className={[
          "grid grid-cols-3 gap-1.5",
          "rounded-card border border-line",
          "bg-surface p-2 shadow-soft",
          isCustomer ? "sm:grid-cols-5" : "",
          "lg:grid-cols-1",
        ].join(" ")}
      >
        {tabs.map((tab) => (
          <AccountNavItem key={tab.to} {...tab} />
        ))}
      </nav>

      {/* Staff and administrator workspace navigation */}
      {roleConfig.workspace && (
        <div className="mt-5 border-t border-line pt-5">
          <p
            className="
              mb-3 px-1 text-[10px]
              font-semibold uppercase
              tracking-eyebrow text-muted
            "
          >
            Professional workspace
          </p>

          <Link
            to={getRoleHome(role)}
            className={`
              ${FOCUS_CLASSES}
              group flex items-center gap-3
              rounded-card border border-line
              bg-surface p-3
              transition-colors duration-200
              hover:border-brand-accent
              hover:bg-brand-soft
              motion-reduce:transition-none
            `}
          >
            <span
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl bg-brand-soft text-brand
              "
            >
              <AccountIcon name="workspace" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">
                {roleConfig.workspace}
              </span>

              <span className="mt-1 block text-xs text-muted">
                Return to your workspace
              </span>
            </span>

            <AccountIcon
              name="external"
              className="h-4 w-4 shrink-0 text-brand"
            />
          </Link>
        </div>
      )}

      {/* Account security information */}
      <div
        className="
          mt-6 hidden items-start gap-3
          border-t border-line px-1 pt-6
          lg:flex
        "
      >
        <AccountIcon
          name="shield"
          className="mt-0.5 h-4 w-4 shrink-0 text-brand"
        />

        <div>
          <p className="text-xs font-semibold text-ink">Account security</p>

          <p className="mt-1 text-xs leading-5 text-muted">
            Keep your personal information up to date and use a strong password.
          </p>
        </div>
      </div>
    </aside>
  );
}

// Account layout
export default function AccountLayout() {
  const { user } = useAuth();

  return (
    <div
      className="
        bl-shell bl-account-shell
        flex min-h-screen flex-col
        bg-canvas font-sans text-ink antialiased
        supports-[height:100dvh]:min-h-dvh
      "
    >
      {/* Accessibility */}
      <a
        href="#main-content"
        className="
          sr-only focus:not-sr-only
          focus:fixed focus:left-4 focus:top-4
          focus:z-[100] focus:rounded-lg
          focus:bg-brand focus:px-5 focus:py-3
          focus:text-sm focus:font-semibold
          focus:text-white focus:outline
          focus:outline-2 focus:outline-offset-4
          focus:outline-brand
        "
      >
        Skip to main content
      </a>

      <TopNav />

      {/* Shared account workspace */}
      <div
        className="
          mx-auto w-full max-w-content flex-1
          px-4 py-6
          sm:px-6 sm:py-10
          lg:px-10 lg:py-12
        "
      >
        <div
          className="
            grid min-w-0 items-start gap-8
            lg:grid-cols-[17rem_minmax(0,1fr)]
            lg:gap-12 xl:gap-16
          "
        >
          <AccountSidebar user={user} />

          {/* Nested account page */}
          <main
            id="main-content"
            tabIndex={-1}
            className="
              bl-account-content min-w-0
              scroll-mt-24
            "
          >
            <div className="w-full max-w-4xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
