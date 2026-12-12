import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getRoleHome } from "../../routes/rolePaths";

import Card from "../../components/shared/Card";
import BrandIcon from "../../components/brand/BrandIcon";

// ============================================================
// ROLE CONFIGURATION
// ============================================================

const ROLE_CONTENT = {
  CUSTOMER: {
    label: "Customer",
    description:
      "Manage your appointments, share your experiences and plan your next salon visit.",
    actionLabel: "Book appointment",
    actionTo: "/booking",
    icon: "sparkle",
  },

  STAFF: {
    label: "Staff",
    description:
      "Manage your personal information and continue to your professional workspace.",
    actionLabel: "Open staff workspace",
    actionTo: getRoleHome("STAFF"),
    icon: "scissors",
  },

  ADMIN: {
    label: "Administrator",
    description:
      "Manage your personal information and continue to salon administration.",
    actionLabel: "Open admin workspace",
    actionTo: getRoleHome("ADMIN"),
    icon: "shield",
  },
};

const DEFAULT_CONTENT = {
  label: "Account",
  description: "Manage your personal details and account security.",
  icon: "user",
};

// ============================================================
// ACCOUNT ACTIONS
// ============================================================

const CUSTOMER_ACTIONS = [
  {
    to: "/account/appointments",
    icon: "calendar",
    title: "My appointments",
    description: "View your bookings, reschedule visits and download invoices.",
    action: "Manage appointments",
  },
  {
    to: "/account/reviews",
    icon: "heart",
    title: "My reviews",
    description: "View, edit and manage feedback from your salon visits.",
    action: "Manage reviews",
  },
];

const ACCOUNT_ACTIONS = [
  {
    to: "/account/profile",
    icon: "user",
    title: "Personal details",
    description: "Keep your name and phone number up to date.",
    action: "Edit profile",
  },
  {
    to: "/account/password",
    icon: "lock",
    title: "Password & security",
    description: "Manage the password you use to access your account.",
    action: "Change password",
  },
];

// ============================================================
// STYLES
// ============================================================

const CARD = `
  flex min-w-0 flex-col gap-5
  rounded-panel border border-line
  bg-surface p-5 text-ink
  shadow-card sm:p-6
`;

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

const PRIMARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[46px]
  items-center justify-center gap-2.5
  rounded-xl border border-transparent
  bg-brand px-5 py-3
  text-sm font-semibold !text-brand-on
  transition-colors duration-200
  hover:bg-brand-hover
  motion-reduce:transition-none
`;

const SECONDARY_LINK = `
  ${FOCUS}
  inline-flex min-h-[44px]
  items-center justify-center gap-2
  rounded-xl border border-line
  bg-surface px-4 py-2.5
  text-sm font-semibold !text-ink
  transition-colors duration-200
  hover:border-brand hover:bg-brand-soft
  hover:!text-brand-text
  motion-reduce:transition-none
`;

// ============================================================
// HELPERS
// ============================================================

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
// PAGE HEADER
// ============================================================

function PageHeader({ firstName, content }) {
  return (
    <header className="flex min-w-0 flex-col gap-3">
      <span
        className="
          text-[11px] font-bold uppercase
          tracking-eyebrow text-brand-text
        "
      >
        YOUR ACCOUNT OVERVIEW
      </span>

      <h1
        id="account-overview-title"
        className="
          break-words font-display
          !text-3xl !font-extrabold
          !leading-tight !tracking-headline
          !text-ink sm:!text-4xl
        "
      >
        {firstName ? `Hello, ${firstName}` : "Account overview"}

        <span className="text-brand">.</span>
      </h1>

      <p className="max-w-xl text-sm leading-7 text-muted">
        {content.description}
      </p>
    </header>
  );
}

// ============================================================
// DECORATIVE WELCOME GRAPHIC
// ============================================================

function WelcomeGraphic() {
  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none absolute
        -bottom-20 -right-16
        h-72 w-72 select-none
        sm:-bottom-24 sm:-right-8
        sm:h-80 sm:w-80
      "
    >
      <svg viewBox="0 0 320 320" fill="none" className="h-full w-full">
        <circle
          cx="160"
          cy="160"
          r="145"
          stroke="#FF0049"
          strokeOpacity=".18"
        />

        <circle
          cx="160"
          cy="160"
          r="115"
          stroke="#FF0049"
          strokeOpacity=".25"
        />

        <circle cx="160" cy="160" r="85" stroke="#FF0049" strokeOpacity=".4" />

        <circle cx="160" cy="160" r="55" stroke="#FF0049" strokeOpacity=".65" />

        <ellipse
          cx="160"
          cy="160"
          rx="72"
          ry="145"
          transform="rotate(35 160 160)"
          stroke="#FF0049"
          strokeOpacity=".5"
        />

        <ellipse
          cx="160"
          cy="160"
          rx="72"
          ry="145"
          transform="rotate(-35 160 160)"
          stroke="#FF0049"
          strokeOpacity=".35"
        />

        <path
          d="
            M160 111
            C160 145 175 160 209 160
            C175 160 160 175 160 209
            C160 175 145 160 111 160
            C145 160 160 145 160 111Z
          "
          fill="#FF0049"
        />

        <circle cx="78" cy="62" r="4" fill="#FF0049" />

        <circle cx="252" cy="106" r="3" fill="#FFFFFF" fillOpacity=".75" />

        <circle cx="81" cy="226" r="3" fill="#FF0049" />
      </svg>
    </div>
  );
}

// ============================================================
// ROLE-AWARE WELCOME BANNER
// ============================================================

function WelcomeBanner({ role, content }) {
  const isCustomer = role === "CUSTOMER";

  return (
    <section
      className="
        relative isolate min-w-0 overflow-hidden
        rounded-panel border border-neutral-800
        bg-[#111111] p-6 text-white
        sm:p-8
      "
    >
      <WelcomeGraphic />

      <div className="relative z-10 flex max-w-lg flex-col gap-5">
        {/* Banner label */}

        <div
          className="
            flex items-center gap-2
            text-[10px] font-bold uppercase
            tracking-[0.16em] text-neutral-400
          "
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" />

          {isCustomer ? "BEAUTY MADE SIMPLE" : "BLISSORA WORKSPACE"}
        </div>

        {/* Welcome heading */}

        <div className="flex flex-col gap-3">
          <h2
            className="
              font-display !text-[30px]
              !font-extrabold !leading-tight
              !tracking-headline !text-white
              sm:!text-[38px]
            "
          >
            {isCustomer ? "Make time for yourself" : "Your workspace awaits"}

            <span className="text-brand">.</span>
          </h2>

          <p className="max-w-sm text-sm leading-7 !text-neutral-300">
            {isCustomer
              ? "Discover your next favourite treatment and enjoy a salon experience designed around you."
              : "Access your dedicated workspace to continue managing your professional responsibilities."}
          </p>
        </div>

        {/* Primary action */}

        {content.actionTo && (
          <Link
            to={content.actionTo}
            className={`
              ${PRIMARY_LINK}
              self-start
              !ring-offset-[#111111]
            `}
          >
            <BrandIcon name={content.icon} size={18} />

            {content.actionLabel}

            <BrandIcon name="arrow" size={17} />
          </Link>
        )}
      </div>
    </section>
  );
}

// ============================================================
// ACCOUNT ACTION CARD
// ============================================================

function AccountAction({ to, icon, title, description, action }) {
  return (
    <Link
      to={to}
      className={`
        ${CARD}
        ${FOCUS}
        group transition-colors duration-200
        hover:border-brand
        hover:bg-brand-soft/30
        motion-reduce:transition-none
      `}
    >
      {/* Action icon */}

      <div className="flex items-start justify-between gap-3">
        <span
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-brand-soft
            text-brand-text
            transition-colors duration-200
            group-hover:bg-brand
            group-hover:text-brand-on
            motion-reduce:transition-none
          "
        >
          <BrandIcon name={icon} size={23} />
        </span>

        <span
          className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-full border border-line
            bg-canvas text-muted
            transition-colors duration-200
            group-hover:border-brand
            group-hover:text-brand-text
            motion-reduce:transition-none
          "
        >
          <BrandIcon name="diagonal" size={16} />
        </span>
      </div>

      {/* Action information */}

      <div className="flex min-w-0 flex-col gap-2">
        <h3
          className="
            break-words font-display
            !text-base !font-extrabold
            !tracking-tight !text-ink
          "
        >
          {title}
        </h3>

        <p className="text-sm leading-6 text-muted">{description}</p>
      </div>

      {/* Action footer */}

      <div className="mt-auto border-t border-line pt-4">
        <span
          className="
            flex items-center gap-2
            text-xs font-semibold text-brand-text
          "
        >
          {action}

          <BrandIcon
            name="arrow"
            size={16}
            className="
              transition-transform duration-200
              group-hover:translate-x-1
              motion-reduce:transition-none
              motion-reduce:transform-none
            "
          />
        </span>
      </div>
    </Link>
  );
}

// ============================================================
// ACCOUNT ACTION SECTION
// ============================================================

function AccountActionSection({ id, title, description, actions }) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <header className="flex min-w-0 flex-col gap-1.5">
        <h2
          id={id}
          className="
            font-display !text-lg
            !font-extrabold !tracking-tight
            !text-ink
          "
        >
          {title}
        </h2>

        {description && (
          <p className="text-xs leading-5 text-muted">{description}</p>
        )}
      </header>

      <div className="grid min-w-0 items-stretch gap-4 sm:grid-cols-2">
        {actions.map((action) => (
          <AccountAction key={action.to} {...action} />
        ))}
      </div>
    </section>
  );
}

// ============================================================
// ACCOUNT ROLE BADGE
// ============================================================

function RoleBadge({ role, label }) {
  const icons = {
    CUSTOMER: "user",
    STAFF: "scissors",
    ADMIN: "shield",
  };

  return (
    <span
      className="
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        border border-brand/10
        bg-brand-soft px-3 py-1.5
        text-xs font-semibold text-brand-text
      "
    >
      <BrandIcon name={icons[role] || "user"} size={14} />

      {label}

      <span className="sr-only"> account</span>
    </span>
  );
}

// ============================================================
// ACCOUNT DETAIL ITEM
// ============================================================

function AccountDetailItem({ icon, label, value }) {
  return (
    <div
      className="
        flex min-w-0 items-start gap-3
        rounded-xl border border-line
        bg-canvas p-4
      "
    >
      <span
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-lg bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name={icon} size={19} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <dt className="text-xs font-medium text-muted">{label}</dt>

        <dd className="break-words text-sm font-semibold leading-6 text-ink">
          {value || "Not available"}
        </dd>
      </div>
    </div>
  );
}

// ============================================================
// ACCOUNT DETAILS
// ============================================================

function AccountDetails({ user, content }) {
  const fullName = user.name?.trim() || "";

  return (
    <Card
      as="section"
      className="
        flex min-w-0 flex-col gap-5
        !rounded-panel bg-surface
        p-5 text-ink sm:p-6
      "
      aria-labelledby="account-details-title"
    >
      {/* Section heading */}

      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            id="account-details-title"
            className="
              font-display !text-lg
              !font-extrabold !tracking-tight
              !text-ink
            "
          >
            Account details
          </h2>

          <p className="text-xs leading-5 text-muted">
            Your registered Blissora account information.
          </p>
        </div>

        <RoleBadge role={user.role} label={content.label} />
      </header>

      {/* Account identity */}

      <div
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-4
          rounded-card border border-line
          bg-canvas p-4 sm:p-5
        "
      >
        <div className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden="true"
            className="
              flex h-16 w-16 shrink-0
              items-center justify-center
              rounded-2xl bg-brand
              font-display text-xl
              font-extrabold text-brand-on
            "
          >
            {getInitials(fullName)}
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <p
              className="
                break-words font-display
                !text-lg !font-extrabold
                !text-ink
              "
            >
              {fullName || "Blissora member"}
            </p>

            <p className="break-all text-xs leading-5 text-muted">
              {user.email || "Email unavailable"}
            </p>
          </div>
        </div>

        <span
          className="
            inline-flex items-center gap-1.5
            rounded-full bg-secondary
            px-3 py-1.5 text-[11px]
            font-medium text-muted
          "
        >
          <BrandIcon name="shield" size={14} className="text-brand-text" />
          Personal account
        </span>
      </div>

      {/* Registered information */}

      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        <AccountDetailItem icon="user" label="Full name" value={fullName} />

        <AccountDetailItem
          icon="mail"
          label="Email address"
          value={user.email}
        />

        {user.phone && (
          <AccountDetailItem
            icon="user"
            label="Phone number"
            value={user.phone}
          />
        )}

        <AccountDetailItem
          icon="shield"
          label="Account role"
          value={content.label}
        />
      </dl>

      {/* Profile action */}

      <footer
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-4
          border-t border-line pt-5
        "
      >
        <p className="max-w-xs text-xs leading-5 text-muted">
          Keep your personal information accurate and up to date.
        </p>

        <Link to="/account/profile" className={SECONDARY_LINK}>
          Edit profile
          <BrandIcon name="arrow" size={16} />
        </Link>
      </footer>
    </Card>
  );
}

// ============================================================
// TREATMENT DISCOVERY SHORTCUT
// ============================================================

function TreatmentDiscovery() {
  return (
    <section
      className="
        flex min-w-0 flex-col gap-5
        rounded-panel border border-brand/20
        bg-brand-soft p-5 sm:p-6
      "
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl bg-brand text-brand-on
            "
          >
            <BrandIcon name="sparkle" size={24} />
          </span>

          <div className="flex min-w-0 flex-col gap-2">
            <span
              className="
                text-[10px] font-bold uppercase
                tracking-[0.12em] text-brand-text
              "
            >
              DISCOVER BLISSORA
            </span>

            <h2
              className="
                break-words font-display
                !text-lg !font-extrabold
                !tracking-tight !text-ink
              "
            >
              Planning your next visit?
            </h2>

            <p className="text-sm leading-6 text-muted">
              Explore our treatments and discover something that feels right for
              you.
            </p>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap gap-3">
        <Link to="/services" className={SECONDARY_LINK}>
          Explore treatments
          <BrandIcon name="arrow" size={17} />
        </Link>

        <Link
          to="/staff"
          className={`
            ${FOCUS}
            inline-flex min-h-[44px]
            items-center justify-center gap-2
            rounded-xl px-4 py-2.5
            text-sm font-semibold !text-brand-text
            transition-colors duration-200
            hover:bg-surface
            motion-reduce:transition-none
          `}
        >
          Meet our professionals
          <BrandIcon name="arrow" size={17} />
        </Link>
      </div>
    </section>
  );
}

// ============================================================
// ACCOUNT SECURITY INFORMATION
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
      <BrandIcon
        name="shield"
        size={21}
        className="mt-0.5 shrink-0 text-brand-text"
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-xs font-bold text-ink">Keep your account secure</p>

        <p className="text-xs leading-6 text-muted">
          Use a strong, unique password and keep your personal information up to
          date. Never share your account credentials with anyone.
        </p>
      </div>
    </aside>
  );
}

// ============================================================
// MAIN ACCOUNT OVERVIEW PAGE
// ============================================================

export default function AccountPage() {
  const { user } = useAuth();

  // Authentication and session loading are handled
  // by the existing RequireAuth route guard.

  if (!user) return null;

  const isCustomer = user.role === "CUSTOMER";

  const fullName = user.name?.trim() || "";

  const firstName = fullName.split(/\s+/)[0];

  const content = Object.hasOwn(ROLE_CONTENT, user.role)
    ? ROLE_CONTENT[user.role]
    : DEFAULT_CONTENT;

  const hasWelcomeAction = Boolean(content.actionTo);

  return (
    <section
      aria-labelledby="account-overview-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Personalized page introduction */}

      <PageHeader firstName={firstName} content={content} />

      {/* Role-specific welcome banner */}

      {hasWelcomeAction && <WelcomeBanner role={user.role} content={content} />}

      {/* Customer appointment and review management */}

      {isCustomer && (
        <AccountActionSection
          id="customer-activity-title"
          title="Your salon visits"
          description="Manage your bookings and share your experiences."
          actions={CUSTOMER_ACTIONS}
        />
      )}

      {/* Registered account information */}

      <AccountDetails user={user} content={content} />

      {/* Shared account preferences */}

      <AccountActionSection
        id="account-settings-title"
        title="Account settings"
        description="Manage your personal information and account security."
        actions={ACCOUNT_ACTIONS}
      />

      {/* Customer-only treatment discovery */}

      {isCustomer && <TreatmentDiscovery />}

      {/* Account security guidance */}

      <AccountSecurityNotice />
    </section>
  );
}
