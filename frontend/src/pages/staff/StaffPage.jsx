import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getStaff } from "../../api/staff.api";
import { getErrorInfo } from "../../api/client.api";

import StaffCard from "../../components/staff/StaffCard";
import BrandIcon from "../../components/brand/BrandIcon";
import { TreatmentState } from "../../components/discovery/TreatmentExplorer";

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const GRID_CLASSES = `
  grid items-stretch gap-5
  sm:grid-cols-2 xl:grid-cols-3
`;

function StaffSkeleton() {
  return (
    <div className={GRID_CLASSES} aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="
            overflow-hidden rounded-[18px]
            border border-line bg-surface
            animate-pulse motion-reduce:animate-none
          "
        >
          <div className="flex items-center gap-4 border-b border-line bg-brand-soft/60 p-6">
            <div className="h-[72px] w-[72px] shrink-0 rounded-2xl bg-line" />

            <div className="flex flex-1 flex-col gap-3">
              <div className="h-5 w-3/4 rounded bg-line" />
              <div className="h-3 w-1/2 rounded bg-line" />
              <div className="h-3 w-2/3 rounded bg-line" />
            </div>
          </div>

          <div className="flex flex-col gap-5 p-6">
            <div className="space-y-3">
              <div className="h-3 w-full rounded bg-brand-soft" />
              <div className="h-3 w-4/5 rounded bg-brand-soft" />
              <div className="h-3 w-2/3 rounded bg-brand-soft" />
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="h-8 w-24 rounded-lg bg-brand-soft" />
              <div className="h-8 w-20 rounded-lg bg-brand-soft" />
            </div>

            <div className="border-t border-line pt-5">
              <div className="h-11 rounded-xl bg-brand-soft" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function StaffPage() {
  const [result, setResult] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("name");

  const currentResult = result?.attempt === loadAttempt ? result : null;

  const loading = !currentResult;
  const error = currentResult?.error;
  const staff = currentResult?.staff || [];

  useEffect(() => {
    const controller = new AbortController();

    async function loadStaff() {
      try {
        const response = await getStaff({
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const records = Array.isArray(response) ? response : response?.staff;

        if (!Array.isArray(records)) {
          console.error("Unexpected staff response:", response);

          setResult({
            attempt: loadAttempt,
            error: "The server returned an unexpected staff response.",
          });

          return;
        }

        setResult({
          attempt: loadAttempt,
          staff: records,
          pagination: response?.pagination,
        });
      } catch (err) {
        if (controller.signal.aborted) return;

        setResult({
          attempt: loadAttempt,
          error:
            getErrorInfo(err).message || "Unable to load salon professionals.",
        });
      }
    }

    void loadStaff();

    return () => controller.abort();
  }, [loadAttempt]);

  // Search the professionals returned by the public staff endpoint.
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const filteredStaff = staff
    .filter((member) => {
      const services = Array.isArray(member.services) ? member.services : [];

      const searchableText = [
        member.user?.name,
        member.bio,
        ...services.map((service) => service.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return terms.every((term) => searchableText.includes(term));
    })
    .sort((a, b) => {
      const nameComparison = (a.user?.name || "").localeCompare(
        b.user?.name || "",
      );

      if (sort === "experience") {
        const experienceA = Number.isFinite(a.experienceYears)
          ? a.experienceYears
          : -1;

        const experienceB = Number.isFinite(b.experienceYears)
          ? b.experienceYears
          : -1;

        return experienceB - experienceA || nameComparison;
      }

      return nameComparison;
    });

  const hasFilters = Boolean(query.trim() || sort !== "name");

  const partialResults = Number(currentResult?.pagination?.totalPages) > 1;

  function clearFilters() {
    setQuery("");
    setSort("name");
  }

  return (
    <section
      aria-labelledby="staff-title"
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
          Professionals
        </span>
      </nav>

      {/* Page heading */}
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3">
          <h1
            id="staff-title"
            className="
              font-display !text-3xl !font-extrabold
              !tracking-headline !leading-tight
              text-ink sm:!text-4xl
            "
          >
            Meet our professionals
          </h1>

          <p className="max-w-xl text-sm leading-7 text-muted">
            Get to know our salon team, explore their experience and discover
            the treatments they offer.
          </p>
        </div>

        <Link
          to="/services"
          className={`
            ${FOCUS}
            inline-flex min-h-11 shrink-0 items-center
            justify-center gap-2 rounded-xl
            border border-line bg-surface px-4 py-2.5
            text-sm font-semibold !text-brand
            transition-colors duration-200
            hover:border-brand-accent hover:bg-brand-soft
            motion-reduce:transition-none
          `}
        >
          Explore treatments
          <BrandIcon name="arrow" size={17} />
        </Link>
      </header>

      {/* Search and sorting */}
      <div
        className="
        mb-7 rounded-[18px] border border-line
        bg-surface p-4 shadow-soft sm:p-5
      "
      >
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_240px]">
          <div className="min-w-0">
            <label
              htmlFor="staff-search"
              className="mb-2 block text-xs font-semibold text-ink"
            >
              Find a professional
            </label>

            <div
              className="
              flex min-h-12 items-center gap-3
              rounded-xl border border-line bg-canvas px-4
              transition-colors duration-200
              focus-within:border-brand-accent
              focus-within:bg-surface
              focus-within:ring-2 focus-within:ring-brand/10
            "
            >
              <span className="shrink-0 text-brand">
                <BrandIcon name="search" size={20} />
              </span>

              <input
                id="staff-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name or treatment..."
                autoComplete="off"
                className="
                  min-w-0 flex-1 appearance-none
                  !border-0 !bg-transparent !p-0
                  !text-sm !text-ink !shadow-none
                  placeholder:text-muted/80
                  focus:!outline-none focus:!ring-0
                  [&::-webkit-search-cancel-button]:hidden
                "
              />

              {query && (
                <button
                  type="button"
                  aria-label="Clear professional search"
                  onClick={() => setQuery("")}
                  className={`
                    ${FOCUS}
                    flex h-8 w-8 shrink-0 items-center
                    justify-center rounded-full text-muted
                    hover:bg-brand-soft hover:text-brand
                  `}
                >
                  <BrandIcon name="close" size={16} />
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="staff-sort"
              className="mb-2 block text-xs font-semibold text-ink"
            >
              Sort by
            </label>

            <div className="relative">
              <select
                id="staff-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className={`
                  ${FOCUS}
                  min-h-12 w-full cursor-pointer
                  appearance-none rounded-xl border border-line
                  bg-surface py-3 pl-4 pr-10
                  text-sm font-medium text-ink
                  transition-colors hover:border-brand-accent
                `}
              >
                <option value="name">Name: A to Z</option>
                <option value="experience">Most experienced</option>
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
      </div>

      {/* Results summary */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="text-sm text-muted">
          {loading
            ? "Loading salon professionals…"
            : error
              ? "Professionals are currently unavailable."
              : `${filteredStaff.length} ${
                  filteredStaff.length === 1 ? "professional" : "professionals"
                }${query.trim() ? " found" : " listed"}`}
        </p>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className={`
              ${FOCUS}
              inline-flex items-center gap-2
              rounded-lg px-3 py-2 text-xs
              font-semibold text-brand
              hover:bg-brand-soft
            `}
          >
            Clear filters
            <BrandIcon name="close" size={14} />
          </button>
        )}
      </div>

      {!loading && !error && partialResults && (
        <p className="mb-5 text-xs leading-5 text-muted">
          Search and sorting apply to the currently loaded professionals.
        </p>
      )}

      {/* Staff listing */}
      <div aria-busy={loading}>
        {loading ? (
          <StaffSkeleton />
        ) : error ? (
          <TreatmentState
            icon="info"
            title="Unable to load professionals"
            description={error}
            actionLabel="Try again"
            onAction={() => setLoadAttempt((attempt) => attempt + 1)}
          />
        ) : filteredStaff.length === 0 ? (
          <TreatmentState
            icon="search"
            title={
              staff.length
                ? "No matching professionals"
                : "No professionals available"
            }
            description={
              staff.length
                ? "Try searching with a different name or treatment."
                : "Please check back later to explore our salon team."
            }
            actionLabel={query.trim() ? "Clear search" : undefined}
            onAction={query.trim() ? clearFilters : undefined}
          />
        ) : (
          <div className={GRID_CLASSES}>
            {filteredStaff.map((member) => (
              <StaffCard key={member.id} staff={member} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
