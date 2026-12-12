import SectionHeading from "./SectionHeading";
import { technologies } from "../../data/landing.data";

export default function TechnologyStack() {
  return (
    <section className="lp-section lp-soft" id="technology">
      <div className="lp-container">
        <SectionHeading
          eyebrow="THE TECHNOLOGY BEHIND BLISSORA"
          title="Built with the right tools."
          description="A modern, maintainable technology stack connecting every layer of the application."
        />

        <div className="lp-grid lp-grid-four">
          {technologies.map((item, index) => (
            <article className="lp-card lp-tech-card" key={item.title}>
              <div className="lp-card-top">
                <span className="lp-index">STACK / 0{index + 1}</span>
                <span className="lp-pink-dot" />
              </div>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

              <div className="lp-tech-tags">
                {item.tools.map((tool) => (
                  <span key={tool}>{tool}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
