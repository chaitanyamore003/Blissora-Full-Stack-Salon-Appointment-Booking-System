import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getRoleHome } from "../../routes/rolePaths";
import ThemeToggle from "../shared/ThemeToggle";

import "../../styles/topnav.css";

const PUBLIC_LINKS = [
  { to: "/services", label: "Treatments" },
  { to: "/staff", label: "Professionals" },
  { to: "/#how-it-works", label: "How it works" },
  { to: "/#project", label: "About project" },
];

const ACCOUNT_LINKS = [
  {
    to: "/account",
    label: "Account overview",
    icon: "grid",
    end: true,
  },
  {
    to: "/account/appointments",
    label: "My appointments",
    icon: "calendar",
    customerOnly: true,
  },
  {
    to: "/account/reviews",
    label: "My reviews",
    icon: "star",
    customerOnly: true,
  },
  {
    to: "/account/profile",
    label: "Personal details",
    icon: "user",
  },
  {
    to: "/account/password",
    label: "Password & security",
    icon: "lock",
  },
];

const WORKSPACE_LINKS = {
  STAFF: [
    {
      to: "/staff/dashboard",
      label: "Dashboard",
      icon: "grid",
      end: true,
    },
    {
      to: "/staff/appointments",
      label: "Assigned appointments",
      icon: "calendar",
    },
    {
      to: "/staff/reviews",
      label: "Customer reviews",
      icon: "star",
    },
  ],

  ADMIN: [
    {
      to: "/admin",
      label: "Dashboard",
      icon: "grid",
      end: true,
    },
    {
      to: "/admin/users",
      label: "Manage users",
      icon: "users",
    },
    {
      to: "/admin/services",
      label: "Manage treatments",
      icon: "scissors",
    },
    {
      to: "/admin/staff",
      label: "Manage professionals",
      icon: "workspace",
    },
    {
      to: "/admin/appointments",
      label: "Manage appointments",
      icon: "calendar",
    },
    {
      to: "/admin/scheduling",
      label: "Scheduling",
      icon: "clock",
    },
  ],
};

const ROLE_LABELS = {
  CUSTOMER: "Customer",
  STAFF: "Staff member",
  ADMIN: "Administrator",
};

// ============================================================
// NAVIGATION ICONS
// ============================================================

const ICONS = {
  arrow: <path d="M4.5 12h15m-6-6 6 6-6 6" />,

  menu: <path d="M4 8h16M4 16h16" />,

  close: <path d="m6 6 12 12M18 6 6 18" />,

  down: <path d="m6 9 6 6 6-6" />,

  chevron: <path d="m9 18 6-6-6-6" />,

  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    </>
  ),

  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
      <path d="M16 5a3.5 3.5 0 0 1 0 7M22 20v-2a5 5 0 0 0-4-4.9" />
    </>
  ),

  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </>
  ),

  grid: (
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
      <path d="M16 3v4M8 3v4M3 10h18M9 15h6" />
    </>
  ),

  star: (
    <path d="m12 3 2.8 5.7 6.3.9-4.55 4.45 1.07 6.3L12 17.4l-5.62 2.95 1.07-6.3L2.9 9.6l6.3-.9L12 3Z" />
  ),

  scissors: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="m8.2 8.2 13 13M8.2 15.8 21 3" />
    </>
  ),

  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),

  workspace: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18M10 13v2h4v-2" />
    </>
  ),

  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M13 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" />
    </>
  ),
};

function Icon({ name, size = 19, className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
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
// DYNAMIC ISLAND SCROLL ANIMATION
// ============================================================

function useDynamicIsland(enabled, headerRef) {
  const [island, setIsland] = useState(false);

  useLayoutEffect(() => {
    if (!enabled) {
      setIsland(false);
      return;
    }

    let frame = null;

    function update() {
      frame = null;

      const hero = document
        .getElementById("landing-hero-title")
        ?.closest("section");

      const headerBottom =
        headerRef.current?.getBoundingClientRect().bottom ?? 76;

      // Transform only after scrolling beyond the hero section.
      const next = hero
        ? hero.getBoundingClientRect().bottom <= headerBottom
        : window.scrollY > 120;

      setIsland((previous) => (previous === next ? previous : next));
    }

    function scheduleUpdate() {
      if (frame !== null) return;

      frame = window.requestAnimationFrame(update);
    }

    // Calculate the correct state before the first paint.
    update();

    window.addEventListener("scroll", scheduleUpdate, {
      passive: true,
    });

    window.addEventListener("resize", scheduleUpdate);

    // Recalculate when responsive content or fonts change hero height.
    const hero = document
      .getElementById("landing-hero-title")
      ?.closest("section");

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleUpdate)
        : null;

    if (hero) {
      observer?.observe(hero);
    }

    if (headerRef.current) {
      observer?.observe(headerRef.current);
    }

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);

      observer?.disconnect();

      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [enabled, headerRef]);

  return enabled && island;
}

// ============================================================
// NAVIGATION HELPERS
// ============================================================

function matchesPath(pathname, path) {
  return pathname === path || pathname.startsWith(`${path}/`);
}

function isStaffWorkspace(pathname) {
  return WORKSPACE_LINKS.STAFF.some(({ to }) => matchesPath(pathname, to));
}

function isNavigationActive(to, location) {
  const { pathname, hash } = location;

  if (to.startsWith("/#")) {
    return pathname === "/" && hash === to.slice(1);
  }

  if (to === "/staff") {
    return matchesPath(pathname, "/staff") && !isStaffWorkspace(pathname);
  }

  return matchesPath(pathname, to);
}

// ============================================================
// BRAND AND ACCOUNT IDENTITY
// ============================================================

function NavigationBrand({ onNavigate }) {
  return (
    <Link
      to="/"
      className="bn-brand"
      aria-label="Blissora home"
      onClick={onNavigate}
    >
      <span className="bn-brand-mark">
        <img
          src={`${import.meta.env.BASE_URL || "/"}BlissoraLogo.png`}
          alt=""
          width={34}
          height={34}
        />
      </span>

      <span className="bn-wordmark">
        blissora<span>.</span>
      </span>
    </Link>
  );
}

function Avatar({ name, large = false }) {
  const initials = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <span
      className={`bn-avatar ${large ? "bn-avatar-large" : ""}`}
      aria-hidden="true"
    >
      {initials || <Icon name="user" size={19} />}
    </span>
  );
}

function AccountIdentity({ user }) {
  return (
    <div className="bn-identity">
      <Avatar name={user.name} large />

      <div className="bn-identity-copy">
        <strong>{user.name || "My account"}</strong>

        {user.email && <span title={user.email}>{user.email}</span>}

        <small>{ROLE_LABELS[user.role] || "Member"}</small>
      </div>
    </div>
  );
}

// ============================================================
// NAVIGATION LINKS
// ============================================================

function PublicLinks({ location, onNavigate }) {
  return PUBLIC_LINKS.map(({ to, label }) => {
    const active = isNavigationActive(to, location);

    return (
      <Link
        key={to}
        to={to}
        onClick={onNavigate}
        className={`bn-nav-link ${active ? "bn-nav-active" : ""}`}
        aria-current={
          active ? (location.pathname === to ? "page" : "location") : undefined
        }
      >
        <span>{label}</span>

        <Icon name="chevron" size={16} className="bn-mobile-arrow" />
      </Link>
    );
  });
}

function MenuLinks({ links, onNavigate }) {
  return (
    <div className="bn-menu-links">
      {links.map(({ to, label, icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `bn-menu-link ${isActive ? "bn-menu-active" : ""}`
          }
        >
          <Icon name={icon} size={18} />

          <span>{label}</span>

          <Icon name="chevron" size={14} className="bn-menu-chevron" />
        </NavLink>
      ))}
    </div>
  );
}

function MenuSection({ title, links, onNavigate }) {
  if (!links?.length) return null;

  return (
    <nav className="bn-menu-section" aria-label={title}>
      <p className="bn-menu-label">{title}</p>

      <MenuLinks links={links} onNavigate={onNavigate} />
    </nav>
  );
}

function AccountSections({ user, onNavigate, onLogout }) {
  const accountLinks = ACCOUNT_LINKS.filter(
    (link) => !link.customerOnly || user.role === "CUSTOMER",
  );

  return (
    <>
      {WORKSPACE_LINKS[user.role] && (
        <MenuSection
          title={
            user.role === "ADMIN"
              ? "Administrator workspace"
              : "Staff workspace"
          }
          links={WORKSPACE_LINKS[user.role]}
          onNavigate={onNavigate}
        />
      )}

      <MenuSection
        title={user.role === "CUSTOMER" ? "Your account" : "Account settings"}
        links={accountLinks}
        onNavigate={onNavigate}
      />

      <div className="bn-menu-section">
        <button type="button" className="bn-logout" onClick={onLogout}>
          <Icon name="logout" size={19} />
          Log out
        </button>
      </div>
    </>
  );
}

// ============================================================
// AUTHENTICATION ACTIONS
// ============================================================

function GuestActions({ onNavigate }) {
  return (
    <div className="bn-guest-actions">
      <NavLink to="/login" onClick={onNavigate} className="bn-btn bn-btn-ghost">
        Sign in
      </NavLink>

      <Link
        to="/register"
        onClick={onNavigate}
        className="bn-btn bn-btn-primary"
      >
        Get started
        <Icon name="arrow" size={16} />
      </Link>
    </div>
  );
}

function UserAction({ user, onNavigate }) {
  const workspaceUser = user.role === "ADMIN" || user.role === "STAFF";

  return (
    <Link
      to={workspaceUser ? getRoleHome(user.role) : "/booking"}
      className="bn-btn bn-btn-primary"
      onClick={onNavigate}
    >
      {workspaceUser ? "Workspace" : "Book now"}

      <Icon name={workspaceUser ? "workspace" : "arrow"} size={17} />
    </Link>
  );
}

// ============================================================
// TOP NAVIGATION
// ============================================================

export default function TopNav() {
  const { user, loading, logout } = useAuth();

  const location = useLocation();

  const headerRef = useRef(null);
  const accountRef = useRef(null);

  const accountButtonRef = useRef(null);
  const mobileButtonRef = useRef(null);

  const [menuState, setMenuState] = useState(null);

  const accountMenuId = useId();
  const mobileMenuId = useId();

  const isLanding = location.pathname === "/";

  const island = useDynamicIsland(isLanding, headerRef);

  const sessionKey = user ? `${user.role}:${user.id}` : "guest";

  const openMenu =
    menuState?.locationKey === location.key &&
    menuState?.sessionKey === sessionKey
      ? menuState.type
      : null;

  const accountOpen = openMenu === "account" && Boolean(user);

  const mobileOpen = openMenu === "mobile";

  const restoringSession = loading && !user;

  function closeMenu() {
    setMenuState(null);
  }

  function toggleMenu(type) {
    setMenuState(
      openMenu === type
        ? null
        : {
            type,
            locationKey: location.key,
            sessionKey,
          },
    );
  }

  function handleLogout() {
    closeMenu();
    void logout();
  }

  function handleKeyDown(event) {
    if (event.key !== "Escape" || !openMenu) return;

    event.preventDefault();

    closeMenu();

    if (accountOpen) {
      accountButtonRef.current?.focus();
    } else {
      mobileButtonRef.current?.focus();
    }
  }

  // Close menus when the route or authenticated account changes.
  useEffect(() => {
    setMenuState(null);
  }, [location.key, sessionKey]);

  // Handle landing-page anchor navigation.
  useEffect(() => {
    if (!isLanding || !location.hash) return;

    const id = location.hash.slice(1);

    if (
      !["features", "how-it-works", "project", "categories", "faq"].includes(id)
    ) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      document.getElementById(id)?.scrollIntoView({
        block: "start",
        behavior: reducedMotion ? "instant" : "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isLanding, location.hash, location.key]);

  // Close open menus when clicking or focusing outside.
  useEffect(() => {
    if (!openMenu) return;

    function handleOutside(event) {
      const container =
        openMenu === "account" ? accountRef.current : headerRef.current;

      if (!container?.contains(event.target)) {
        setMenuState(null);
      }
    }

    document.addEventListener("pointerdown", handleOutside);

    document.addEventListener("focusin", handleOutside);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);

      document.removeEventListener("focusin", handleOutside);
    };
  }, [openMenu]);

  // Reset menus when switching between desktop and mobile.
  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1100px)");

    const handleResize = () => setMenuState(null);

    breakpoint.addEventListener("change", handleResize);

    return () => {
      breakpoint.removeEventListener("change", handleResize);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className="bn-shell"
      data-island={island ? "true" : "false"}
      onKeyDown={handleKeyDown}
    >
      {/* Stable-height wrapper for dynamic island animation */}

      <div className="bn-bar">
        <div className="bn-inner">
          {/* ================================================== */}
          {/* BRAND */}
          {/* ================================================== */}

          <NavigationBrand onNavigate={closeMenu} />

          {/* ================================================== */}
          {/* DESKTOP NAVIGATION */}
          {/* ================================================== */}

          <nav className="bn-desktop-nav" aria-label="Main navigation">
            <PublicLinks location={location} onNavigate={closeMenu} />
          </nav>

          {/* ================================================== */}
          {/* DESKTOP CONTROLS */}
          {/* ================================================== */}

          <div className="bn-desktop-actions">
            {/* Theme toggle — available for every user */}

            <ThemeToggle />

            {restoringSession ? (
              <span
                className="bn-loading"
                role="status"
                aria-label="Restoring session"
              />
            ) : user ? (
              <>
                <UserAction user={user} onNavigate={closeMenu} />

                {/* Account dropdown */}

                <div className="bn-account" ref={accountRef}>
                  <button
                    type="button"
                    ref={accountButtonRef}
                    className="bn-account-trigger"
                    aria-label={`Account menu for ${user.name || "user"}`}
                    aria-expanded={accountOpen}
                    aria-controls={accountMenuId}
                    onClick={() => toggleMenu("account")}
                  >
                    <Avatar name={user.name} />

                    <Icon
                      name="down"
                      size={15}
                      className={accountOpen ? "bn-chevron-open" : ""}
                    />
                  </button>

                  <div
                    className="bn-panel bn-account-panel"
                    id={accountMenuId}
                    hidden={!accountOpen}
                  >
                    <AccountIdentity user={user} />

                    <AccountSections
                      user={user}
                      onNavigate={closeMenu}
                      onLogout={handleLogout}
                    />
                  </div>
                </div>
              </>
            ) : (
              <GuestActions onNavigate={closeMenu} />
            )}
          </div>

          {/* ================================================== */}
          {/* MOBILE CONTROLS */}
          {/* ================================================== */}

          <div className="bn-mobile-actions">
            {/* Theme toggle — always visible on mobile */}

            <ThemeToggle />

            {user ? (
              <Link
                to="/account"
                aria-label="My account"
                className="bn-mobile-account"
                onClick={closeMenu}
              >
                <Avatar name={user.name} />
              </Link>
            ) : restoringSession ? (
              <span
                className="bn-loading"
                role="status"
                aria-label="Restoring session"
              />
            ) : (
              <Link
                className="bn-mobile-signin"
                to="/login"
                onClick={closeMenu}
              >
                Sign in
              </Link>
            )}

            {/* Mobile menu toggle */}

            <button
              type="button"
              ref={mobileButtonRef}
              className="bn-menu-toggle"
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls={mobileMenuId}
              onClick={() => toggleMenu("mobile")}
            >
              <Icon name={mobileOpen ? "close" : "menu"} size={23} />
            </button>
          </div>
        </div>

        {/* ==================================================== */}
        {/* MOBILE MENU PANEL */}
        {/* ==================================================== */}

        <div
          id={mobileMenuId}
          className="bn-panel bn-mobile-panel"
          hidden={!mobileOpen}
        >
          {user && <AccountIdentity user={user} />}

          {/* Public navigation */}

          <nav className="bn-menu-section" aria-label="Mobile navigation">
            <p className="bn-menu-label">Explore Blissora</p>

            <div className="bn-mobile-links">
              <PublicLinks location={location} onNavigate={closeMenu} />
            </div>
          </nav>

          {/* Primary action */}

          <div className="bn-mobile-cta">
            {user ? (
              <UserAction user={user} onNavigate={closeMenu} />
            ) : !restoringSession ? (
              <Link
                to="/booking"
                className="bn-btn bn-btn-primary"
                onClick={closeMenu}
              >
                Book an appointment
                <Icon name="arrow" size={18} />
              </Link>
            ) : null}
          </div>

          {/* Account and authentication navigation */}

          {user ? (
            <AccountSections
              user={user}
              onNavigate={closeMenu}
              onLogout={handleLogout}
            />
          ) : restoringSession ? (
            <p className="bn-session-message">Restoring your session…</p>
          ) : (
            <div className="bn-menu-section">
              <GuestActions onNavigate={closeMenu} />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
