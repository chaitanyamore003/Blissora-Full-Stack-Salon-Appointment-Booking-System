import { useState } from "react";

import LandingHero from "./LandingHero";
import LandingSearch from "./LandingSearch";
import TreatmentCategories from "./TreatmentCategories";

// Predefined landing page categories.
// These names should match the categories used by the backend.
const LANDING_CATEGORIES = [
  {
    name: "Hair Care",
    description: "Haircuts, styling and hair treatments",
    keywords: "hair haircut trim hairstyle styling colour color",
  },
  {
    name: "Makeup",
    description: "Makeup and beauty services",
    keywords: "makeup bridal party beauty cosmetics",
  },
  {
    name: "Nail Care",
    description: "Manicures, pedicures and nail treatments",
    keywords: "nail nails manicure pedicure nail art",
  },
  {
    name: "Skin Care",
    description: "Facials and skin treatments",
    keywords: "skin skincare facial face cleanup glow",
  },
  {
    name: "Spa & Wellness",
    description: "Massage and relaxation treatments",
    keywords: "spa wellness massage relax relaxation therapy",
  },
];

export default function LandingDiscovery({ primaryAction }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  // Filters are applied when the user submits the search.
  const [filters, setFilters] = useState({
    query: "",
    category: "",
  });

  const search = filters.query.trim().toLowerCase();

  const visibleCategories = LANDING_CATEGORIES.filter((item) => {
    const matchesCategory = !filters.category || item.name === filters.category;

    const searchableText = [item.name, item.description, item.keywords]
      .join(" ")
      .toLowerCase();

    const matchesSearch = !search || searchableText.includes(search);

    return matchesCategory && matchesSearch;
  });

  function handleSearch() {
    setFilters({
      query: query.trim(),
      category,
    });

    document.getElementById("categories")?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  function handleClear() {
    setQuery("");
    setCategory("");

    setFilters({
      query: "",
      category: "",
    });
  }

  return (
    <>
      <LandingHero primaryAction={primaryAction} />

      <LandingSearch
        query={query}
        category={category}
        categories={LANDING_CATEGORIES.map((item) => item.name)}
        loading={false}
        error={null}
        onQueryChange={setQuery}
        onCategoryChange={setCategory}
        onSearch={handleSearch}
      />

      <TreatmentCategories
        categories={visibleCategories}
        filters={filters}
        onClear={handleClear}
      />
    </>
  );
}
