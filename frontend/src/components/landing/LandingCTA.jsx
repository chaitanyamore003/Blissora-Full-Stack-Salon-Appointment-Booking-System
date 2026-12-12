import { Link } from "react-router-dom";
import BrandIcon from "../brand/BrandIcon";

export default function LandingCTA({ primaryAction, user }) {
  return (
    <section className="lp-container lp-cta-wrap">
      <div className="lp-cta lp-dark">
        <div className="lp-cta-copy">
          <p className="lp-kicker">YOUR MOMENT STARTS HERE</p>

          <h2>
            A little bliss.
            <br />A lot of beauty<span className="lp-accent">.</span>
          </h2>

          <p>Your next moment of self-care is just a few clicks away.</p>

          <div className="lp-actions">
            <Link className="lp-btn lp-btn-primary" to={primaryAction.to}>
              {primaryAction.label}
              <BrandIcon name="arrow" size={19} />
            </Link>

            <Link
              className="lp-btn lp-btn-light-outline"
              to={user ? "/account" : "/register"}
            >
              {user ? "My account" : "Create an account"}
            </Link>
          </div>
        </div>

        <div className="lp-cta-art" aria-hidden="true">
          <BrandIcon name="sparkle" size={82} />
        </div>
      </div>
    </section>
  );
}
