import { useEffect, useMemo, useState } from "react";
import { getServices } from "../api/service.api";

async function loadCatalog(signal) {
  const first = await getServices(
    { page: 1, limit: 10, sort: "name" },
    { signal },
  );

  const totalPages = Number(first?.pagination?.totalPages);

  if (
    !Array.isArray(first?.services) ||
    !Number.isSafeInteger(totalPages) ||
    totalPages < 0
  ) {
    throw new Error("Unexpected service catalog response.");
  }

  const records = [...first.services];

  for (let page = 2; page <= totalPages; page++) {
    const data = await getServices(
      { page, limit: 10, sort: "name" },
      { signal },
    );

    if (!Array.isArray(data?.services)) {
      throw new Error("Unable to load the complete catalog.");
    }

    records.push(...data.services);
  }

  return [
    ...new Map(
      records
        .filter(
          (item) =>
            item.id != null &&
            item.isActive !== false &&
            typeof item.category === "string" &&
            item.category.trim(),
        )
        .map((item) => [String(item.id), item]),
    ).values(),
  ];
}

function groupCategories(services) {
  const groups = new Map();

  services.forEach((service) => {
    const category = service.category;

    groups.set(category, (groups.get(category) || 0) + 1);
  });

  return Array.from(groups, ([name, count]) => ({
    name,
    count,
  })).sort((a, b) => a.name.localeCompare(b.name));
}

export default function useLandingCatalog() {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [filters, setFilters] = useState({
    query: "",
    category: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const services = await loadCatalog(controller.signal);

        if (!controller.signal.aborted) {
          setResult({ services });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({
            error: "Unable to load treatment categories.",
          });
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [attempt]);

  const categories = useMemo(
    () => groupCategories(result?.services || []),
    [result],
  );

  const matchingServices = useMemo(() => {
    const query = filters.query.trim().toLowerCase();

    return (result?.services || []).filter((service) => {
      const searchable = [service.name, service.description, service.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!filters.category || service.category === filters.category) &&
        (!query || searchable.includes(query))
      );
    });
  }, [result, filters]);

  const visibleCategories = useMemo(
    () => groupCategories(matchingServices),
    [matchingServices],
  );

  function retry() {
    setResult(null);
    setAttempt((value) => value + 1);
  }

  function search(values) {
    setFilters({
      query: values.query.trim(),
      category: values.category,
    });
  }

  function clearSearch() {
    setFilters({ query: "", category: "" });
  }

  return {
    categories,
    visibleCategories,
    matchingCount: matchingServices.length,
    filters,
    loading: result === null,
    error: result?.error || "",
    search,
    clearSearch,
    retry,
  };
}
