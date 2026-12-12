import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";

import { projectStats } from "../../data/landing.data";

const architecture = [
  {
    title: "React frontend",
    description: "Responsive interfaces and authenticated user workspaces.",
  },
  {
    title: "Express REST API",
    description: "Business logic, validation, authorization and integrations.",
  },
  {
    title: "TiDB Cloud",
    description: "Persistent relational data through Sequelize ORM.",
  },
];

export default function ProjectOverview() {
  return (
    <section id="project" className="lp-section lp-dark">
      <div className="lp-container">
        <div className="lp-project-grid">
          <SectionHeading
            eyebrow="ENGINEERED FROM THE GROUND UP"
            title={
              <>
                More than a booking website<span className="lp-accent">.</span>
              </>
            }
            description="Blissora brings together frontend development, backend engineering, database management and real API integrations in one full-stack portfolio project."
          />

          <div className="lp-stat-grid">
            {projectStats.map((stat) => (
              <div className="lp-stat" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lp-architecture">
          <h3>System architecture</h3>

          <div className="lp-grid lp-grid-three">
            {architecture.map((item, index) => (
              <article className="lp-architecture-card" key={item.title}>
                <div className="lp-card-top">
                  <span className="lp-accent">0{index + 1}</span>

                  {index < architecture.length - 1 && (
                    <BrandIcon name="arrow" size={19} />
                  )}
                </div>

                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
