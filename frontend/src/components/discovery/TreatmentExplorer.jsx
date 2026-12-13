import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { getServices, getServiceCategories } from "../../api/service.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../brand/BrandIcon";
import { getServiceArtwork } from "../../utils/serviceImages";
import { categories } from "./catalog";

const asset = (file) => `${import.meta.env.BASE_URL || "/"}blissora/${file}`;

const PAGE_SIZE = 10;
const DISPLAY_LIMIT = 6;

const CATEGORY_ICONS = {
  hair: "scissors",
  spa: "flower",
  nails: "nails",
};

const FIELD_CLASSES = `
  flex min-h-[64px] w-full min-w-0 items-center
  gap-3.5 rounded-[14px] border border-transparent
  px-4 py-3 text-left
  transition-colors duration-200
  hover:border-brand-accent/40 hover:bg-brand-soft
  motion-reduce:transition-none
`;

const PRIMARY_BUTTON = `
  bl-btn bl-btn-primary
  !rounded-xl !bg-brand !font-semibold !text-brand-on
  hover:!bg-brand-hover
  motion-reduce:transition-none
`;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

// ============================================================
// HELPERS
// ============================================================

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function getCategoryMetadata(category) {
  const value = normalize(category);

  return categories.find((item) =>
    [item.id, item.title, item.short].some(
      (field) => normalize(field) === value,
    ),
  );
}

function getCategoryIcon(category) {
  const metadata = getCategoryMetadata(category);

  return CATEGORY_ICONS[metadata?.id] || "grid";
}

function getFallbackImage(category) {
  return asset(getCategoryMetadata(category)?.art || "hero.svg");
}

function formatDuration(minutes) {
  if (!Number.isFinite(minutes)) {
    return "Duration unavailable";
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) return `${remaining} min`;

  return remaining ? `${hours} hr ${remaining} min` : `${hours} hr`;
}

// Fetch all pages so local searching covers the complete catalog.
async function loadServiceCatalog(signal) {
  const firstPage = await getServices(
    {
      page: 1,
      limit: PAGE_SIZE,
    },
    { signal },
  );

  const totalPages = Number(firstPage?.pagination?.totalPages);

  if (
    !Array.isArray(firstPage?.services) ||
    !Number.isInteger(totalPages) ||
    totalPages < 0
  ) {
    throw new Error("Unexpected service catalog response.");
  }

  const services = [...firstPage.services];

  for (let page = 2; page <= totalPages; page += 1) {
    const response = await getServices({ page, limit: PAGE_SIZE }, { signal });

    if (!Array.isArray(response?.services)) {
      throw new Error("Unexpected service catalog response.");
    }

    services.push(...response.services);
  }

  return Array.from(
    new Map(services.map((service) => [String(service.id), service])).values(),
  );
}

// ============================================================
// CATEGORY DROPDOWN
// ============================================================

function CategoryDropdown({ options, value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const listboxRef = useRef(null);

  const dropdownId = useId();

  const selectedOption =
    options.find((option) => option.value === value) || options[0];

  function openDropdown() {
    if (disabled) return;

    setActiveIndex(
      Math.max(
        options.findIndex((option) => option.value === value),
        0,
      ),
    );

    setOpen(true);
  }

  function closeDropdown(restoreFocus = false) {
    setOpen(false);

    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }

  function selectOption(option) {
    if (!option) return;

    onChange(option.value);
    closeDropdown(true);
  }

  useEffect(() => {
    if (!open) return;

    function handleOutside(event) {
      if (!dropdownRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    listboxRef.current?.focus({
      preventScroll: true,
    });

    document.addEventListener("pointerdown", handleOutside);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    document.getElementById(`${dropdownId}-${activeIndex}`)?.scrollIntoView({
      block: "nearest",
    });
  }, [activeIndex, dropdownId, open]);

  function handleListKeyDown(event) {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();

        setActiveIndex((index) => (index + 1) % options.length);
        break;

      case "ArrowUp":
        event.preventDefault();

        setActiveIndex(
          (index) => (index - 1 + options.length) % options.length,
        );
        break;

      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;

      case "End":
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;

      case "Enter":
      case " ":
        event.preventDefault();
        selectOption(options[activeIndex]);
        break;

      case "Escape":
        event.preventDefault();
        closeDropdown(true);
        break;

      default:
        break;
    }
  }

  return (
    <div
      ref={dropdownRef}
      className="relative min-w-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      {/* Dropdown trigger */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={`Treatment category: ${selectedOption.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={dropdownId}
        onClick={() => (open ? closeDropdown() : openDropdown())}
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            openDropdown();
          }
        }}
        className={[
          FIELD_CLASSES,
          "focus-visible:ring-2 focus-visible:ring-brand/20",
          "disabled:cursor-not-allowed disabled:opacity-60",
          open ? "border-brand-accent bg-brand-soft" : "",
        ].join(" ")}
      >
        <span className="shrink-0 text-brand">
          <BrandIcon name={getCategoryIcon(selectedOption.value)} size={23} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold text-ink">
            Treatment category
          </span>

          <span className="mt-1 block truncate text-sm text-ink">
            {selectedOption.label}
          </span>
        </span>

        <BrandIcon
          name="down"
          size={17}
          className={[
            "shrink-0 text-muted transition-transform duration-200",
            "motion-reduce:transition-none",
            open ? "rotate-180 text-brand" : "",
          ].join(" ")}
        />
      </button>

      {/* Dropdown menu */}
      <div
        hidden={!open}
        className="
          absolute inset-x-0 top-full z-30 mt-2
          rounded-[18px] border border-line
          bg-surface p-2 shadow-floating
        "
      >
        <p
          aria-hidden="true"
          className="
            px-3 pb-2 pt-2 text-[10px]
            font-semibold uppercase
            tracking-eyebrow text-muted
          "
        >
          Choose a category
        </p>

        <div
          ref={listboxRef}
          id={dropdownId}
          role="listbox"
          aria-label="Treatment categories"
          aria-activedescendant={`${dropdownId}-${activeIndex}`}
          tabIndex={-1}
          onKeyDown={handleListKeyDown}
          className="
            max-h-72 space-y-1
            overflow-y-auto rounded-xl
            p-1 outline-none
          "
        >
          {options.map((option, index) => {
            const selected = option.value === value;

            const highlighted = activeIndex === index;

            return (
              <div
                key={option.value}
                id={`${dropdownId}-${index}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(option)}
                className={[
                  "flex min-h-[52px] cursor-pointer items-center",
                  "gap-3 rounded-xl px-3 py-2 text-sm",
                  "transition-colors motion-reduce:transition-none",
                  selected
                    ? "bg-brand-soft font-semibold text-brand"
                    : "text-ink hover:bg-canvas",
                  highlighted ? "ring-1 ring-inset ring-brand-accent/60" : "",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-9 w-9 shrink-0 items-center",
                    "justify-center rounded-[10px]",
                    selected
                      ? "bg-brand text-brand-on"
                      : "bg-brand-soft text-brand",
                  ].join(" ")}
                >
                  <BrandIcon name={getCategoryIcon(option.value)} size={18} />
                </span>

                <span className="min-w-0 flex-1 break-words">
                  {option.label}
                </span>

                {selected && <BrandIcon name="check" size={17} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// LIVE TREATMENT CARD
// ============================================================

export function TreatmentCard({ service }) {
  const categoryFallback = getFallbackImage(service.category);

  const localArtwork = getServiceArtwork(service);

  const remoteImage =
    typeof service.imageUrl === "string" ? service.imageUrl.trim() : "";

  // Prefer the backend URL, followed by local artwork.
  const imageSrc = remoteImage || localArtwork || categoryFallback;

  // Sequelize may return prices as decimal strings.
  const numericPrice = Number(service.price);

  const price =
    service.price != null &&
    String(service.price).trim() !== "" &&
    Number.isFinite(numericPrice)
      ? currencyFormatter.format(numericPrice)
      : "Price unavailable";

  function handleImageError(event) {
    const image = event.currentTarget;

    // Try the local service artwork if a remote image fails.
    if (
      !image.dataset.triedLocal &&
      localArtwork &&
      image.getAttribute("src") !== localArtwork
    ) {
      image.dataset.triedLocal = "1";
      image.src = localArtwork;
      return;
    }

    // Otherwise try the old category fallback.
    if (
      !image.dataset.triedCategory &&
      image.getAttribute("src") !== categoryFallback
    ) {
      image.dataset.triedCategory = "1";
      image.src = categoryFallback;
      return;
    }

    image.style.display = "none";
  }

  return (
    <article
      className="
        bl-category-card group
        !rounded-[18px]
        transition-all duration-200
        hover:!border-brand-accent
        hover:!shadow-card
        motion-reduce:transition-none
      "
    >
      {/* Service illustration */}
      <div
        className="
          bl-category-image
          !aspect-[16/10] !overflow-hidden
          bg-brand-soft
        "
      >
        <img
          key={`${service.id}-${imageSrc}`}
          src={imageSrc}
          alt={`${service.name} salon treatment illustration`}
          loading="lazy"
          decoding="async"
          onError={handleImageError}
          className="
            block h-full w-full object-cover
            transition-transform duration-500
            group-hover:scale-105
            motion-reduce:transform-none
          "
        />

        <span
          className="
            absolute left-3.5 top-3.5
            max-w-[calc(100%-28px)] truncate
            rounded-lg border border-white/60
            bg-white/95 px-3 py-1.5
            text-[11px] font-semibold text-ink
            shadow-soft
          "
        >
          {service.category || "Treatment"}
        </span>
      </div>

      {/* Service information */}
      <div className="bl-category-body !p-5">
        <div className="flex flex-1 flex-col gap-2">
          <h3
            className="
              break-words font-display
              !text-xl !font-bold
              !tracking-tight text-ink
            "
          >
            {service.name}
          </h3>

          {service.description && (
            <p
              className="
                !mt-0 line-clamp-2
                !text-sm !leading-6 text-muted
              "
            >
              {service.description}
            </p>
          )}
        </div>

        {/* Price and duration */}
        <div
          className="
            mt-5 flex flex-wrap items-end
            justify-between gap-3
            border-t border-line pt-4
          "
        >
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted">Treatment price</span>

            <span
              className="
                font-display text-xl
                font-extrabold tracking-tight
                text-ink
              "
            >
              {price}
            </span>
          </div>

          <div
            className="
              rounded-lg bg-canvas
              px-3 py-2 text-xs
              font-medium text-muted
            "
          >
            {formatDuration(service.durationMinutes)}
          </div>
        </div>

        {/* View details */}
        <Link
          to={`/services/${encodeURIComponent(service.id)}`}
          aria-label={`View details for ${service.name}`}
          className="
            mt-5 flex min-h-11
            items-center justify-between gap-3
            rounded-xl border
            border-brand-accent/40
            bg-brand-soft px-4 py-2.5
            text-sm font-semibold !text-brand
            transition-colors duration-200
            hover:border-brand
            hover:bg-brand
            hover:!text-brand-on
            focus-visible:ring-2
            focus-visible:ring-brand
            focus-visible:ring-offset-2
            motion-reduce:transition-none
          "
        >
          View treatment
          <BrandIcon
            name="arrow"
            size={18}
            className="
              transition-transform duration-200
              group-hover:translate-x-0.5
              motion-reduce:transform-none
            "
          />
        </Link>
      </div>
    </article>
  );
}

// ============================================================
// LOADING SKELETON
// ============================================================

export function TreatmentSkeleton() {
  return (
    <div aria-hidden="true" className="bl-category-grid">
      {Array.from({ length: DISPLAY_LIMIT }, (_, index) => (
        <div
          key={index}
          className="
              overflow-hidden rounded-[18px]
              border border-line bg-surface
            "
        >
          <div
            className="
                aspect-[16/10]
                animate-pulse bg-brand-soft
                motion-reduce:animate-none
              "
          />

          <div
            className="
                animate-pulse space-y-4 p-5
                motion-reduce:animate-none
              "
          >
            <div className="h-5 w-3/5 rounded bg-line" />

            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-brand-soft" />
              <div className="h-3 w-4/5 rounded bg-brand-soft" />
            </div>

            <div
              className="
                  flex items-center justify-between
                  border-t border-line pt-4
                "
            >
              <div className="space-y-2">
                <div className="h-3 w-24 rounded bg-line" />
                <div className="h-5 w-16 rounded bg-brand-soft" />
              </div>

              <div className="h-8 w-20 rounded-lg bg-brand-soft" />
            </div>

            <div className="h-11 w-full rounded-xl bg-brand-soft" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ERROR / EMPTY STATE
// ============================================================

export function TreatmentState({
  title,
  description,
  actionLabel,
  onAction,
  icon = "search",
}) {
  return (
    <div
      className="
        bl-empty !rounded-[18px]
        !border-line !bg-canvas !py-12
      "
    >
      <span
        className="
          flex h-14 w-14
          items-center justify-center
          rounded-2xl bg-brand-soft
          text-brand
        "
      >
        <BrandIcon name={icon} size={26} />
      </span>

      <h3
        className="
          font-display !text-xl
          !font-bold text-ink
        "
      >
        {title}
      </h3>

      <p className="max-w-sm text-sm leading-6 text-muted">{description}</p>

      {onAction && (
        <button
          type="button"
          className={`${PRIMARY_BUTTON} mt-2`}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

// ============================================================
// MAIN TREATMENT EXPLORER
// ============================================================

export default function TreatmentExplorer() {
  const [services, setServices] = useState([]);
  const [categoryNames, setCategoryNames] = useState([]);

  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");

  const [applied, setApplied] = useState({
    category: "",
    query: "",
  });

  const [visibleCount, setVisibleCount] = useState(DISPLAY_LIMIT);

  const searchInputRef = useRef(null);

  const loading = status === "loading";
  const failed = status === "error";

  // Fetch the live service catalog.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadTreatments() {
      try {
        const [serviceList, categoryResponse] = await Promise.all([
          loadServiceCatalog(signal),
          getServiceCategories({ signal }),
        ]);

        if (signal.aborted) return;

        const liveCategories = Array.isArray(categoryResponse)
          ? categoryResponse
          : categoryResponse?.categories;

        if (!Array.isArray(liveCategories)) {
          throw new Error("Unexpected service categories response.");
        }

        const names = [
          ...new Set([
            ...liveCategories,
            ...serviceList.map((service) => service.category),
          ]),
        ]
          .filter(
            (category) =>
              typeof category === "string" && category.trim().length > 0,
          )
          .sort((a, b) => a.localeCompare(b));

        setServices(serviceList);
        setCategoryNames(names);
        setStatus("ready");
      } catch (error) {
        if (signal.aborted) return;

        const info = getErrorInfo(error);

        setLoadError(
          info.message || "Please try loading the treatments again.",
        );

        setStatus("error");
      }
    }

    void loadTreatments();

    return () => controller.abort();
  }, [loadAttempt]);

  const categoryOptions = [
    {
      value: "",
      label: "All treatments",
    },

    ...categoryNames.map((category) => ({
      value: category,
      label: category,
    })),
  ];

  // Local search across all fetched pages.
  const searchTerms = normalize(applied.query).split(/\s+/).filter(Boolean);

  const results = services.filter((service) => {
    const matchesCategory =
      !applied.category || service.category === applied.category;

    const searchableText = [service.name, service.category, service.description]
      .map(normalize)
      .join(" ");

    const matchesSearch = searchTerms.every((term) =>
      searchableText.includes(term),
    );

    return matchesCategory && matchesSearch;
  });

  const visibleServices = results.slice(0, visibleCount);

  const hasFilter = Boolean(applied.category || applied.query);

  function explore(event) {
    event.preventDefault();

    setApplied({
      category: selected,
      query: query.trim(),
    });

    setVisibleCount(DISPLAY_LIMIT);

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;

    document.getElementById("categories")?.scrollIntoView({
      block: "start",
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  function selectCategory(category) {
    setSelected(category);
    setQuery("");

    setApplied({
      category,
      query: "",
    });

    setVisibleCount(DISPLAY_LIMIT);
  }

  function clearSearch() {
    setQuery("");
    searchInputRef.current?.focus();
  }

  function retryLoading() {
    setStatus("loading");
    setLoadError("");

    setLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <>
      {/* ================================================== */}
      {/* HOMEPAGE HERO */}
      {/* ================================================== */}

      <section
        className="bl-market-hero bl-container"
        aria-labelledby="bl-hero-title"
      >
        <div className="bl-hero-stage">
          <div className="bl-hero-copy">
            <p className="bl-eyebrow">
              <span className="bl-dot" />
              BEAUTY &amp; WELLNESS, ON YOUR TERMS
            </p>

            <h1 id="bl-hero-title">
              Your time.
              <br />
              Your kind of <em>beauty.</em>
            </h1>

            <p className="bl-hero-description">
              Discover treatments that make you feel like yourself. A more
              thoughtful way to make time for you.
            </p>

            <div className="bl-hero-note">
              <BrandIcon name="heart" size={18} />A little self-care goes a long
              way.
            </div>
          </div>

          <div className="bl-hero-image">
            <img
              src={asset("hero.svg")}
              alt="Illustration of a calm salon interior"
              width="720"
              height="560"
              fetchPriority="high"
            />

            <div className="bl-hero-image-caption">
              <span>THE ART OF SELF-CARE</span>
              <span>01 / BLISSORA</span>
            </div>
          </div>
        </div>

        {/* Treatment search */}
        <form
          className="
            bl-search-bar !gap-2
            !overflow-visible
            !rounded-[22px] !p-2.5
          "
          onSubmit={explore}
          aria-label="Search salon treatments"
        >
          <div
            className={`
              ${FIELD_CLASSES}
              cursor-text
              focus-within:border-brand-accent
              focus-within:bg-brand-soft
              focus-within:ring-2
              focus-within:ring-brand/10
            `}
            onClick={() => searchInputRef.current?.focus()}
          >
            <span className="shrink-0 text-brand">
              <BrandIcon name="search" size={23} />
            </span>

            <div className="min-w-0 flex-1">
              <label
                htmlFor="blissora-treatment-search"
                className="block text-xs font-semibold text-ink"
              >
                What are you looking for?
              </label>

              <input
                ref={searchInputRef}
                id="blissora-treatment-search"
                name="treatment"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Haircut, massage, manicure…"
                autoComplete="off"
                className="
                  mt-1 block w-full min-w-0
                  appearance-none rounded-lg
                  !border-0 !bg-transparent
                  !p-0 !text-sm !text-ink
                  !shadow-none !outline-none
                  placeholder:text-muted/80
                  focus:!outline-none
                  focus:!ring-0
                  [&::-webkit-search-cancel-button]:hidden
                "
              />
            </div>

            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={(event) => {
                  event.stopPropagation();
                  clearSearch();
                }}
                className="
                  flex h-8 w-8
                  shrink-0 items-center
                  justify-center rounded-full
                  text-muted transition-colors
                  hover:bg-white
                  hover:text-brand
                  focus-visible:ring-2
                  focus-visible:ring-brand
                  motion-reduce:transition-none
                "
              >
                <BrandIcon name="close" size={15} />
              </button>
            )}
          </div>

          <CategoryDropdown
            options={categoryOptions}
            value={selected}
            onChange={setSelected}
            disabled={loading || failed}
          />

          <button
            type="submit"
            disabled={loading || failed}
            className={`
              ${PRIMARY_BUTTON}
              bl-search-button
              !min-h-[60px] !rounded-[14px]
              !px-6
              disabled:cursor-not-allowed
              disabled:opacity-60
            `}
          >
            Explore treatments
            <BrandIcon name="arrow" size={19} />
          </button>
        </form>
      </section>

      {/* ================================================== */}
      {/* LIVE TREATMENT CATALOG */}
      {/* ================================================== */}

      <section
        id="categories"
        className="
          bl-container bl-section bl-discover
        "
        aria-labelledby="bl-discover-title"
      >
        <div className="bl-section-head">
          <div>
            <p className="bl-eyebrow">FIND YOUR FEEL-GOOD</p>

            <h2 id="bl-discover-title">Explore our treatments</h2>

            <p className="bl-section-description">
              Find the right treatment for your next salon visit.
            </p>
          </div>

          <Link
            to="/services"
            className="
              inline-flex min-h-11
              shrink-0 items-center gap-2
              rounded-xl border border-line
              bg-surface px-4 py-2.5
              text-sm font-semibold
              !text-brand
              transition-colors duration-200
              hover:border-brand-accent
              hover:bg-brand-soft
              motion-reduce:transition-none
            "
          >
            View all treatments
            <BrandIcon name="arrow" size={17} />
          </Link>
        </div>

        {/* Category filters */}
        {loading ? (
          <div
            aria-hidden="true"
            className="
              mb-5 flex animate-pulse
              flex-wrap gap-2
              motion-reduce:animate-none
            "
          >
            {[110, 85, 120, 95].map((width, index) => (
              <div
                key={index}
                style={{ width }}
                className="
                    h-[42px] rounded-full
                    bg-brand-soft
                  "
              />
            ))}
          </div>
        ) : (
          !failed && (
            <div
              className="bl-filter-row !gap-2"
              role="group"
              aria-label="Filter treatments"
            >
              {categoryOptions.map(({ value, label }) => {
                const active = applied.category === value;

                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectCategory(value)}
                    className={[
                      "bl-chip !min-h-[42px] !rounded-full !px-5",
                      "transition-colors duration-200",
                      "motion-reduce:transition-none",
                      active
                        ? "!border-brand !bg-brand !text-brand-on hover:!bg-brand-hover"
                        : "!border-line !bg-surface !text-muted hover:!border-brand-accent hover:!bg-brand-soft hover:!text-brand",
                    ].join(" ")}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )
        )}

        {/* Results summary */}
        <div
          className="
            mb-5 flex flex-wrap
            items-center justify-between gap-3
          "
        >
          <p role="status" aria-live="polite" className="text-sm text-muted">
            {loading
              ? "Loading treatments…"
              : failed
                ? "Treatments are currently unavailable."
                : `${results.length} ${
                    results.length === 1 ? "treatment" : "treatments"
                  }${hasFilter ? " found" : " available"}${
                    applied.query ? ` for “${applied.query}”` : ""
                  }`}
          </p>

          {!loading && !failed && hasFilter && (
            <button
              type="button"
              onClick={() => selectCategory("")}
              className="
                inline-flex items-center
                gap-1.5 rounded-lg
                px-2 py-1.5
                text-xs font-semibold
                text-brand hover:bg-brand-soft
              "
            >
              Clear filters
              <BrandIcon name="close" size={14} />
            </button>
          )}
        </div>

        {/* Catalog results */}
        <div aria-busy={loading}>
          {loading ? (
            <TreatmentSkeleton />
          ) : failed ? (
            <TreatmentState
              icon="info"
              title="Unable to load treatments"
              description={loadError}
              actionLabel="Try again"
              onAction={retryLoading}
            />
          ) : results.length === 0 ? (
            <TreatmentState
              title={
                hasFilter ? "No matching treatments" : "No treatments available"
              }
              description={
                hasFilter
                  ? "Try another keyword or select a different category."
                  : "Please check back later for available salon treatments."
              }
              actionLabel={hasFilter ? "Clear filters" : undefined}
              onAction={hasFilter ? () => selectCategory("") : undefined}
            />
          ) : (
            <>
              <div className="bl-category-grid">
                {visibleServices.map((service) => (
                  <TreatmentCard key={service.id} service={service} />
                ))}
              </div>

              {/* Progressive catalog display */}
              {visibleCount < results.length && (
                <div
                  className="
                    mt-8 flex flex-col
                    items-center gap-3
                  "
                >
                  <p className="text-xs font-medium text-muted">
                    Showing {visibleServices.length} of {results.length}{" "}
                    treatments
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((count) => count + DISPLAY_LIMIT)
                    }
                    className="
                      inline-flex min-h-11
                      items-center justify-center
                      gap-2 rounded-xl border
                      border-line bg-surface
                      px-6 py-3
                      text-sm font-semibold text-ink
                      transition-colors duration-200
                      hover:border-brand-accent
                      hover:bg-brand-soft
                      hover:text-brand
                      motion-reduce:transition-none
                    "
                  >
                    Show more treatments
                    <BrandIcon name="down" size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
