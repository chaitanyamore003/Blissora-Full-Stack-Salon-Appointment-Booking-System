import { Link } from "react-router-dom";

import Card from "../components/shared/Card";
import BrandIcon from "../components/brand/BrandIcon";

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-brand
  focus-visible:ring-offset-2 focus-visible:ring-offset-surface
`;

export default function NotFoundPage() {
  return (
    <section
      aria-labelledby="not-found-title"
      className="
        flex min-h-[70vh] w-full min-w-0
        items-center justify-center
        bg-canvas px-4 py-12
        font-sans text-ink
        sm:px-6 sm:py-16
      "
    >
      <Card
        className="
          relative w-full max-w-xl
          overflow-hidden !rounded-panel
          border border-line bg-surface
          px-5 py-10 text-center
          shadow-card sm:px-10 sm:py-14
        "
      >
        {/* Decorative background */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-16 -top-16
            h-40 w-40 rounded-full
            border border-brand/15
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-8 -top-8
            h-24 w-24 rounded-full
            border border-brand/10
          "
        />

        <div className="relative flex flex-col items-center">
          {/* Error icon */}
          <span
            aria-hidden="true"
            className="
              flex h-16 w-16
              items-center justify-center
              rounded-2xl bg-brand-soft
              text-brand-text
            "
          >
            <BrandIcon name="search" size={29} />
          </span>

          {/* Error number */}
          <span
            className="
              mt-7 font-display
              text-[76px] font-extrabold
              leading-none tracking-headline
              text-ink sm:text-[96px]
            "
          >
            4<span className="text-brand">0</span>4
          </span>

          {/* Error title */}
          <h1
            id="not-found-title"
            className="
              mt-5 font-display
              !text-2xl !font-extrabold
              !leading-tight !tracking-tight
              !text-ink sm:!text-3xl
            "
          >
            This page doesn't exist
            <span className="text-brand">.</span>
          </h1>

          {/* Description */}
          <p
            className="
              mt-4 max-w-sm
              text-sm leading-7 text-muted
            "
          >
            The page you're looking for may have moved, been removed or never
            existed. Let's get you back to Blissora.
          </p>

          {/* Navigation */}
          <nav
            aria-label="Page recovery options"
            className="
              mt-8 grid w-full max-w-sm
              gap-3 sm:grid-cols-2
            "
          >
            <Link
              to="/"
              className={`
                ${FOCUS}
                inline-flex min-h-[48px]
                items-center justify-center gap-2
                rounded-xl border border-transparent
                bg-brand px-5 py-3
                text-sm font-semibold !text-brand-on
                transition-colors duration-200
                hover:bg-brand-hover
                motion-reduce:transition-none
              `}
            >
              <BrandIcon name="home" size={18} />
              Back to home
            </Link>

            <Link
              to="/services"
              className={`
                ${FOCUS}
                inline-flex min-h-[48px]
                items-center justify-center gap-2
                rounded-xl border border-line
                bg-surface px-5 py-3
                text-sm font-semibold !text-ink
                transition-colors duration-200
                hover:border-brand
                hover:bg-brand-soft
                hover:!text-brand-text
                motion-reduce:transition-none
              `}
            >
              Explore treatments
              <BrandIcon name="arrow" size={17} />
            </Link>
          </nav>

          {/* Footer */}
          <p
            className="
              mt-8 border-t border-line
              pt-5 text-xs leading-6 text-muted
            "
          >
            Lost your way? There's always something beautiful to discover.
          </p>
        </div>
      </Card>
    </section>
  );
}
