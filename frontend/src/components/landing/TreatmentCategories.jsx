import { Link } from "react-router-dom";
import BrandIcon from "../brand/BrandIcon";
import SectionHeading from "./SectionHeading";

function categoryIcon(category) {
  const name = category.toLowerCase();

  if (name.includes("hair")) return "scissors";
  if (name.includes("nail")) return "nails";

  if (/spa|skin|massage|facial/.test(name)) {
    return "flower";
  }

  return "sparkle";
}

export default function TreatmentCategories({
  categories,
  matchingCount,
  filters,
  loading,
  error,
  onRetry,
  onClear,
}) {
  const filtered = Boolean(filters.query || filters.category);

  return (
    <section id="categories" className="lp-section lp-soft">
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

        {loading ? (
          <div
            className="lp-grid lp-grid-four"
            role="status"
            aria-label="Loading categories"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <div className="lp-skeleton" key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="lp-empty" role="alert">
            <p>{error}</p>

            <button className="lp-btn lp-btn-outline" onClick={onRetry}>
              Try again
            </button>
          </div>
        ) : (
          <>
            {filtered && (
              <div className="lp-filter-status">
                <p role="status">
                  {matchingCount} matching treatments across {categories.length}{" "}
                  categories
                  {filters.query && ` for "${filters.query}"`}
                </p>

                <button className="lp-text-link" onClick={onClear}>
                  Clear search
                </button>
              </div>
            )}

            {categories.length ? (
              <div className="lp-grid lp-grid-four">
                {categories.map((item) => (
                  <Link
                    key={item.name}
                    to={`/services?category=${encodeURIComponent(item.name)}`}
                    className="lp-card lp-category-card"
                  >
                    <div className="lp-card-top">
                      <span className="lp-icon">
                        <BrandIcon name={categoryIcon(item.name)} size={28} />
                      </span>

                      <span className="lp-arrow-circle">
                        <BrandIcon name="arrow" size={18} />
                      </span>
                    </div>

                    <h3>{item.name}</h3>

                    <p>
                      {item.count}{" "}
                      {item.count === 1 ? "treatment" : "treatments"}
                    </p>

                    <span className="lp-card-link">Explore category</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="lp-empty">
                <BrandIcon name="search" size={32} />

                <h3>
                  {filtered
                    ? "No matching categories"
                    : "No treatments available"}
                </h3>

                <p>
                  {filtered
                    ? "Try another keyword or clear your search."
                    : "Please check back later."}
                </p>

                {filtered && (
                  <button className="lp-btn lp-btn-outline" onClick={onClear}>
                    Clear search
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
