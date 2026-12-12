import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";

import { features } from "../../data/landing.data";

export default function FeaturesSection() {
  return (
    <section id="features" className="lp-container lp-section">
      <SectionHeading
        eyebrow="BUILT AROUND YOU"
        title="Everything you need. Nothing you don't."
        description="A connected appointment experience, from discovering treatments to downloading your invoice."
      />

      <div className="lp-grid lp-grid-three">
        {features.map((feature, index) => (
          <article className="lp-card lp-feature-card" key={feature.title}>
            <div className="lp-card-top">
              <span className="lp-icon">
                <BrandIcon name={feature.icon} size={25} />
              </span>

              <span className="lp-index">
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>

            <h3>{feature.title}</h3>

            <p>{feature.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
