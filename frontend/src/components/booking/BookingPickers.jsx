import { useEffect, useId, useRef, useState } from "react";

import BrandIcon from "../brand/BrandIcon";
import { getServiceArtwork } from "../../utils/serviceImages";

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-brand
  focus-visible:ring-offset-2 focus-visible:ring-offset-surface
`;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const monthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const dayFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// ============================================================
// SHARED DATE HELPERS
// ============================================================

function pad(value) {
  return String(value).padStart(2, "0");
}

function toUTCDate(value) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day || 1));
}

function toDateKey(date) {
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
  ].join("-");
}

function addDays(value, amount) {
  const date = toUTCDate(value);
  date.setUTCDate(date.getUTCDate() + amount);
  return toDateKey(date);
}

function addMonths(monthKey, amount) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + amount, 1));

  return toDateKey(date).slice(0, 7);
}

function daysInMonth(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function dateInMonth(monthKey, day) {
  return `${monthKey}-${pad(day)}`;
}

function getMonthCells(monthKey) {
  const firstDay = toUTCDate(`${monthKey}-01`).getUTCDay();
  const offset = (firstDay + 6) % 7;

  const days = Array.from({ length: daysInMonth(monthKey) }, (_, index) =>
    dateInMonth(monthKey, index + 1),
  );

  return [...Array(offset).fill(null), ...days];
}

function getISTToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const value = (type) => parts.find((part) => part.type === type)?.value;

  return `${value("year")}-${value("month")}-${value("day")}`;
}

// ============================================================
// TREATMENT SELECTOR
// ============================================================

export function ServicePicker({
  services = [],
  value = "",
  onChange,
  formatPrice,
  formatDuration,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  const listId = useId();

  const selected = services.find(
    (service) => String(service.id) === String(value),
  );

  const selectedArtwork = selected ? getServiceArtwork(selected) : null;

  useEffect(() => {
    if (!open) return;

    function handleOutside(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (open) {
      optionRefs.current[activeIndex]?.focus();
    }
  }, [open, activeIndex]);

  function openPicker() {
    if (disabled || !services.length) return;

    const selectedIndex = services.findIndex(
      (service) => String(service.id) === String(value),
    );

    setActiveIndex(Math.max(selectedIndex, 0));
    setOpen(true);
  }

  function selectService(service) {
    onChange(String(service.id));
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleListKeyDown(event) {
    let nextIndex = null;

    if (event.key === "ArrowDown") {
      nextIndex = (activeIndex + 1) % services.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = (activeIndex - 1 + services.length) % services.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = services.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setActiveIndex(nextIndex);
    }
  }

  return (
    <div ref={rootRef} className="relative z-30 min-w-0">
      <span
        id={`${listId}-label`}
        className="mb-2 block text-sm font-semibold text-ink"
      >
        Treatment
      </span>

      {/* Styled dropdown trigger */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || !services.length}
        aria-labelledby={`${listId}-label`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openPicker())}
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            openPicker();
          }
        }}
        className={[
          FOCUS,
          "flex min-h-[76px] w-full min-w-0 items-center gap-3",
          "rounded-2xl border bg-canvas px-3.5 py-3 text-left",
          "transition-colors duration-200",
          "hover:border-brand-accent",
          "disabled:cursor-not-allowed disabled:opacity-60",
          "motion-reduce:transition-none",
          open ? "border-brand ring-2 ring-brand/10" : "border-line",
        ].join(" ")}
      >
        {/* Selected service artwork */}
        <span
          className="
            flex h-12 w-12 shrink-0 items-center
            justify-center overflow-hidden rounded-xl
            bg-brand-soft text-brand-text
          "
        >
          {selectedArtwork ? (
            <img
              src={selectedArtwork}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <BrandIcon name="scissors" size={23} />
          )}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            {selected
              ? selected.category || "Salon treatment"
              : "Select a service"}
          </span>

          <span
            className={[
              "truncate text-sm font-bold",
              selected ? "text-ink" : "text-muted",
            ].join(" ")}
          >
            {selected?.name || "Choose your treatment"}
          </span>

          {selected && (
            <span className="text-xs font-medium text-brand-text">
              {formatPrice(selected.price)}
            </span>
          )}
        </span>

        <span
          className="
            flex h-9 w-9 shrink-0 items-center
            justify-center rounded-xl border
            border-line bg-surface text-muted
          "
        >
          <BrandIcon
            name="down"
            size={17}
            className={[
              "transition-transform duration-200",
              open ? "rotate-180 text-brand-text" : "",
            ].join(" ")}
          />
        </span>
      </button>

      {/* Custom dropdown menu */}
      {open && (
        <div
          className="
            absolute inset-x-0 top-full z-50 mt-2
            overflow-hidden rounded-2xl border border-line
            bg-surface shadow-floating
          "
        >
          <div
            className="
              flex items-center justify-between gap-3
              border-b border-line bg-canvas px-4 py-3
            "
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Available treatments
            </span>

            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-bold text-brand-text">
              {services.length} services
            </span>
          </div>

          <div
            id={listId}
            role="listbox"
            aria-label="Available treatments"
            onKeyDown={handleListKeyDown}
            className="
              max-h-[330px] space-y-1 overflow-y-auto
              overscroll-contain p-2
              [scrollbar-width:thin]
            "
          >
            {services.map((service, index) => {
              const active = String(service.id) === String(value);
              const artwork = getServiceArtwork(service);

              return (
                <button
                  key={service.id}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  role="option"
                  aria-selected={active}
                  tabIndex={activeIndex === index ? 0 : -1}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => selectService(service)}
                  className={[
                    FOCUS,
                    "flex w-full min-w-0 items-center gap-3",
                    "rounded-xl border px-3 py-2.5 text-left",
                    "transition-colors duration-150",
                    "motion-reduce:transition-none",
                    active
                      ? "border-brand/20 bg-brand-soft"
                      : "border-transparent hover:bg-canvas",
                  ].join(" ")}
                >
                  <span
                    className="
                      flex h-12 w-12 shrink-0 items-center
                      justify-center overflow-hidden rounded-lg
                      bg-brand-soft text-brand-text
                    "
                  >
                    {artwork ? (
                      <img
                        src={artwork}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <BrandIcon name="scissors" size={21} />
                    )}
                  </span>

                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate text-sm font-semibold text-ink">
                      {service.name}
                    </span>

                    <span className="truncate text-[11px] text-muted">
                      {[
                        service.category,
                        formatDuration?.(service.durationMinutes),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>

                    <span className="text-xs font-bold text-brand-text">
                      {formatPrice(service.price)}
                    </span>
                  </span>

                  {active && (
                    <span
                      className="
                        flex h-7 w-7 shrink-0 items-center
                        justify-center rounded-full bg-brand
                        text-brand-on
                      "
                    >
                      <BrandIcon name="check" size={15} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// DATE PICKER
// ============================================================

export function BookingDatePicker({
  value,
  minDate,
  maxDate,
  onChange,
  formatDate,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() =>
    (value || minDate).slice(0, 7),
  );

  const [focusedDate, setFocusedDate] = useState(() => value || minDate);

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const calendarRef = useRef(null);

  const calendarId = useId();

  const today = getISTToday();

  const minMonth = minDate.slice(0, 7);
  const maxMonth = maxDate.slice(0, 7);

  const previousDisabled = viewMonth <= minMonth;
  const nextDisabled = viewMonth >= maxMonth;

  const monthLabel = monthFormatter.format(toUTCDate(`${viewMonth}-01`));

  const cells = getMonthCells(viewMonth);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;

    const focused = calendarRef.current?.querySelector('[data-focused="true"]');

    focused?.focus();
  }, [open, focusedDate, viewMonth]);

  function openCalendar() {
    if (disabled) return;

    const selectedDate = value || minDate;

    setFocusedDate(selectedDate);
    setViewMonth(selectedDate.slice(0, 7));
    setOpen(true);
  }

  function selectDate(date) {
    if (date < minDate || date > maxDate) return;

    onChange(date);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function changeMonth(amount) {
    const nextMonth = addMonths(viewMonth, amount);

    if (nextMonth < minMonth || nextMonth > maxMonth) return;

    const day = Number(focusedDate.slice(8, 10)) || 1;

    let nextDate = dateInMonth(
      nextMonth,
      Math.min(day, daysInMonth(nextMonth)),
    );

    if (nextDate < minDate) nextDate = minDate;
    if (nextDate > maxDate) nextDate = maxDate;

    setViewMonth(nextMonth);
    setFocusedDate(nextDate);
  }

  function moveFocus(date, amount) {
    const nextDate = addDays(date, amount);

    if (nextDate < minDate || nextDate > maxDate) return;

    setFocusedDate(nextDate);
    setViewMonth(nextDate.slice(0, 7));
  }

  function handleDayKeyDown(event, date) {
    const movements = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };

    if (Object.prototype.hasOwnProperty.call(movements, event.key)) {
      event.preventDefault();
      moveFocus(date, movements[event.key]);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      changeMonth(-1);
    } else if (event.key === "PageDown") {
      event.preventDefault();
      changeMonth(1);
    }
  }

  return (
    <div ref={rootRef} className="relative z-20 min-w-0">
      <span
        id={`${calendarId}-label`}
        className="mb-2 block text-sm font-semibold text-ink"
      >
        Appointment date
      </span>

      {/* Themed date field */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-labelledby={`${calendarId}-label`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={calendarId}
        onClick={() => (open ? setOpen(false) : openCalendar())}
        className={[
          FOCUS,
          "flex min-h-[70px] w-full min-w-0 items-center gap-3",
          "rounded-2xl border bg-canvas px-4 py-3 text-left",
          "transition-colors duration-200",
          "hover:border-brand-accent",
          "disabled:cursor-not-allowed disabled:opacity-60",
          "motion-reduce:transition-none",
          open ? "border-brand ring-2 ring-brand/10" : "border-line",
        ].join(" ")}
      >
        <span
          className="
            flex h-11 w-11 shrink-0 items-center
            justify-center rounded-xl bg-brand-soft
            text-brand-text
          "
        >
          <BrandIcon name="calendar" size={21} />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Your visit
          </span>

          <span className="truncate text-sm font-bold text-ink">
            {formatDate(value)}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2 text-muted">
          <span className="hidden text-[10px] font-semibold uppercase sm:block">
            IST
          </span>

          <BrandIcon
            name="down"
            size={17}
            className={[
              "transition-transform duration-200",
              open ? "rotate-180 text-brand-text" : "",
            ].join(" ")}
          />
        </span>
      </button>

      {/* Calendar popover */}
      {open && (
        <div
          id={calendarId}
          role="dialog"
          aria-label="Choose appointment date"
          className="
            absolute left-0 top-full z-50 mt-2
            w-full max-w-[370px] min-w-0
            rounded-2xl border border-line
            bg-surface p-4 shadow-floating
            sm:p-5
          "
        >
          {/* Month navigation */}
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span
                className="
                  text-[10px] font-bold uppercase
                  tracking-wider text-brand-text
                "
              >
                Select a date
              </span>

              <h3
                className="
                  font-display text-base font-extrabold
                  text-ink sm:text-lg
                "
                aria-live="polite"
              >
                {monthLabel}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={previousDisabled}
                aria-label="Previous month"
                onClick={() => changeMonth(-1)}
                className={`
                  ${FOCUS}
                  flex h-9 w-9 items-center justify-center
                  rounded-xl border border-line bg-canvas
                  text-ink transition-colors
                  hover:border-brand hover:bg-brand-soft
                  disabled:cursor-not-allowed disabled:opacity-30
                `}
              >
                <BrandIcon name="chevron" size={17} className="rotate-180" />
              </button>

              <button
                type="button"
                disabled={nextDisabled}
                aria-label="Next month"
                onClick={() => changeMonth(1)}
                className={`
                  ${FOCUS}
                  flex h-9 w-9 items-center justify-center
                  rounded-xl border border-line bg-canvas
                  text-ink transition-colors
                  hover:border-brand hover:bg-brand-soft
                  disabled:cursor-not-allowed disabled:opacity-30
                `}
              >
                <BrandIcon name="chevron" size={17} />
              </button>
            </div>
          </div>

          {/* Weekday labels */}
          <div className="mb-2 grid grid-cols-7 gap-1">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="
                  py-2 text-center text-[10px]
                  font-bold uppercase text-muted
                "
              >
                {day}
              </span>
            ))}
          </div>

          {/* Calendar days */}
          <div
            ref={calendarRef}
            role="group"
            aria-label={`Dates in ${monthLabel}`}
            className="grid grid-cols-7 gap-1"
          >
            {cells.map((date, index) => {
              if (!date) {
                return <span key={`empty-${index}`} aria-hidden="true" />;
              }

              const selected = date === value;
              const isToday = date === today;

              const unavailable = date < minDate || date > maxDate;

              return (
                <button
                  key={date}
                  type="button"
                  disabled={unavailable}
                  data-focused={date === focusedDate ? "true" : undefined}
                  aria-label={dayFormatter.format(toUTCDate(date))}
                  aria-pressed={selected}
                  aria-current={isToday ? "date" : undefined}
                  tabIndex={date === focusedDate ? 0 : -1}
                  onClick={() => selectDate(date)}
                  onKeyDown={(event) => handleDayKeyDown(event, date)}
                  className={[
                    FOCUS,
                    "relative flex aspect-square min-h-[36px]",
                    "items-center justify-center rounded-xl",
                    "text-xs font-semibold tabular-nums",
                    "transition-colors duration-150",
                    "motion-reduce:transition-none",
                    unavailable
                      ? "cursor-not-allowed text-muted/30"
                      : selected
                        ? "bg-brand !text-brand-on shadow-sm"
                        : "text-ink hover:bg-brand-soft hover:text-brand-text",
                    isToday && !selected
                      ? "border border-brand/50 text-brand-text"
                      : "",
                  ].join(" ")}
                >
                  {Number(date.slice(8, 10))}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
            <span className="inline-flex items-center gap-2 text-[11px] text-muted">
              <span className="h-2 w-2 rounded-full bg-brand" />
              Selected date
            </span>

            <span className="text-[11px] font-medium text-muted">
              Times shown in IST
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
