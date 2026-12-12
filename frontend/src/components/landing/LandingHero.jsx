import { Link } from "react-router-dom";
import BrandIcon from "../brand/BrandIcon";

const highlights = [
  "Live availability",
  "Verified payments",
  "Booking confirmation",
];

export default function LandingHero({
  primaryAction = {
    to: "/booking",
    label: "Book an appointment",
  },
}) {
  const isWorkspace = primaryAction.to !== "/booking";

  const journey = [
    {
      number: "01",
      icon: "scissors",
      title: "Find your treatment",
      description: "Explore our treatment collection",
      to: "/services",
    },
    {
      number: "02",
      icon: "user",
      title: "Choose your professional",
      description: "Discover our salon professionals",
      to: "/staff",
    },
    {
      number: "03",
      icon: isWorkspace ? "grid" : "calendar",
      title: isWorkspace ? "Open your workspace" : "Make it your moment",
      description: isWorkspace
        ? "Manage your salon activities"
        : "Find a time that works for you",
      to: primaryAction.to,
    },
  ];

  return (
    <section
      aria-labelledby="landing-hero-title"
      className="w-full bg-canvas text-ink"
    >
      <div
        className="
          lp-container grid items-center
          gap-10 py-10
          lg:grid-cols-[1.05fr_0.95fr]
          lg:gap-14 lg:py-16
        "
      >
        {/* LEFT — BRAND INTRODUCTION */}

        <div className="flex min-w-0 flex-col items-start gap-6">
          {/* Eyebrow */}

          <div
            className="
              inline-flex max-w-full items-center gap-2.5
              rounded-full border border-line
              bg-surface px-4 py-2.5
            "
          >
            <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
              <span
                className="
                  absolute inline-flex h-full w-full
                  animate-ping rounded-full bg-brand
                  opacity-40 motion-reduce:animate-none
                "
              />

              <span className="relative h-2 w-2 rounded-full bg-brand" />
            </span>

            <span
              className="
                text-[10px] font-bold
                tracking-[0.12em] text-ink
              "
            >
              YOUR BEAUTY &amp; WELLNESS DESTINATION
            </span>
          </div>

          {/* Main headline */}

          <h1
            id="landing-hero-title"
            className="
              font-display !text-ink
              !text-[clamp(38px,9vw,56px)]
              !font-extrabold !leading-[1.04]
              !tracking-[-0.065em]
              lg:!text-[clamp(48px,5.1vw,80px)]
            "
          >
            Beauty, on
            <br />
            <span className="text-[#ff0049]">your schedule.</span>
          </h1>

          {/* Description */}

          <p
            className="
              max-w-[510px] text-[15px]
              leading-[1.9] text-muted
              sm:text-base
            "
          >
            From a fresh haircut to a moment of relaxation. Discover treatments,
            connect with professionals and book your next salon appointment with
            Blissora.
          </p>

          {/* Primary actions */}

          <div className="lp-actions">
            <Link
              to={primaryAction.to}
              className="
                lp-btn lp-btn-primary group
                !min-h-[54px] !rounded-xl !px-6
              "
            >
              {primaryAction.label}

              <span
                className="
                  transition-transform duration-200
                  group-hover:translate-x-1
                  motion-reduce:transform-none
                  motion-reduce:transition-none
                "
              >
                <BrandIcon name="arrow" size={19} />
              </span>
            </Link>

            <Link
              to="/services"
              className="
                lp-btn lp-btn-outline
                !min-h-[54px] !rounded-xl !px-6
              "
            >
              Explore treatments
            </Link>
          </div>

          {/* Product highlights */}

          <div
            className="
              mt-2 flex w-full flex-wrap
              gap-x-5 gap-y-3
              border-t border-line pt-5
            "
          >
            {highlights.map((highlight) => (
              <div key={highlight} className="flex items-center gap-2">
                <span
                  className="
                    flex h-5 w-5 shrink-0 items-center
                    justify-center rounded-full
                    bg-brand-soft text-brand-text
                  "
                >
                  <BrandIcon name="check" size={12} />
                </span>

                <span className="text-xs font-medium text-muted">
                  {highlight}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT — INTERACTIVE BOOKING EXPERIENCE */}

        <div
          className="
            relative isolate flex min-w-0 flex-col
            overflow-hidden rounded-[26px]
            border border-[#292929]
            bg-[#111111] p-6 text-white
            dark:border-line
            [color-scheme:dark]
            sm:p-9 lg:p-10
          "
        >
          {/* Decorative background */}

          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -right-36 -top-36 -z-10
              h-[340px] w-[340px]
              rounded-full border-[45px] border-[#ff0049]
            "
          />

          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -bottom-40 -left-40 -z-10
              h-[320px] w-[320px]
              rounded-full border border-white/10
            "
          />

          {/* Brand */}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className="
                text-[28px] font-extrabold leading-none
                tracking-[-0.07em] text-white
              "
            >
              blissora<span className="text-[#ff0049]">.</span>
            </span>

            <span
              className="
                rounded-full border border-white/20
                bg-[#111111] px-3 py-1.5
                text-[10px] font-medium tracking-wider
                text-white
              "
            >
              BEAUTY MADE SIMPLE
            </span>
          </div>

          {/* Visual heading */}

          <div className="mb-6 mt-9 flex flex-col gap-3">
            <p
              className="
                text-[10px] font-bold
                tracking-[0.18em] text-[#ff0049]
              "
            >
              THE BLISSORA EXPERIENCE
            </p>

            <h2
              className="
                !text-[28px] !font-extrabold
                !tracking-[-0.04em] !text-white
                sm:!text-[34px]
              "
            >
              A little time for you.
            </h2>

            <p className="text-sm leading-6 text-[#bcbcbc]">
              Your next self-care moment starts here.
            </p>
          </div>

          {/* Interactive booking journey */}

          <div className="flex flex-col gap-3">
            {journey.map((step) => (
              <Link
                key={step.number}
                to={step.to}
                className="
                  group flex min-w-0 items-center gap-3
                  rounded-xl border border-white/10
                  bg-[#1c1c1c] p-3.5 !text-white
                  transition-colors duration-200
                  hover:border-[#ff0049]
                  hover:bg-[#262626]
                  sm:gap-4 sm:p-4
                  motion-reduce:transition-none
                "
              >
                {/* Step icon */}

                <span
                  className="
                    flex h-11 w-11 shrink-0
                    items-center justify-center
                    rounded-[10px]
                    bg-[#ff0049] text-black
                  "
                >
                  <BrandIcon name={step.icon} size={21} />
                </span>

                {/* Step information */}

                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-sm font-semibold text-white">
                    {step.title}
                  </span>

                  <span className="text-xs leading-5 text-[#a3a3a3]">
                    {step.description}
                  </span>
                </span>

                {/* Navigation arrow */}

                <span
                  className="
                    flex h-8 w-8 shrink-0
                    items-center justify-center
                    rounded-full border border-white/15
                    text-white
                    transition-colors duration-200
                    group-hover:border-[#ff0049]
                    group-hover:bg-[#ff0049]
                    group-hover:text-black
                    motion-reduce:transition-none
                  "
                >
                  <BrandIcon name="arrow" size={16} />
                </span>
              </Link>
            ))}
          </div>

          {/* Payment disclosure */}

          <div
            className="
              mt-6 flex flex-wrap items-center
              justify-between gap-3
              border-t border-white/10 pt-5
            "
          >
            <div className="flex items-center gap-2 text-[11px] text-[#bcbcbc]">
              <BrandIcon name="lock" size={15} />
              Razorpay Test Mode
            </div>

            <span className="text-[11px] font-semibold text-white">
              No real payment charges
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
