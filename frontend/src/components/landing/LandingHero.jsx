import { Link } from "react-router-dom";
import BrandIcon from "../brand/BrandIcon";

const HIGHLIGHTS = [
  "Explore treatments",
  "Choose your professional",
  "Book with ease",
];

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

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
      title: "Explore your options",
      description: "Discover treatments for every self-care ritual.",
      to: "/services",
    },
    {
      number: "02",
      icon: "user",
      title: "Find your professional",
      description: "Get to know the people behind your treatment.",
      to: "/staff",
    },
    {
      number: "03",
      icon: isWorkspace ? "grid" : "calendar",
      title: isWorkspace
        ? "Your professional workspace"
        : "Make it your moment",
      description: isWorkspace
        ? "Manage your salon activities in one place."
        : "Choose a date and time that works for you.",
      to: primaryAction.to,
    },
  ];

  return (
    <section
      aria-labelledby="landing-hero-title"
      className="w-full overflow-hidden bg-canvas text-ink"
    >
      <div
        className="
          lp-container grid min-w-0 items-center
          gap-10 py-10
          lg:grid-cols-[1.05fr_0.95fr]
          lg:gap-14 lg:py-16
        "
      >
        {/* LEFT: Brand introduction */}
        <div className="flex min-w-0 flex-col items-start gap-6">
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
            Beauty on,
            <br />
            <span> your </span>
            <span className="text-brand">
              schedule<span className="text-black dark:text-white">.</span>
            </span>
          </h1>

          <div className="flex max-w-[510px] flex-col gap-3">
            <p className="text-base font-semibold text-ink">
              Less fuss. More you.
            </p>

            <p
              className="
                text-[15px] leading-[1.9]
                text-muted sm:text-base
              "
            >
              From a fresh haircut to a moment of relaxation, discover
              treatments, connect with salon professionals and make a little
              time for yourself.
            </p>
          </div>

          {/* Primary actions */}
          <div className="lp-actions">
            <Link
              to={primaryAction.to}
              className={`
                ${FOCUS}
                lp-btn lp-btn-primary group
                !min-h-[54px] !rounded-xl !px-6
              `}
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
              className={`
                ${FOCUS}
                lp-btn lp-btn-outline
                !min-h-[54px] !rounded-xl !px-6
              `}
            >
              Explore treatments
            </Link>
          </div>

          {/* Static highlights */}
          <div
            className="
              mt-2 flex w-full flex-wrap
              gap-x-5 gap-y-3
              border-t border-line pt-5
            "
          >
            {HIGHLIGHTS.map((highlight) => (
              <div key={highlight} className="flex items-center gap-2">
                <span
                  className="
                    flex h-5 w-5 shrink-0
                    items-center justify-center
                    rounded-full bg-brand-soft
                    text-brand-text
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

        {/* RIGHT: Interactive booking journey */}
        <div
          className="
            relative isolate flex min-w-0 flex-col
            overflow-hidden rounded-[26px]
            border border-[#292929]
            bg-[#111111] p-6 text-white
            [color-scheme:dark]
            sm:p-9 lg:p-10
          "
        >
          {/* Decorative pink circle */}
          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -right-36 -top-36 -z-10
              h-[340px] w-[340px]
              rounded-full border-[45px]
              border-[#FF0049]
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

          {/* Branding */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className="
                text-[28px] font-extrabold
                leading-none tracking-[-0.07em]
                text-white
              "
            >
              blissora
              <span className="text-[#FF0049]">.</span>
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

          {/* Card heading */}
          <div className="mb-6 mt-9 flex flex-col gap-3">
            <p
              className="
                text-[10px] font-bold
                tracking-[0.18em] text-[#FF0049]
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

            <p className="text-sm leading-6 text-[#BCBCBC]">
              Your next self-care moment starts here.
            </p>
          </div>

          {/* Booking journey */}
          <div className="flex flex-col gap-3">
            {journey.map((step) => (
              <Link
                key={step.number}
                to={step.to}
                className="
                  group flex min-w-0 items-center gap-3
                  rounded-xl border border-white/10
                  bg-[#1C1C1C] p-3.5 !text-white
                  transition-colors duration-200
                  hover:border-[#FF0049]
                  hover:bg-[#262626]
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-[#FF0049]
                  focus-visible:ring-offset-2
                  focus-visible:ring-offset-[#111111]
                  sm:gap-4 sm:p-4
                  motion-reduce:transition-none
                "
              >
                <span
                  className="
                    flex h-11 w-11 shrink-0
                    items-center justify-center
                    rounded-[10px]
                    bg-[#FF0049] text-black
                  "
                >
                  <BrandIcon name={step.icon} size={21} />
                </span>

                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-sm font-semibold text-white">
                    {step.title}
                  </span>

                  <span
                    className="
                      text-xs leading-5 text-[#A3A3A3]
                    "
                  >
                    {step.description}
                  </span>
                </span>

                <span
                  className="
                    flex h-8 w-8 shrink-0
                    items-center justify-center
                    rounded-full border border-white/15
                    text-white
                    transition-colors duration-200
                    group-hover:border-[#FF0049]
                    group-hover:bg-[#FF0049]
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
              mt-6 flex flex-wrap
              items-center justify-between gap-3
              border-t border-white/10 pt-5
            "
          >
            <div
              className="
                flex items-center gap-2
                text-[11px] text-[#BCBCBC]
              "
            >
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
