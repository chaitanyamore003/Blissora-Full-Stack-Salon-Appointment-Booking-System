import BrandIcon from "../brand/BrandIcon";

import SectionHeading from "./SectionHeading";
import { testResults } from "../../data/landing.data";

const totalTests = testResults.reduce((total, item) => total + item.count, 0);

export default function TestingShowcase() {
  return (
    <section className="lp-container lp-section" id="testing">
      <div className="lp-testing">
        <div className="lp-testing-summary">
          <SectionHeading
            eyebrow="TESTED WITH PURPOSE"
            title="Functionality matters."
            description="Blissora has been developed through incremental backend testing, validation checks and frontend integration."
          />

          <strong className="lp-test-total">
            {totalTests}
            <span>+</span>
          </strong>

          <h3>Documented API test scenarios</h3>

          <p>
            Early Postman testing coverage across authentication, account
            management and service APIs.
          </p>

          <div className="lp-tested-note">
            <BrandIcon name="check" size={19} />
            PDF invoice download verified
          </div>

          <small>
            Documented subtotal. Final project-wide testing statistics are not
            yet consolidated.
          </small>
        </div>

        <div className="lp-testing-breakdown">
          <h3>Testing highlights</h3>

          <dl>
            {testResults.map((item) => (
              <div className="lp-test-row" key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.count}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
