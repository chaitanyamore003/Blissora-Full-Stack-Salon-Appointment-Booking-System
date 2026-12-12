import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";

import { integrations } from "../../data/landing.data";

export default function ApiIntegrations() {
  return (
    <section className="lp-container lp-section" id="integrations">
      <SectionHeading
        eyebrow="CONNECTED EXPERIENCES"
        title="APIs that power the experience."
        description="External service APIs and backend libraries working together to support the complete appointment lifecycle."
      />

      <div className="lp-grid lp-grid-four">
        {integrations.map((item) => (
          <article className="lp-card lp-integration-card" key={item.name}>
            <span className="lp-icon lp-icon-dark">
              <BrandIcon name={item.icon} size={25} />
            </span>

            <span className="lp-kicker">{item.label}</span>

            <h3>{item.name}</h3>

            <p>{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
