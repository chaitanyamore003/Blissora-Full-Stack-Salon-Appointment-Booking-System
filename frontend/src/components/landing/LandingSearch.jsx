import { useEffect, useId, useRef, useState } from "react";

import BrandIcon from "../brand/BrandIcon";

// ============================================================
// CATEGORY DROPDOWN
// ============================================================

function CategoryDropdown({
  value,
  categories = [],
  onChange,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);

  const listId = useId();
  const labelId = useId();

  const expanded = open && !disabled;

  // Supports both category objects and category-name strings.
  // All options are static; no API request is required.
  const categoryNames = [
    ...new Set(
      categories
        .map((item) => (typeof item === "string" ? item : item?.name))
        .filter((name) => typeof name === "string" && name.trim()),
    ),
  ];

  const options = [
    { label: "All categories", value: "" },

    ...categoryNames.map((name) => ({
      label: name,
      value: name,
    })),
  ];

  const selectedOption =
    options.find((option) => option.value === value) || options[0];

  // Close when clicking outside.
  useEffect(() => {
    if (!expanded) return;

    function handleOutside(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutside);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
    };
  }, [expanded]);

  // Close if the dropdown becomes disabled.
  useEffect(() => {
    if (disabled) {
      setOpen(false);
    }
  }, [disabled]);

  // Focus the selected option when opening.
  useEffect(() => {
    if (!expanded) return;

    const selected = listRef.current?.querySelector('[aria-selected="true"]');

    const first = listRef.current?.querySelector('[role="option"]');

    (selected || first)?.focus();
  }, [expanded]);

  function closeDropdown(restoreFocus = false) {
    setOpen(false);

    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }

  function selectOption(optionValue) {
    if (disabled) return;

    onChange(optionValue);
    closeDropdown(true);
  }

  function handleListKeyDown(event) {
    const items = Array.from(
      listRef.current?.querySelectorAll('[role="option"]') || [],
    );

    const currentIndex = items.indexOf(document.activeElement);

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();

        items[Math.min(currentIndex + 1, items.length - 1)]?.focus();
        break;

      case "ArrowUp":
        event.preventDefault();

        items[Math.max(currentIndex - 1, 0)]?.focus();
        break;

      case "Home":
        event.preventDefault();
        items[0]?.focus();
        break;

      case "End":
        event.preventDefault();
        items[items.length - 1]?.focus();
        break;

      case "Enter":
      case " ":
        event.preventDefault();

        if (currentIndex >= 0) {
          selectOption(options[currentIndex].value);
        }
        break;

      case "Escape":
        event.preventDefault();
        closeDropdown(true);
        break;

      case "Tab":
        closeDropdown();
        break;

      default:
        break;
    }
  }

  return (
    <div
      ref={containerRef}
      className="lp-search-category lp-category-dropdown"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          closeDropdown();
        }
      }}
    >
      {/* Dropdown trigger */}
      <button
        ref={triggerRef}
        type="button"
        className="lp-search-field lp-category-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-labelledby={labelId}
        onClick={() => setOpen((previous) => !previous)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }

          if (event.key === "Escape") {
            closeDropdown(true);
          }
        }}
      >
        <BrandIcon name="grid" size={23} />

        <span className="lp-search-input">
          <span id={labelId}>Treatment category</span>

          <span className="lp-category-value">{selectedOption.label}</span>
        </span>

        <span className="lp-category-chevron" data-open={expanded}>
          <BrandIcon name="down" size={17} />
        </span>
      </button>

      {/* Dropdown options */}
      {expanded && (
        <div
          id={listId}
          ref={listRef}
          role="listbox"
          aria-labelledby={labelId}
          className="lp-category-menu"
          onKeyDown={handleListKeyDown}
        >
          <div className="lp-category-menu-heading" aria-hidden="true">
            Select a category
          </div>

          {options.map((option) => {
            const selected = option.value === value;

            return (
              <div
                key={option.value}
                role="option"
                tabIndex={-1}
                aria-selected={selected}
                className={`
                  lp-category-option
                  ${selected ? "lp-category-selected" : ""}
                `}
                onClick={() => selectOption(option.value)}
              >
                <span>{option.label}</span>

                {selected && (
                  <span className="lp-category-check">
                    <BrandIcon name="check" size={15} />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================
// LANDING SEARCH
// ============================================================

export default function LandingSearch({
  query,
  category,
  categories = [],
  onQueryChange,
  onCategoryChange,
  onSearch,
  loading = false,
  error = null,
}) {
  const disabled = loading || Boolean(error);

  function handleSubmit(event) {
    event.preventDefault();

    if (!disabled) {
      onSearch();
    }
  }

  return (
    <div className="lp-container">
      <form
        className="lp-search"
        role="search"
        onSubmit={handleSubmit}
        aria-label="Search salon treatments"
      >
        {/* Search input */}
        <label className="lp-search-field">
          <BrandIcon name="search" size={24} />

          <span className="lp-search-input">
            <span>What are you looking for?</span>

            <input
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Haircut, massage, manicure..."
              autoComplete="off"
            />
          </span>
        </label>

        {/* Static category dropdown */}
        <CategoryDropdown
          value={category}
          categories={categories}
          onChange={onCategoryChange}
          disabled={disabled}
        />

        {/* Search button */}
        <button
          type="submit"
          className="lp-btn lp-btn-dark"
          disabled={disabled}
        >
          Search treatments
          <BrandIcon name="arrow" size={19} />
        </button>
      </form>
    </div>
  );
}
