import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";

import { workspaces } from "../../data/landing.data";

export default function WorkspaceShowcase() {
  return (
    <section className="lp-container lp-section" id="workspaces">
      <SectionHeading
        eyebrow="ONE CONNECTED PLATFORM"
        title="Three experiences. One Blissora."
        description="Dedicated workspaces for every role in the appointment lifecycle."
      />

      <div className="lp-grid lp-grid-three">
        {workspaces.map((workspace) => (
          <article className="lp-workspace" key={workspace.title}>
            <header className="lp-workspace-head">
              <span className="lp-icon lp-icon-primary">
                <BrandIcon name={workspace.icon} size={24} />
              </span>

              <h3>{workspace.title}</h3>
            </header>

            <div className="lp-workspace-body">
              <p>{workspace.description}</p>

              <ul className="lp-check-list">
                {workspace.capabilities.map((item) => (
                  <li key={item}>
                    <BrandIcon name="check" size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
