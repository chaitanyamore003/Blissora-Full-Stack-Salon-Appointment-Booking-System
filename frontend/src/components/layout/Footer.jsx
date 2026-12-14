import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { getRoleHome } from "../../routes/rolePaths";

const EXPLORE_LINKS = [
  { label: "Home", to: "/" },
  { label: "Treatments", to: "/services" },
  { label: "Professionals", to: "/staff" },
  { label: "How it works", to: "/#how-it-works" },
];

const PROJECT_LINKS = [
  { label: "About Blissora", to: "/#project" },
  { label: "Application features", to: "/#features" },
  { label: "Frequently asked questions", to: "/#faq" },
];

const SOCIAL_LINKS = [
  {
    label: "GitHub",
    href: "https://github.com/chaitanyamore003",
    icon: "github",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/chaitanya-more-472203244/",
    icon: "linkedin",
  },
  {
    label: "Project repository",
    href: "https://github.com/chaitanyamore003/Blissora",
    icon: "code",
  },
];

const DEVELOPER_URL = "https://www.linkedin.com/in/chaitanya-more-472203244/";

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-[#ff0049]
  focus-visible:ring-offset-4
  focus-visible:ring-offset-[#111111]
`;

const LINK_CLASSES = `
  ${FOCUS}
  inline-flex min-h-9 items-center gap-2
  rounded-sm text-sm leading-6 text-white/70
  transition-colors duration-200
  hover:!text-white
  motion-reduce:transition-none
`;

function FooterIcon({ name, size = 18, className = "" }) {
  const icons = {
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,

    external: <path d="M7 17 17 7M7 7h10v10" />,

    up: <path d="M12 19V5m-6 6 6-6 6 6" />,

    code: (
      <>
        <path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16" />
      </>
    ),

    github: (
      <path
        d="
          M9 19c-4.3 1.4-4.3-2.5-6-3
          m12 6v-3.9a3.4 3.4 0 0 0-.9-2.6
          c3-.3 6.2-1.5 6.2-6.8
          A5.3 5.3 0 0 0 19 5
          a5 5 0 0 0-.1-3.7
          S17.7 1 15 2.7
          a13.4 13.4 0 0 0-7 0
          C5.3 1 4.1 1.3 4.1 1.3
          A5 5 0 0 0 4 5
          a5.3 5.3 0 0 0-1.4 3.7
          c0 5.3 3.2 6.5 6.2 6.8
          a3.4 3.4 0 0 0-.9 2.6V22
        "
      />
    ),

    linkedin: (
      <>
        <rect x="3" y="8" width="4" height="13" rx="1" />
        <circle cx="5" cy="4" r="2" />
        <path d="M11 21V8h4v2c1-2 6-3 6 3v8h-4v-7c0-3-3-3-3 0v7Z" />
      </>
    ),

    monitor: (
      <>
        <rect x="3" y="3" width="18" height="13" rx="2" />
        <path d="M12 16v5M8 21h8" />
      </>
    ),

    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      {icons[name]}
    </svg>
  );
}

// ============================================================
// FOOTER NAVIGATION
// ============================================================

function FooterLinks({ title, links }) {
  return (
    <nav aria-label={title} className="flex min-w-0 flex-col gap-4">
      <h2
        className="
          !font-sans !text-xs !font-bold
          !tracking-[0.12em] uppercase !text-white
        "
      >
        {title}
      </h2>

      <ul className="flex flex-col gap-1">
        {links.map(({ label, to }) => (
          <li key={to}>
            <Link to={to} className={LINK_CLASSES}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ============================================================
// SOCIAL LINKS
// ============================================================

function SocialLinks() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {SOCIAL_LINKS.map(({ label, href, icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label} (opens in a new tab)`}
          title={label}
          className={`
            ${FOCUS}
            flex h-11 w-11 items-center justify-center
            rounded-full border border-white/15
            bg-white/[0.04] !text-white
            transition-colors duration-200
            hover:border-[#ff0049]
            hover:bg-[#ff0049] hover:!text-black
            motion-reduce:transition-none
          `}
        >
          <FooterIcon name={icon} size={19} />
        </a>
      ))}
    </div>
  );
}

// ============================================================
// APPEARANCE SETTINGS
// ============================================================

function AppearanceSelector() {
  const { preference, setTheme } = useTheme();

  return (
    <label
      className="
        flex min-h-10 items-center gap-3
        rounded-xl border border-white/15
        bg-white/[0.04] px-3
      "
    >
      <FooterIcon name="monitor" size={17} className="text-white/60" />

      <span className="sr-only">Appearance preference</span>

      <select
        value={preference}
        onChange={(event) => setTheme(event.target.value)}
        className={`
          ${FOCUS}
          cursor-pointer rounded-md border-0
          bg-transparent py-2 text-xs
          font-medium !text-white
          [color-scheme:dark]
        `}
      >
        <option value="system" className="bg-[#191919]">
          System theme
        </option>

        <option value="light" className="bg-[#191919]">
          Light mode
        </option>

        <option value="dark" className="bg-[#191919]">
          Dark mode
        </option>
      </select>
    </label>
  );
}

// ============================================================
// MAIN FOOTER
// ============================================================

export default function Footer() {
  const { user, loading } = useAuth();

  const isWorkspaceUser = user?.role === "ADMIN" || user?.role === "STAFF";

  const accountLinks = user
    ? [
        {
          label: "My account",
          to: "/account",
        },
        ...(user.role === "CUSTOMER"
          ? [
              {
                label: "My appointments",
                to: "/account/appointments",
              },
              {
                label: "My reviews",
                to: "/account/reviews",
              },
            ]
          : isWorkspaceUser
            ? [
                {
                  label: "My workspace",
                  to: getRoleHome(user.role),
                },
              ]
            : []),
        {
          label: "Personal details",
          to: "/account/profile",
        },
        {
          label: "Password & security",
          to: "/account/password",
        },
      ]
    : [
        { label: "Sign in", to: "/login" },
        { label: "Create an account", to: "/register" },
        { label: "Book appointment", to: "/booking" },
      ];

  const primaryAction = isWorkspaceUser
    ? {
        to: getRoleHome(user.role),
        label: "Open workspace",
      }
    : {
        to: "/booking",
        label: "Book an appointment",
      };

  function scrollToTop() {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  }

  return (
    <footer
      className="
        relative border-t border-white/10
        bg-[#111111] font-sans !text-white
        dark:bg-[#161616]
      "
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* ================================================== */}
        {/* MAIN FOOTER */}
        {/* ================================================== */}

        <div
          className="
            grid grid-cols-2 gap-x-6 gap-y-10
            py-12 sm:py-16
            lg:grid-cols-12 lg:gap-8
          "
        >
          {/* Brand introduction */}

          <div className="col-span-2 flex flex-col items-start gap-6 lg:col-span-5">
            <Link
              to="/"
              aria-label="Blissora home"
              className={`
                ${FOCUS}
                inline-flex items-center gap-2.5
                rounded-lg !text-white
              `}
            >
              <img
                src={`${import.meta.env.BASE_URL || "/"}BlissoraLogo.png`}
                alt=""
                width={38}
                height={38}
                loading="lazy"
                className="
                  h-[38px] w-[38px] rounded-full
                  bg-white object-contain
                "
              />

              <span
                className="
                  text-[30px] font-extrabold
                  leading-none tracking-[-0.075em]
                "
              >
                blissora<span className="text-[#ff0049]">.</span>
              </span>
            </Link>

            <div className="flex flex-col gap-3">
              <p
                className="
                  !text-3xl !font-extrabold
                  !leading-[1.15] !tracking-[-0.045em]
                  sm:!text-4xl
                "
              >
                Make time
                <br />
                for yourself<span className="text-[#ff0049]">.</span>
              </p>

              <p className="max-w-[330px] text-sm leading-7 text-white/65">
                A connected salon booking experience designed to make beauty,
                wellness and self-care simpler.
              </p>
            </div>

            <Link
              to={primaryAction.to}
              className={`
                ${FOCUS}
                inline-flex min-h-11 items-center gap-3
                rounded-full bg-[#ff0049] px-5 py-3
                text-sm font-bold !text-black
                transition-colors hover:bg-[#ff2865]
                motion-reduce:transition-none
              `}
            >
              {primaryAction.label}
              <FooterIcon name="arrow" size={17} />
            </Link>

            <SocialLinks />
          </div>

          {/* Public navigation */}

          <div className="lg:col-span-2">
            <FooterLinks title="Explore" links={EXPLORE_LINKS} />
          </div>

          {/* Project navigation */}

          <div className="lg:col-span-3">
            <FooterLinks title="The project" links={PROJECT_LINKS} />

            <a
              href="https://github.com/chaitanyamore003/Blissora"
              target="_blank"
              rel="noopener noreferrer"
              className={`${LINK_CLASSES} mt-1`}
            >
              Source code
              <FooterIcon name="external" size={14} />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>

          {/* Account navigation */}

          <div className="lg:col-span-2">
            {loading && !user ? (
              <p role="status" className="text-xs text-white/60">
                Restoring session…
              </p>
            ) : (
              <FooterLinks title="Your account" links={accountLinks} />
            )}
          </div>
        </div>

        {/* ================================================== */}
        {/* PROJECT DISCLOSURE */}
        {/* ================================================== */}

        <div
          className="
            flex flex-col gap-5 border-y border-white/10
            py-6 sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <div className="flex items-start gap-3">
            <span
              className="
                flex h-10 w-10 shrink-0 items-center
                justify-center rounded-xl
                bg-white/[0.06] text-[#ff91b0]
              "
            >
              <FooterIcon name="code" size={21} />
            </span>

            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-white">
                Built as a full-stack portfolio project.
              </p>

              <p className="text-xs leading-5 text-white/55">
                React · Node.js · Express · TiDB Cloud
              </p>
            </div>
          </div>

          <div
            className="
              inline-flex items-center gap-2
              self-start rounded-full
              border border-white/15 px-4 py-2.5
              text-xs font-medium text-white/70
              sm:self-auto
            "
          >
            <FooterIcon name="lock" size={15} className="text-[#ff91b0]" />
            Razorpay Test Mode · No real charges
          </div>
        </div>

        {/* ================================================== */}
        {/* COPYRIGHT AND APPEARANCE */}
        {/* ================================================== */}

        <div
          className="
            flex flex-col gap-5 py-6
            lg:flex-row lg:items-center lg:justify-between
          "
        >
          <div className="flex flex-col gap-1.5 text-xs leading-6 text-white/60">
            <p>© {new Date().getFullYear()} Blissora. All rights reserved.</p>

            <p>
              Designed and developed by{" "}
              <a
                href={DEVELOPER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`
                  ${FOCUS}
                  rounded-sm font-semibold !text-white
                  underline-offset-4
                  hover:!text-[#ff91b0] hover:underline
                `}
              >
                Chaitanya More
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <AppearanceSelector />

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              title="Back to top"
              className={`
                ${FOCUS}
                flex h-10 w-10 items-center justify-center
                rounded-full border border-white/15
                bg-white/[0.04] text-white
                transition-colors hover:border-[#ff0049]
                hover:bg-[#ff0049] hover:text-black
                motion-reduce:transition-none
              `}
            >
              <FooterIcon name="up" size={19} />
            </button>
          </div>
        </div>
      </div>

      {/* Brand signature */}

      <div className="h-1 w-full bg-[#ff0049]" />
    </footer>
  );
}
