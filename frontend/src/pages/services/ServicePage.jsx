import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getServices, getServiceCategories } from "../../api/service.api";

import { getErrorInfo } from "../../api/client.api";
import BrandIcon from "../../components/brand/BrandIcon";

import {
  TreatmentCard,
  TreatmentSkeleton,
  TreatmentState,
} from "../../components/discovery/TreatmentExplorer";

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  { value: "name", label: "Name: A to Z" },
  { value: "-name", label: "Name: Z to A" },
  { value: "price", label: "Price: Low to high" },
  { value: "-price", label: "Price: High to low" },
  { value: "duration", label: "Duration: Shortest first" },
  { value: "-duration", label: "Duration: Longest first" },
];

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const PAGE_BUTTON = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold text-ink
  transition-colors duration-200
  hover:border-brand-accent hover:bg-brand-soft hover:text-brand
  disabled:cursor-not-allowed disabled:opacity-40
  motion-reduce:transition-none
`;

function parseInteger(value) {
  if (
    value == null ||
    !["number", "string"].includes(typeof value) ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

export default function ServicePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [categoryResult, setCategoryResult] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const resultsRef = useRef(null);

  const category = searchParams.get("category") || "";
  const requestedSort = searchParams.get("sort");

  const sort = SORT_OPTIONS.some((option) => option.value === requestedSort)
    ? requestedSort
    : "name";

  const page = parseInteger(searchParams.get("page")) || 1;

  const requestKey = JSON.stringify([category, sort, page, loadAttempt]);

  const currentResult = result?.key === requestKey ? result : null;

  const currentCategories =
    categoryResult?.attempt === loadAttempt ? categoryResult : null;

  const loading = !currentResult;
  const error = currentResult?.error;

  const services = currentResult?.services || [];
  const pagination = currentResult?.pagination;

  const categoryNames = [
    ...new Set([
      ...(currentCategories?.categories || []),
      ...(category ? [category] : []),
    ]),
  ].sort((a, b) => a.localeCompare(b));

  const hasFilters = Boolean(category || sort !== "name");

  // Fetch live categories.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await getServiceCategories({
          signal: controller.signal,
        });

        const names = Array.isArray(response) ? response : response?.categories;

        if (!Array.isArray(names)) {
          throw new Error("Unexpected category response.");
        }

        if (controller.signal.aborted) return;

        setCategoryResult({
          attempt: loadAttempt,
          categories: names.filter(
            (name) => typeof name === "string" && name.trim(),
          ),
        });
      } catch (err) {
        if (controller.signal.aborted) return;

        setCategoryResult({
          attempt: loadAttempt,
          categories: [],
          error: getErrorInfo(err).message,
        });
      }
    }

    void loadCategories();

    return () => controller.abort();
  }, [loadAttempt]);

  // Fetch services using the same API response contract
  // as the working TreatmentExplorer component.
  useEffect(() => {
    const controller = new AbortController();

    async function loadServices() {
      try {
        const data = await getServices(
          {
            category,
            sort,
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const totalPages = parseInteger(data?.pagination?.totalPages);

        // Only require the fields needed to display the catalog.
        if (!Array.isArray(data?.services) || totalPages === null) {
          console.error("Unexpected services response:", data);

          setResult({
            key: requestKey,
            error: "The server returned an unexpected catalog response.",
          });

          return;
        }

        setResult({
          key: requestKey,
          services: data.services,
          pagination: {
            totalPages,
            total: parseInteger(data.pagination.total),
            page: parseInteger(data.pagination.page) || page,
            limit: parseInteger(data.pagination.limit) || PAGE_SIZE,
          },
        });
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("Unable to load services:", err);

        setResult({
          key: requestKey,
          error:
            getErrorInfo(err).message ||
            "Unable to load treatments. Please try again.",
        });
      }
    }

    void loadServices();

    return () => controller.abort();
  }, [category, sort, page, requestKey]);

  function updateFilters({
    category: nextCategory = category,
    sort: nextSort = sort,
    page: nextPage = 1,
  } = {}) {
    const params = new URLSearchParams();

    if (nextCategory) {
      params.set("category", nextCategory);
    }

    if (nextSort !== "name") {
      params.set("sort", nextSort);
    }

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    setSearchParams(params);
  }

  function clearFilters() {
    updateFilters({
      category: "",
      sort: "name",
      page: 1,
    });
  }

  function changePage(nextPage) {
    if (!pagination || nextPage < 1 || nextPage > pagination.totalPages) {
      return;
    }

    updateFilters({ page: nextPage });

    resultsRef.current?.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  }

  function retry() {
    setLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <section
      aria-labelledby="services-title"
      className="bl-container min-h-[70vh] pb-16 pt-8 sm:pt-10"
    >
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-7 flex items-center gap-2 text-xs text-muted"
      >
        <Link to="/" className={`${FOCUS} rounded-sm hover:text-brand`}>
          Home
        </Link>

        <BrandIcon name="chevron" size={14} />

        <span aria-current="page" className="font-semibold text-ink">
          Treatments
        </span>
      </nav>

      {/* Page heading */}
      <header className="mb-8">
        <h1
          id="services-title"
          className="
            font-display text-3xl font-extrabold
            tracking-headline text-ink sm:text-4xl
          "
        >
          Explore our treatments
        </h1>

        <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
          Discover our salon services, compare prices and find the right
          treatment for your next visit.
        </p>
      </header>

      {/* Catalog filters */}
      <div
        className="
          mb-7 rounded-[18px] border border-line
          bg-surface p-4 shadow-soft sm:p-5
        "
      >
        <div
          className="
            flex flex-col gap-5
            xl:flex-row xl:items-start xl:justify-between
          "
        >
          {/* Category filters */}
          <div className="min-w-0 flex-1">
            <p className="mb-3 text-xs font-semibold text-ink">
              Treatment category
            </p>

            <div
              role="group"
              aria-label="Filter treatments by category"
              className="flex flex-wrap gap-2"
            >
              {["", ...categoryNames].map((name) => {
                const active = category === name;

                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateFilters({ category: name })}
                    className={[
                      FOCUS,
                      "min-h-[42px] rounded-full border px-4 py-2",
                      "text-sm font-medium transition-colors",
                      "motion-reduce:transition-none",
                      active
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-surface text-muted hover:border-brand-accent hover:bg-brand-soft hover:text-brand",
                    ].join(" ")}
                  >
                    {name || "All treatments"}
                  </button>
                );
              })}

              {!currentCategories &&
                [0, 1, 2].map((index) => (
                  <div
                    key={index}
                    aria-hidden="true"
                    className="
                      h-[42px] w-24 animate-pulse
                      rounded-full bg-brand-soft
                      motion-reduce:animate-none
                    "
                  />
                ))}
            </div>

            {currentCategories?.error && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
                <span>Categories could not be loaded.</span>

                <button
                  type="button"
                  onClick={retry}
                  className="font-semibold text-brand hover:underline"
                >
                  Try again
                </button>
              </div>
            )}
          </div>

          {/* Sorting */}
          <div className="w-full shrink-0 sm:w-[240px]">
            <label
              htmlFor="service-sort"
              className="mb-3 block text-xs font-semibold text-ink"
            >
              Sort by
            </label>

            <div className="relative">
              <select
                id="service-sort"
                value={sort}
                onChange={(event) =>
                  updateFilters({ sort: event.target.value })
                }
                className={`
                  ${FOCUS}
                  min-h-[44px] w-full cursor-pointer
                  appearance-none rounded-xl
                  border border-line bg-surface
                  py-2.5 pl-4 pr-10
                  text-sm font-medium text-ink
                  transition-colors hover:border-brand-accent
                `}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <span
                aria-hidden="true"
                className="
                  pointer-events-none absolute
                  inset-y-0 right-3 flex items-center text-muted
                "
              >
                <BrandIcon name="down" size={17} />
              </span>
            </div>
          </div>
        </div>

        {hasFilters && (
          <div className="mt-4 flex justify-end border-t border-line pt-4">
            <button
              type="button"
              onClick={clearFilters}
              className={`
                ${FOCUS}
                inline-flex items-center gap-2
                rounded-lg px-3 py-2
                text-xs font-semibold text-brand
                hover:bg-brand-soft
              `}
            >
              <BrandIcon name="close" size={14} />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Catalog results */}
      <div ref={resultsRef} className="scroll-mt-28" aria-busy={loading}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p role="status" aria-live="polite" className="text-sm text-muted">
            {loading
              ? "Loading treatments…"
              : error
                ? "Treatments are currently unavailable."
                : pagination.total !== null
                  ? `${pagination.total} ${
                      pagination.total === 1 ? "treatment" : "treatments"
                    } found`
                  : `${services.length} ${
                      services.length === 1 ? "treatment" : "treatments"
                    } on this page`}
          </p>
        </div>

        {loading ? (
          <TreatmentSkeleton />
        ) : error ? (
          <TreatmentState
            icon="info"
            title="Unable to load treatments"
            description={error}
            actionLabel="Try again"
            onAction={retry}
          />
        ) : services.length === 0 ? (
          <TreatmentState
            title="No treatments found"
            description={
              page > 1
                ? "There are no treatments on this page."
                : category
                  ? "Try selecting a different category."
                  : "Please check back later for available treatments."
            }
            actionLabel={
              hasFilters || page > 1 ? "Browse all treatments" : undefined
            }
            onAction={hasFilters || page > 1 ? clearFilters : undefined}
          />
        ) : (
          <div className="bl-category-grid">
            {services.map((service) => (
              <TreatmentCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && !error && pagination?.totalPages > 1 && (
        <nav
          aria-label="Treatment pagination"
          className="
              mt-10 flex flex-wrap items-center
              justify-between gap-4 rounded-[18px]
              border border-line bg-surface p-4 sm:px-5
            "
        >
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => changePage(pagination.page - 1)}
            className={PAGE_BUTTON}
          >
            <span className="rotate-180">
              <BrandIcon name="arrow" size={17} />
            </span>
            Previous
          </button>

          <div className="flex items-center gap-2 text-sm font-medium text-muted">
            Page
            <span
              aria-current="page"
              className="
                  inline-flex h-9 min-w-9 items-center
                  justify-center rounded-lg bg-brand-soft
                  px-2 font-bold text-brand
                "
            >
              {pagination.page}
            </span>
            of {pagination.totalPages}
          </div>

          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => changePage(pagination.page + 1)}
            className={PAGE_BUTTON}
          >
            Next
            <BrandIcon name="arrow" size={17} />
          </button>
        </nav>
      )}
    </section>
  );
}
