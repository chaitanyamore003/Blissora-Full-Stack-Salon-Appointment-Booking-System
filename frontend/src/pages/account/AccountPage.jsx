import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getRoleHome } from "../../routes/rolePaths";

import Card from "../../components/shared/Card";
import BrandIcon from "../../components/brand/BrandIcon";

const ROLE_CONTENT = {
  CUSTOMER: {
    label: "Customer",
    description:
      "Manage your appointments, share your experiences and plan your next visit.",
    actionLabel: "Book appointment",
    actionTo: "/booking",
  },
  STAFF: {
    label: "Staff",
    description:
      "Manage your personal details and continue to your staff workspace.",
    actionLabel: "Open staff workspace",
    actionTo: getRoleHome("STAFF"),
  },
  ADMIN: {
    label: "Administrator",
    description:
      "Manage your personal details and continue to salon administration.",
    actionLabel: "Open admin workspace",
    actionTo: getRoleHome("ADMIN"),
  },
};

const CUSTOMER_ACTIONS = [
  {
    to: "/account/appointments",
    icon: "calendar",
    title: "My appointments",
    description: "View your bookings, reschedule visits and download invoices.",
  },
  {
    to: "/account/reviews",
    icon: "star",
    title: "My reviews",
    description: "View, edit and manage feedback from your salon visits.",
  },
];

const ACCOUNT_ACTIONS = [
  {
    to: "/account/profile",
    icon: "user",
    title: "Personal details",
    description: "Update your name and phone number.",
  },
  {
    to: "/account/password",
    icon: "lock",
    title: "Password & security",
    description: "Change the password you use to sign in.",
  },
];

function ActionIcon({ name }) {
  if (name === "calendar" || name === "star") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        {name === "calendar" ? (
          <>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18" />
            <path d="m9 15 2 2 4-4" />
          </>
        ) : (
          <path d="m12 3 2.8 5.7 6.3.9-4.55 4.45 1.07 6.3L12 17.4l-5.62 2.95 1.07-6.3L2.9 9.6l6.3-.9L12 3Z" />
        )}
      </svg>
    );
  }

  return <BrandIcon name={name} size={20} />;
}

// Reusable account action card.
function AccountAction({ to, icon, title, description }) {
  return (
    <Link
      to={to}
      className="
        group flex min-w-0 items-start gap-3
        rounded-card border border-line
        bg-surface p-5 shadow-soft
        transition-colors duration-200
        hover:border-brand-accent hover:bg-brand-soft/40
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-brand
        focus-visible:ring-offset-2
        motion-reduce:transition-none
      "
    >
      <span
        aria-hidden="true"
        className="
          flex h-11 w-11 shrink-0
          items-center justify-center
          rounded-xl bg-brand-soft text-brand
        "
      >
        <ActionIcon name={icon} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span
          className="
          font-display text-sm font-bold
          leading-6 text-ink
        "
        >
          {title}
        </span>

        <span className="text-sm leading-6 text-muted">{description}</span>
      </span>

      <span
        aria-hidden="true"
        className="
          mt-1 shrink-0 text-muted
          transition-colors group-hover:text-brand
          motion-reduce:transition-none
        "
      >
        <BrandIcon name="chevron" size={17} />
      </span>
    </Link>
  );
}

function AccountActionSection({ id, title, actions }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2
        id={id}
        className="
          font-display !text-lg
          !font-bold !tracking-tight text-ink
        "
      >
        {title}
      </h2>

      <div className="grid items-stretch gap-4 sm:grid-cols-2">
        {actions.map((action) => (
          <AccountAction key={action.to} {...action} />
        ))}
      </div>
    </section>
  );
}

export default function AccountPage() {
  const { user } = useAuth();

  // RequireAuth handles session loading and authentication.
  if (!user) return null;

  const isCustomer = user.role === "CUSTOMER";

  const fullName = user.name?.trim() || "";
  const firstName = fullName.split(/\s+/)[0];

  const content = ROLE_CONTENT[user.role] || {
    label: "Account",
    description: "Manage your personal details and account security.",
  };

  return (
    <section
      aria-labelledby="account-overview-title"
      className="flex min-w-0 flex-col gap-7"
    >
      {/* Page introduction */}
      <header
        className="
          flex flex-col gap-4
          sm:flex-row sm:items-start sm:justify-between
        "
      >
        <div className="flex min-w-0 flex-col gap-2">
          <h1
            id="account-overview-title"
            className="
              break-words font-display
              !text-2xl !font-extrabold !leading-tight
              !tracking-headline text-ink sm:!text-3xl
            "
          >
            {firstName ? `Hello, ${firstName}.` : "Account overview"}
          </h1>

          <p className="max-w-lg text-sm leading-6 text-muted">
            {content.description}
          </p>
        </div>

        {content.actionTo && (
          <Link
            to={content.actionTo}
            className="
              bl-btn bl-btn-primary
              shrink-0 self-start
              !min-h-[44px] !rounded-xl
              !px-4 !py-2.5 !text-sm
              motion-reduce:transition-none
            "
          >
            {content.actionLabel}

            <span aria-hidden="true">
              <BrandIcon name="arrow" size={17} />
            </span>
          </Link>
        )}
      </header>

      {/* Customer-only appointment and review management */}
      {isCustomer && (
        <AccountActionSection
          id="customer-activity-title"
          title="Your salon visits"
          actions={CUSTOMER_ACTIONS}
        />
      )}

      {/* Authenticated account information */}
      <Card
        className="
          flex flex-col gap-5
          rounded-card border border-line
          bg-surface p-5 shadow-soft sm:p-6
        "
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            className="
              font-display !text-lg
              !font-bold !tracking-tight text-ink
            "
          >
            Account details
          </h2>

          <span
            className="
              inline-flex items-center rounded-full
              border border-brand-accent/40
              bg-brand-soft px-3 py-1.5
              text-xs font-semibold text-brand
            "
          >
            {content.label}
            <span className="sr-only"> account</span>
          </span>
        </div>

        <dl className="grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <dt className="text-xs font-medium text-muted">Full name</dt>

            <dd className="break-words text-sm font-semibold leading-6 text-ink">
              {fullName || "Not available"}
            </dd>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <dt className="text-xs font-medium text-muted">Email address</dt>

            <dd className="break-words text-sm font-medium leading-6 text-ink">
              {user.email || "Not available"}
            </dd>
          </div>
        </dl>

        <div className="flex justify-end border-t border-line pt-4">
          <Link
            to="/account/profile"
            className="
              inline-flex min-h-[40px] items-center gap-2
              rounded-lg px-3 py-2
              text-sm font-semibold !text-brand
              hover:bg-brand-soft
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-brand
            "
          >
            Edit profile
            <BrandIcon name="arrow" size={16} />
          </Link>
        </div>
      </Card>

      {/* Shared settings for every account role */}
      <AccountActionSection
        id="account-settings-title"
        title="Account settings"
        actions={ACCOUNT_ACTIONS}
      />

      {/* Treatment discovery shortcut */}
      {isCustomer && (
        <div
          className="
            flex flex-col gap-4 rounded-card
            border border-line bg-brand-soft/60 p-5
            sm:flex-row sm:items-center sm:justify-between
          "
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl bg-surface text-brand
              "
            >
              <BrandIcon name="sparkle" size={21} />
            </span>

            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="!text-sm !font-bold text-ink">
                Planning your next visit?
              </h2>

              <p className="text-xs leading-5 text-muted">
                Discover treatments and find something for you.
              </p>
            </div>
          </div>

          <Link
            to="/services"
            className="
              inline-flex min-h-[44px] shrink-0
              items-center justify-center gap-2
              rounded-xl border border-line bg-surface
              px-4 py-2.5 text-sm font-semibold !text-brand
              transition-colors hover:border-brand-accent
              hover:bg-brand-soft
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-brand
            "
          >
            Explore treatments
            <BrandIcon name="arrow" size={17} />
          </Link>
        </div>
      )}
    </section>
  );
}
