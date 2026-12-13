import { Link } from "react-router-dom";

import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";
import { getServiceArtwork } from "../../utils/serviceImages";

// Representative local image for each category.
const CATEGORY_ARTWORK = {
  "Hair Care": 90001,
  Makeup: 90009,
  "Nail Care": 90007,
  "Skin Care": 90004,
  "Spa & Wellness": 90010,
};

function categoryIcon(category) {
  const name = category.toLowerCase();

  if (name.includes("hair")) return "scissors";
  if (name.includes("nail")) return "nails";
  if (/spa|skin|massage|facial/.test(name)) return "flower";

  return "sparkle";
}

export default function TreatmentCategories({
  categories = [],
  filters = { query: "", category: "" },
  onClear,
}) {
  const filtered = Boolean(filters.query || filters.category);

  return (
    <section id="categories" className="lp-section lp-soft scroll-mt-28">
      <div className="lp-container">
        <div className="lp-section-top">
          <SectionHeading
            eyebrow="FIND YOUR FEEL-GOOD"
            title="Explore by category."
            description="A little something for every self-care ritual."
          />

          <Link className="lp-text-link" to="/services">
            View all services
            <BrandIcon name="arrow" size={18} />
          </Link>
        </div>

        {filtered && (
          <div className="lp-filter-status">
            <p role="status">
              {categories.length} matching{" "}
              {categories.length === 1 ? "category" : "categories"}
              {filters.query && ` for "${filters.query}"`}
            </p>

            <button type="button" className="lp-text-link" onClick={onClear}>
              Clear search
            </button>
          </div>
        )}

        {categories.length > 0 ? (
          <div className="lp-grid lp-grid-four">
            {categories.map((item) => {
              const representativeId = CATEGORY_ARTWORK[item.name];

              const artwork = representativeId
                ? getServiceArtwork({ id: representativeId })
                : null;

              return (
                <Link
                  key={item.name}
                  to={`/services?category=${encodeURIComponent(item.name)}`}
                  className="lp-card lp-category-card group"
                >
                  <div className="lp-card-top">
                    <span className="lp-icon">
                      <BrandIcon name={categoryIcon(item.name)} size={28} />
                    </span>

                    <span className="lp-arrow-circle">
                      <BrandIcon name="arrow" size={18} />
                    </span>
                  </div>

                  {artwork && (
                    <div
                      className="
                        relative mb-4 mt-2 aspect-[16/10] w-full
                        overflow-hidden rounded-[14px] bg-brand-soft
                      "
                    >
                      <img
                        src={artwork}
                        alt={`${item.name} treatment illustration`}
                        loading="lazy"
                        decoding="async"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                        className="
                          block h-full w-full object-cover
                          transition-transform duration-500
                          group-hover:scale-105
                          motion-reduce:transform-none
                        "
                      />
                    </div>
                  )}

                  <h3>{item.name}</h3>

                  <p>{item.description}</p>

                  <span className="lp-card-link">Explore category</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="lp-empty">
            <BrandIcon name="search" size={32} />

            <h3>No matching categories</h3>

            <p>Try another keyword or clear your search.</p>

            <button
              type="button"
              className="lp-btn lp-btn-outline"
              onClick={onClear}
            >
              Clear search
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
