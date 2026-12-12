import { Link } from "react-router-dom";

import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";

import { bookingSteps } from "../../data/landing.data";

export default function BookingSteps({ primaryAction }) {
  return (
    <section className="lp-section lp-soft" id="how-it-works">
      <div className="lp-container">
        <SectionHeading
          eyebrow="SIMPLE BY DESIGN"
          title="Three steps to your next appointment."
          description="Less time planning. More time for yourself."
        />

        <div className="lp-grid lp-grid-three">
          {bookingSteps.map((step) => (
            <article key={step.number} className="lp-step">
              <span className="lp-step-number">{step.number}.</span>

              <h3>{step.title}</h3>

              <p>{step.description}</p>
            </article>
          ))}
        </div>

        <div className="lp-actions lp-section-action">
          <Link className="lp-btn lp-btn-dark" to={primaryAction.to}>
            {primaryAction.label}
            <BrandIcon name="arrow" size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
