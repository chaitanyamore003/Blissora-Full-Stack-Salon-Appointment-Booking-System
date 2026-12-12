import { useState } from "react";

import useLandingCatalog from "../../hooks/useLandingCatalog";

import LandingHero from "./LandingHero";
import LandingSearch from "./LandingSearch";
import TreatmentCategories from "./TreatmentCategories";

export default function LandingDiscovery({ primaryAction }) {
  const catalog = useLandingCatalog();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  function handleSearch() {
    catalog.search({ query, category });

    document.getElementById("categories")?.scrollIntoView({
      block: "start",
    });
  }

  function handleClear() {
    setQuery("");
    setCategory("");
    catalog.clearSearch();
  }

  return (
    <>
      <LandingHero primaryAction={primaryAction} />

      <LandingSearch
        query={query}
        category={category}
        categories={catalog.categories}
        loading={catalog.loading}
        error={catalog.error}
        onQueryChange={setQuery}
        onCategoryChange={setCategory}
        onSearch={handleSearch}
      />

      <TreatmentCategories
        categories={catalog.visibleCategories}
        matchingCount={catalog.matchingCount}
        filters={catalog.filters}
        loading={catalog.loading}
        error={catalog.error}
        onRetry={catalog.retry}
        onClear={handleClear}
      />
    </>
  );
}
