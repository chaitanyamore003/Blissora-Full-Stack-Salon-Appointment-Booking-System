import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getServices, getServiceCategories } from "../../api/service.api";

import { getErrorInfo } from "../../api/client.api";
import { getServiceArtwork } from "../../utils/serviceImages";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";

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
  focus-visible:ring-offset-surface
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

// ============================================================
// PAGE HEADER
// ============================================================

function PageHeader() {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:mb-10">
      <span
        className="
          text-[11px] font-bold uppercase
          tracking-eyebrow text-brand-text
        "
      >
        DISCOVER BLISSORA
      </span>

      <h1
        id="services-title"
        className="
          max-w-3xl font-display
          !text-3xl !font-extrabold
          !leading-tight !tracking-headline !text-ink
          sm:!text-4xl lg:!text-5xl
        "
      >
        Explore our treatments
        <span className="text-brand">.</span>
      </h1>

      <p className="max-w-2xl text-sm leading-7 text-muted sm:text-base">
        From a quick refresh to a little extra self-care, explore our salon
        treatments and find the perfect service for you.
      </p>

      <div className="mt-2 flex flex-wrap gap-3">
        <span
          className="
            inline-flex items-center gap-2 rounded-full
            border border-line bg-surface
            px-3.5 py-2 text-xs font-medium text-muted
          "
        >
          <BrandIcon name="scissors" size={15} className="text-brand-text" />
          Salon treatments
        </span>

        <span
          className="
            inline-flex items-center gap-2 rounded-full
            border border-line bg-surface
            px-3.5 py-2 text-xs font-medium text-muted
          "
        >
          <BrandIcon name="calendar" size={15} className="text-brand-text" />
          Book at your convenience
        </span>
      </div>
    </header>
  );
}

// ============================================================
// CATALOG FILTERS
// ============================================================

function CatalogFilters({
  category,
  categories,
  categoriesLoading,
  categoriesError,
  sort,
  hasFilters,
  onChange,
  onClear,
  onRetry,
}) {
  return (
    <section
      aria-label="Treatment filters"
      className="
        mb-7 flex min-w-0 flex-col gap-5
        rounded-panel border border-line
        bg-surface p-5 shadow-card sm:p-6
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className="
              flex h-11 w-11 shrink-0 items-center
              justify-center rounded-xl
              bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="grid" size={21} />
          </span>

          <div className="flex flex-col gap-1">
            <h2
              className="
                font-display !text-lg
                !font-extrabold !text-ink
              "
            >
              Find your treatment
            </h2>

            <p className="text-xs leading-6 text-muted">
              Filter by category and sort by your preferences.
            </p>
          </div>
        </div>

        {hasFilters && (
          <Button size="sm" variant="ghost" onClick={onClear}>
            <BrandIcon name="close" size={15} />
            Clear filters
          </Button>
        )}
      </div>

      <div
        className="
          grid min-w-0 gap-6
          xl:grid-cols-[minmax(0,1fr)_240px]
        "
      >
        <div className="min-w-0">
          <p className="mb-3 text-xs font-semibold text-ink">
            Treatment category
          </p>

          <div
            role="group"
            aria-label="Filter treatments by category"
            className="flex flex-wrap gap-2"
          >
            {["", ...categories].map((name) => {
              const active = category === name;

              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ category: name })}
                  className={`
                    ${FOCUS}
                    inline-flex min-h-[40px]
                    items-center justify-center gap-1.5
                    rounded-full border px-4 py-2
                    text-xs font-semibold
                    transition-colors duration-200
                    motion-reduce:transition-none

                    ${
                      active
                        ? `
                          border-brand bg-brand
                          text-brand-on
                        `
                        : `
                          border-line bg-surface text-muted
                          hover:border-brand
                          hover:bg-brand-soft
                          hover:text-brand-text
                        `
                    }
                  `}
                >
                  {active && <BrandIcon name="check" size={14} />}

                  {name || "All treatments"}
                </button>
              );
            })}

            {categoriesLoading &&
              [0, 1, 2].map((index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className="
                    h-10 w-24 animate-pulse rounded-full
                    bg-secondary
                    motion-reduce:animate-none
                  "
                />
              ))}
          </div>

          {categoriesError && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="text-xs text-muted">
                Additional categories could not be loaded.
              </p>

              <button
                type="button"
                onClick={onRetry}
                className={`
                  ${FOCUS}
                  rounded-md text-xs font-semibold
                  text-brand-text hover:underline
                `}
              >
                Try again
              </button>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <label
            htmlFor="service-sort"
            className="mb-3 block text-xs font-semibold text-ink"
          >
            Sort treatments
          </label>

          <div className="relative">
            <select
              id="service-sort"
              value={sort}
              onChange={(event) => onChange({ sort: event.target.value })}
              className={`
                ${FOCUS}
                min-h-[46px] w-full cursor-pointer
                appearance-none rounded-xl
                border border-line bg-canvas
                py-3 pl-4 pr-11 text-sm
                font-medium text-ink
                hover:border-brand
              `}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <BrandIcon
              name="down"
              size={17}
              className="
                pointer-events-none absolute
                right-4 top-1/2 -translate-y-1/2
                text-muted
              "
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// PAGINATION
// ============================================================

function CatalogPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Treatment pagination"
      className="
        mt-9 flex flex-wrap
        items-center justify-between
        gap-3 rounded-panel
        border border-line
        bg-surface p-4 shadow-card sm:px-5
      "
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={pagination.page <= 1}
        onClick={() => onPageChange(pagination.page - 1)}
      >
        <BrandIcon name="arrow" size={16} className="rotate-180" />
        Previous
      </Button>

      <span className="text-xs font-medium text-muted">
        Page <strong className="font-bold text-ink">{pagination.page}</strong>{" "}
        of {pagination.totalPages}
      </span>

      <Button
        variant="secondary"
        size="sm"
        disabled={pagination.page >= pagination.totalPages}
        onClick={() => onPageChange(pagination.page + 1)}
      >
        Next
        <BrandIcon name="arrow" size={16} />
      </Button>
    </nav>
  );
}

// ============================================================
// SERVICE IMAGE HELPER
// ============================================================

// Prefer an image explicitly provided by the backend.
// If imageUrl is null or empty, use the matching local artwork.
//
// ImageService.js maps the fixed database IDs (90001–90012)
// to files stored in /public/blissora/services/.

function withServiceImage(service) {
  return {
    ...service,

    imageUrl:
      (typeof service.imageUrl === "string" && service.imageUrl.trim()) ||
      getServiceArtwork(service) ||
      null,
  };
}

// ============================================================
// SERVICE PAGE
// ============================================================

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

  // ==========================================================
  // FETCH CATEGORIES
  // ==========================================================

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
      } catch (error) {
        if (controller.signal.aborted) return;

        setCategoryResult({
          attempt: loadAttempt,
          categories: [],
          error: getErrorInfo(error).message,
        });
      }
    }

    void loadCategories();

    return () => controller.abort();
  }, [loadAttempt]);

  // ==========================================================
  // FETCH SERVICES
  // ==========================================================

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
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        const totalPages = parseInteger(data?.pagination?.totalPages);

        if (!Array.isArray(data?.services) || totalPages === null) {
          throw new Error(
            "The server returned an unexpected catalog response.",
          );
        }

        // Apply local artwork to each service here.
        // No extra image API requests are required.
        const servicesWithImages = data.services.map(withServiceImage);

        setResult({
          key: requestKey,

          services: servicesWithImages,

          pagination: {
            totalPages,

            total: parseInteger(data.pagination.total),

            page: parseInteger(data.pagination.page) || page,

            limit: parseInteger(data.pagination.limit) || PAGE_SIZE,
          },
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,

          error:
            getErrorInfo(error).message ||
            "Unable to load treatments. Please try again.",
        });
      }
    }

    void loadServices();

    return () => controller.abort();
  }, [category, sort, page, requestKey]);

  // ==========================================================
  // FILTER HANDLERS
  // ==========================================================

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

    updateFilters({
      page: nextPage,
    });

    resultsRef.current?.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  }

  function retry() {
    setLoadAttempt((attempt) => attempt + 1);
  }

  // ==========================================================
  // PAGE UI
  // ==========================================================

  return (
    <section
      aria-labelledby="services-title"
      className="
        bl-container min-h-[70vh]
        pb-14 pt-7 sm:pb-20 sm:pt-10
      "
    >
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="
          mb-7 flex items-center gap-2
          text-xs text-muted
        "
      >
        <Link
          to="/"
          className={`
            ${FOCUS}
            rounded-md hover:text-brand-text
          `}
        >
          Home
        </Link>

        <BrandIcon name="chevron" size={14} />

        <span aria-current="page" className="font-semibold text-ink">
          Treatments
        </span>
      </nav>

      {/* Page header */}
      <PageHeader />

      {/* Filters */}
      <CatalogFilters
        category={category}
        categories={categoryNames}
        categoriesLoading={!currentCategories}
        categoriesError={currentCategories?.error}
        sort={sort}
        hasFilters={hasFilters}
        onChange={updateFilters}
        onClear={clearFilters}
        onRetry={retry}
      />

      {/* Service results */}
      <div ref={resultsRef} className="scroll-mt-28" aria-busy={loading}>
        {/* Results heading */}
        <div
          className="
            mb-5 flex flex-wrap
            items-center justify-between gap-3
          "
        >
          <div className="flex items-center gap-2">
            <BrandIcon name="grid" size={18} className="text-brand-text" />

            <p role="status" aria-live="polite" className="text-sm text-muted">
              {loading
                ? "Loading treatments..."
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

          {!loading && !error && (
            <span
              className="
                rounded-full border border-line
                bg-surface px-3 py-1.5
                text-xs font-medium text-muted
              "
            >
              Page {pagination.page}
            </span>
          )}
        </div>

        {/* Services grid */}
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
      {!loading && !error && (
        <CatalogPagination pagination={pagination} onPageChange={changePage} />
      )}

      {/* Test-mode disclosure */}
      <aside
        className="
          mt-10 flex items-start gap-3
          rounded-panel border border-line
          bg-surface p-5
        "
      >
        <BrandIcon
          name="shield"
          size={20}
          className="
            mt-0.5 shrink-0
            text-brand-text
          "
        />

        <p className="text-xs leading-6 text-muted">
          Blissora is a salon booking demonstration. Appointment payments use
          Razorpay Test Mode, and no real money is charged.
        </p>
      </aside>
    </section>
  );
}
