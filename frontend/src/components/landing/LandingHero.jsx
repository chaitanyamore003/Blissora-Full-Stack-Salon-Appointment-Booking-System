import { Link } from "react-router-dom";
import BrandIcon from "../brand/BrandIcon";
import "../../styles/LandingHero.css";

export default function LandingHero({
  primaryAction = { to: "/booking", label: "Book an appointment" },
}) {
  return (
    <section
      className="bg-canvas text-ink"
      aria-labelledby="landing-hero-title"
    >
      <div className="lp-container">
        <div className="blissora-hero">
          <div className="blissora-hero__banner">
            <div className="blissora-hero__copy">
              <h1 id="landing-hero-title" className="font-display">
                Beauty on
                <br />
                your <span>schedule</span>.
              </h1>

              <p>Book hair, beauty and spa treatments in one place.</p>

              <div className="blissora-hero__actions">
                <Link className="blissora-hero__primary" to={primaryAction.to}>
                  {primaryAction.label}
                  <span aria-hidden="true">
                    <BrandIcon name="arrow" size={19} />
                  </span>
                </Link>
                <Link className="blissora-hero__secondary" to="/services">
                  Explore treatments
                </Link>
              </div>
            </div>

            <img
              className="blissora-hero__art"
              src="/blissora-hero.webp"
              width="2172"
              height="724"
              alt=""
              fetchPriority="high"
            />
          </div>

          <div className="blissora-hero__details">
            <Link to="/staff">
              Meet our professionals
              <span aria-hidden="true">
                <BrandIcon name="arrow" size={16} />
              </span>
            </Link>
            <p className="text-muted">
              <span aria-hidden="true">
                <BrandIcon name="lock" size={14} />
              </span>
              Razorpay test mode · No real payment charges
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
