import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  getAdminServices,
  createAdminService,
  updateAdminService,
  updateAdminServiceStatus,
} from "../../api/admin.api";

import { getErrorInfo } from "../../api/client.api";
import { useToast } from "../../context/ToastContext";

import BrandIcon from "../../components/brand/BrandIcon";
import Button from "../../components/shared/Button";
import FormError from "../../components/auth/FormError";

import { formatPrice, formatDuration } from "../../utils/booking";

const PAGE_SIZE = 10;

// ============================================================
// STYLES
// ============================================================

const CARD = `
  min-w-0 rounded-panel border border-line
  bg-surface p-5 text-ink
  shadow-card sm:p-6
`;

const FIELD = `
  block min-h-[46px] w-full min-w-0
  rounded-xl border border-line
  bg-canvas px-4 py-3
  font-sans text-sm text-ink
  caret-brand placeholder:text-placeholder
  transition-colors duration-200
  hover:border-line-strong
  focus:border-brand
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
  disabled:cursor-not-allowed
  disabled:opacity-50
  motion-reduce:transition-none
`;

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-brand
  focus-visible:ring-offset-2
  focus-visible:ring-offset-surface
`;

// ============================================================
// HELPERS
// ============================================================

function parseInteger(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function errorMessage(error, fallback) {
  return (
    (error?.response ? getErrorInfo(error).message : error?.message) || fallback
  );
}

function formatAmount(value) {
  if (value == null || String(value).trim() === "") {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? formatPrice(amount) : "—";
}

function formatBuffer(value) {
  const minutes = parseInteger(value);

  return minutes === null ? "—" : `${minutes} min`;
}

// ============================================================
// REFRESH ICON
// ============================================================

function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d="M20 11a8 8 0 1 0-2 6" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}

// ============================================================
// SERVICE STATUS
// ============================================================

function ServiceStatus({ isActive }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        px-3 py-1.5 text-xs font-semibold
        ${
          isActive === true
            ? "bg-success-soft text-success"
            : isActive === false
              ? "bg-danger-soft text-danger"
              : "bg-secondary text-muted"
        }
      `}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {isActive === true
        ? "Active"
        : isActive === false
          ? "Inactive"
          : "Unknown"}
    </span>
  );
}

// ============================================================
// INFORMATION NOTICE
// ============================================================

function InformationNotice({ title, children }) {
  return (
    <div
      className="
        flex min-w-0 items-start gap-3
        rounded-xl border border-brand/10
        bg-brand-soft p-4
      "
    >
      <BrandIcon
        name="info"
        size={19}
        className="mt-0.5 shrink-0 text-brand-text"
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        {title && <p className="text-xs font-bold text-brand-text">{title}</p>}

        <p className="text-xs leading-6 text-muted">{children}</p>
      </div>
    </div>
  );
}

// ============================================================
// SERVICE THUMBNAIL
// ============================================================

function ServiceThumbnail({ service, large = false }) {
  const [failedUrl, setFailedUrl] = useState(null);

  const imageUrl = service.imageUrl;

  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl;

  return (
    <div
      className={`
        flex shrink-0 items-center justify-center
        overflow-hidden rounded-xl border border-line
        bg-brand-soft text-brand-text
        ${large ? "h-16 w-16" : "h-12 w-12"}
      `}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        <BrandIcon name="scissors" size={large ? 28 : 23} />
      )}
    </div>
  );
}

// ============================================================
// ACTIVATION SWITCH
// ============================================================

function ActivationSwitch({ checked, disabled, onChange }) {
  return (
    <label
      className={`
        flex min-w-0 items-center
        justify-between gap-4
        rounded-xl border p-4
        transition-colors duration-200
        motion-reduce:transition-none
        ${
          checked
            ? "border-success/20 bg-success-soft"
            : "border-line bg-canvas"
        }
        ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
      `}
    >
      <span className="flex min-w-0 items-start gap-3">
        <span
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center rounded-xl
            ${checked ? "bg-surface text-success" : "bg-secondary text-muted"}
          `}
        >
          <BrandIcon name={checked ? "check" : "lock"} size={20} />
        </span>

        <span className="flex min-w-0 flex-col gap-1.5">
          <span
            className={`
              text-sm font-semibold
              ${checked ? "text-success" : "text-ink"}
            `}
          >
            Activate service immediately
          </span>

          <span className="text-xs leading-5 text-muted">
            Active services can appear in the public treatment catalog.
          </span>
        </span>
      </span>

      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
          aria-label="Activate service immediately"
        />

        <span
          aria-hidden="true"
          className="
            relative h-7 w-12 rounded-full
            bg-line-strong
            transition-colors duration-200
            peer-checked:bg-brand
            peer-focus-visible:ring-2
            peer-focus-visible:ring-brand
            peer-focus-visible:ring-offset-2
            peer-focus-visible:ring-offset-surface
            motion-reduce:transition-none
          "
        >
          <span
            className={`
              absolute left-1 top-1
              h-5 w-5 rounded-full shadow-sm
              transition-transform duration-200
              motion-reduce:transition-none
              ${checked ? "translate-x-5 bg-black" : "translate-x-0 bg-white"}
            `}
          />
        </span>
      </span>
    </label>
  );
}

// ============================================================
// CREATE / EDIT SERVICE FORM
// ============================================================

function ServiceForm({ service, busy, error, onSave, onCancel }) {
  const editing = Boolean(service);

  const [values, setValues] = useState({
    name: service?.name ?? "",
    description: service?.description ?? "",
    category: service?.category ?? "",
    price: service?.price ?? "",
    durationMinutes: service?.durationMinutes ?? "",
    bufferMinutes: service?.bufferMinutes ?? 0,
    imageUrl: service?.imageUrl ?? "",
    isActive: service?.isActive ?? true,
  });

  const [validationError, setValidationError] = useState("");

  function updateField(field, value) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setValidationError("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    const name = values.name.trim();
    const category = values.category.trim();

    const price = Number(values.price);

    const durationMinutes = parseInteger(values.durationMinutes);

    const bufferMinutes = parseInteger(values.bufferMinutes);

    if (!name || !category) {
      setValidationError("Service name and category are required.");

      return;
    }

    if (
      String(values.price).trim() === "" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      setValidationError("Enter a valid price greater than zero.");

      return;
    }

    if (!durationMinutes || bufferMinutes === null) {
      setValidationError("Enter a positive duration and a valid buffer time.");

      return;
    }

    const description = values.description.trim();
    const imageUrl = values.imageUrl.trim();

    const payload = {
      name,
      category,
      price,
      durationMinutes,
      bufferMinutes,

      ...(description && { description }),
      ...(imageUrl && { imageUrl }),

      ...(!editing && {
        isActive: values.isActive,
      }),
    };

    setValidationError("");

    void onSave(payload);
  }

  const duration = parseInteger(values.durationMinutes);
  const buffer = parseInteger(values.bufferMinutes);

  const totalTime = duration > 0 && buffer !== null ? duration + buffer : null;

  return (
    <form onSubmit={handleSubmit} className={`${CARD} flex flex-col gap-6`}>
      {/* Form heading */}

      <header className="flex items-start gap-4">
        <ServiceThumbnail
          service={{
            imageUrl: values.imageUrl.trim(),
          }}
          large
        />

        <div className="flex min-w-0 flex-col gap-2">
          <span
            className="
              text-[10px] font-bold uppercase
              tracking-[0.14em] text-brand-text
            "
          >
            TREATMENT CATALOG
          </span>

          <h2
            className="
              font-display !text-2xl
              !font-extrabold !tracking-tight !text-ink
            "
          >
            {editing ? "Edit treatment" : "Create treatment"}

            <span className="text-brand">.</span>
          </h2>

          <p className="text-sm leading-6 text-muted">
            {editing
              ? "Update the treatment information and booking configuration."
              : "Add a new treatment to the Blissora service catalog."}
          </p>
        </div>
      </header>

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-6">
        {/* Basic information */}

        <section className="flex min-w-0 flex-col gap-4">
          <h3 className="!text-sm !font-bold !text-ink">Basic information</h3>

          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">
                Service name
                <span className="ml-1 text-brand-text">*</span>
              </span>

              <input
                required
                value={values.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="e.g. Signature haircut"
                className={FIELD}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">
                Category
                <span className="ml-1 text-brand-text">*</span>
              </span>

              <input
                required
                value={values.category}
                onChange={(event) =>
                  updateField("category", event.target.value)
                }
                placeholder="e.g. Hair care"
                className={FIELD}
              />
            </label>
          </div>

          <label className="flex min-w-0 flex-col gap-2">
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">
                Description
              </span>

              <span className="text-xs text-muted">Optional</span>
            </span>

            <textarea
              rows={4}
              value={values.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Describe the treatment..."
              className={`${FIELD} resize-y leading-6`}
            />
          </label>
        </section>

        {/* Pricing and scheduling configuration */}

        <section className="flex min-w-0 flex-col gap-4 border-t border-line pt-5">
          <div className="flex flex-col gap-1.5">
            <h3 className="!text-sm !font-bold !text-ink">
              Pricing and duration
            </h3>

            <p className="text-xs leading-5 text-muted">
              Configure the treatment price, service duration and reserved
              buffer time.
            </p>
          </div>

          <div className="grid min-w-0 gap-4 sm:grid-cols-3">
            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">
                Price (₹)
                <span className="ml-1 text-brand-text">*</span>
              </span>

              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={values.price}
                onChange={(event) => updateField("price", event.target.value)}
                placeholder="499"
                className={FIELD}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">
                Duration (min)
                <span className="ml-1 text-brand-text">*</span>
              </span>

              <input
                required
                type="number"
                min="1"
                step="1"
                value={values.durationMinutes}
                onChange={(event) =>
                  updateField("durationMinutes", event.target.value)
                }
                placeholder="30"
                className={FIELD}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-2">
              <span className="text-sm font-semibold text-ink">
                Buffer (min)
                <span className="ml-1 text-brand-text">*</span>
              </span>

              <input
                required
                type="number"
                min="0"
                step="1"
                value={values.bufferMinutes}
                onChange={(event) =>
                  updateField("bufferMinutes", event.target.value)
                }
                className={FIELD}
              />
            </label>
          </div>

          {/* Live booking duration summary */}

          <div
            className="
              flex flex-wrap items-center
              justify-between gap-4
              rounded-card border border-line
              bg-canvas p-4
            "
          >
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="
                  flex h-10 w-10 shrink-0
                  items-center justify-center rounded-xl
                  bg-brand-soft text-brand-text
                "
              >
                <BrandIcon name="clock" size={21} />
              </span>

              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm font-semibold text-ink">
                  Total reserved time
                </p>

                <p className="text-xs leading-5 text-muted">
                  Treatment duration + buffer time
                </p>
              </div>
            </div>

            <p className="text-xl font-extrabold tabular-nums text-brand-text">
              {totalTime === null ? "—" : formatDuration(totalTime)}
            </p>
          </div>

          <InformationNotice title="Buffer time">
            Buffer time reserves additional preparation or cleanup time after
            the treatment.
          </InformationNotice>
        </section>

        {/* Treatment image */}

        <section className="flex min-w-0 flex-col gap-4 border-t border-line pt-5">
          <h3 className="!text-sm !font-bold !text-ink">Treatment image</h3>

          <label className="flex min-w-0 flex-col gap-2">
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">Image URL</span>

              <span className="text-xs text-muted">Optional</span>
            </span>

            <input
              type="url"
              value={values.imageUrl}
              onChange={(event) => updateField("imageUrl", event.target.value)}
              placeholder="https://example.com/treatment.jpg"
              className={FIELD}
            />

            <span className="text-xs leading-5 text-muted">
              Enter an existing image URL. No image upload is required.
            </span>
          </label>

          {editing && (
            <InformationNotice>
              Existing descriptions and image URLs are retained if their fields
              are left blank.
            </InformationNotice>
          )}
        </section>

        {/* Initial service availability */}

        {!editing && (
          <section className="flex flex-col gap-4 border-t border-line pt-5">
            <h3 className="!text-sm !font-bold !text-ink">
              Catalog availability
            </h3>

            <ActivationSwitch
              checked={values.isActive}
              disabled={busy}
              onChange={(checked) => updateField("isActive", checked)}
            />
          </section>
        )}
      </fieldset>

      <FormError message={validationError || error} />

      {/* Form actions */}

      <footer
        className="
          flex flex-col gap-3
          border-t border-line pt-5
          sm:flex-row sm:items-center
        "
      >
        <Button type="submit" loading={busy} disabled={busy}>
          {!busy && <BrandIcon name="check" size={17} />}

          {busy
            ? "Saving treatment..."
            : editing
              ? "Save changes"
              : "Create treatment"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </footer>
    </form>
  );
}

// ============================================================
// SERVICE FILTERS
// ============================================================

function ServiceFilters({ search, status, disabled, onApply }) {
  const [query, setQuery] = useState(search);
  const [active, setActive] = useState(status);

  const activeCount = Number(Boolean(search)) + Number(Boolean(status));

  function handleSubmit(event) {
    event.preventDefault();

    if (disabled) return;

    onApply({
      search: query.trim(),
      status: active,
      page: 1,
    });
  }

  function reset() {
    if (disabled) return;

    setQuery("");
    setActive("");

    onApply({
      search: "",
      status: "",
      page: 1,
    });
  }

  return (
    <form onSubmit={handleSubmit} className={`${CARD} flex flex-col gap-5`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center rounded-xl
              bg-brand-soft text-brand-text
            "
          >
            <BrandIcon name="search" size={22} />
          </span>

          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 className="font-display !text-lg !font-extrabold !text-ink">
              Search and filter treatments
            </h2>

            <p className="text-xs leading-5 text-muted">
              Find treatments by search query and catalog availability.
            </p>
          </div>
        </div>

        {activeCount > 0 && (
          <span
            className="
              rounded-full bg-brand-soft
              px-3 py-1.5 text-xs
              font-semibold text-brand-text
            "
          >
            {activeCount} active {activeCount === 1 ? "filter" : "filters"}
          </span>
        )}
      </header>

      <div className="grid min-w-0 gap-4 sm:grid-cols-[2fr_1fr]">
        {/* Search field */}

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            Search treatments
          </span>

          <span className="relative min-w-0">
            <BrandIcon
              name="search"
              size={18}
              className="
                pointer-events-none absolute
                left-4 top-1/2 -translate-y-1/2
                text-muted
              "
            />

            <input
              type="search"
              value={query}
              disabled={disabled}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search treatments..."
              className={`${FIELD} pl-11`}
            />
          </span>
        </label>

        {/* Status dropdown */}

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-semibold text-ink">Service status</span>

          <span className="relative min-w-0">
            <select
              value={active}
              disabled={disabled}
              onChange={(event) => setActive(event.target.value)}
              className={`
                ${FIELD}
                appearance-none pr-10
                [&>option]:bg-surface
                [&>option]:text-ink
              `}
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>

            <span
              aria-hidden="true"
              className="
                pointer-events-none absolute
                inset-y-0 right-4
                flex items-center text-muted
              "
            >
              <BrandIcon name="down" size={17} />
            </span>
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button type="submit" disabled={disabled}>
          <BrandIcon name="search" size={17} />
          Apply filters
        </Button>

        <Button variant="secondary" disabled={disabled} onClick={reset}>
          Reset filters
        </Button>
      </div>
    </form>
  );
}

// ============================================================
// SERVICE MANAGEMENT ACTIONS
// ============================================================

function ServiceActions({ service, disabled, onEdit, onStatusChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        onClick={() => onEdit(service)}
        aria-label={`Edit ${service.name}`}
      >
        Edit
      </Button>

      {typeof service.isActive === "boolean" && (
        <Button
          variant={service.isActive ? "danger" : "secondary"}
          size="sm"
          disabled={disabled}
          onClick={() => onStatusChange(service)}
          aria-label={`${
            service.isActive ? "Deactivate" : "Activate"
          } ${service.name}`}
          className={
            !service.isActive
              ? "!border-success/20 !bg-success-soft !text-success hover:!border-success"
              : ""
          }
        >
          {service.isActive ? "Deactivate" : "Activate"}
        </Button>
      )}
    </div>
  );
}

// ============================================================
// DESKTOP SERVICE TABLE
// ============================================================

function ServiceTable({ services, disabled, onEdit, onStatusChange }) {
  return (
    <div
      className="
        hidden min-w-0 overflow-hidden
        rounded-panel border border-line
        bg-surface shadow-card lg:block
      "
    >
      <div
        role="region"
        aria-label="Treatment catalog table"
        tabIndex={0}
        className={`${FOCUS} overflow-x-auto`}
      >
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-line bg-secondary">
            <tr>
              {[
                "Treatment",
                "Price",
                "Duration",
                "Buffer",
                "Status",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="
                    whitespace-nowrap px-4 py-4
                    text-[11px] font-bold uppercase
                    tracking-wider text-muted
                  "
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {services.map((service) => (
              <tr
                key={service.id}
                className="
                  transition-colors duration-150
                  hover:bg-secondary/60
                  motion-reduce:transition-none
                "
              >
                {/* Treatment identity */}

                <td className="px-4 py-5 align-middle">
                  <div className="flex min-w-[180px] items-center gap-3">
                    <ServiceThumbnail service={service} />

                    <div className="flex min-w-0 flex-col gap-1.5">
                      <span className="break-words font-semibold text-ink">
                        {service.name}
                      </span>

                      <span className="text-xs font-medium text-brand-text">
                        {service.category || "Uncategorized"}
                      </span>

                      <span className="text-[11px] text-muted">
                        Service #{service.id}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Price */}

                <td className="whitespace-nowrap px-4 py-5 align-middle font-bold tabular-nums text-ink">
                  {formatAmount(service.price)}
                </td>

                {/* Duration */}

                <td className="whitespace-nowrap px-4 py-5 align-middle">
                  <div className="flex items-center gap-2">
                    <BrandIcon name="clock" size={15} className="text-muted" />

                    <span className="text-xs font-medium text-ink">
                      {formatDuration(parseInteger(service.durationMinutes))}
                    </span>
                  </div>
                </td>

                {/* Buffer */}

                <td className="whitespace-nowrap px-4 py-5 align-middle text-xs text-muted">
                  {formatBuffer(service.bufferMinutes)}
                </td>

                {/* Availability */}

                <td className="px-4 py-5 align-middle">
                  <ServiceStatus isActive={service.isActive} />
                </td>

                {/* Actions */}

                <td className="px-4 py-5 align-middle">
                  <ServiceActions
                    service={service}
                    disabled={disabled}
                    onEdit={onEdit}
                    onStatusChange={onStatusChange}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================
// MOBILE SERVICE CARD
// ============================================================

function ServiceCard({ service, disabled, onEdit, onStatusChange }) {
  return (
    <article className={`${CARD} flex flex-col gap-5`}>
      {/* Treatment identity */}

      <div className="flex min-w-0 items-start gap-4">
        <ServiceThumbnail service={service} large />

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold text-brand-text">
            {service.category || "Uncategorized"}
          </span>

          <h3
            className="
              break-words font-display
              !text-lg !font-extrabold !text-ink
            "
          >
            {service.name}
          </h3>

          <span className="text-xs text-muted">Service #{service.id}</span>
        </div>
      </div>

      {/* Availability */}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted">Catalog availability</span>

        <ServiceStatus isActive={service.isActive} />
      </div>

      {/* Treatment pricing */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-muted">Treatment price</span>

          <span className="font-display text-2xl font-extrabold tabular-nums text-ink">
            {formatAmount(service.price)}
          </span>
        </div>

        <span className="text-xs font-medium text-muted">INR</span>
      </div>

      {/* Scheduling configuration */}

      <div className="grid grid-cols-2 gap-3">
        <div
          className="
            flex min-w-0 flex-col gap-2
            rounded-xl border border-line
            bg-canvas p-3
          "
        >
          <span className="flex items-center gap-2 text-xs text-muted">
            <BrandIcon name="clock" size={15} className="text-brand-text" />
            Duration
          </span>

          <span className="text-sm font-bold text-ink">
            {formatDuration(parseInteger(service.durationMinutes))}
          </span>
        </div>

        <div
          className="
            flex min-w-0 flex-col gap-2
            rounded-xl border border-line
            bg-canvas p-3
          "
        >
          <span className="flex items-center gap-2 text-xs text-muted">
            <BrandIcon name="clock" size={15} className="text-muted" />
            Buffer time
          </span>

          <span className="text-sm font-bold text-ink">
            {formatBuffer(service.bufferMinutes)}
          </span>
        </div>
      </div>

      {/* Management actions */}

      <footer className="mt-auto border-t border-line pt-4">
        <ServiceActions
          service={service}
          disabled={disabled}
          onEdit={onEdit}
          onStatusChange={onStatusChange}
        />
      </footer>
    </article>
  );
}

// ============================================================
// RESPONSIVE SERVICE RESULTS
// ============================================================

function ServiceResults({ services, disabled, onEdit, onStatusChange }) {
  return (
    <>
      <ServiceTable
        services={services}
        disabled={disabled}
        onEdit={onEdit}
        onStatusChange={onStatusChange}
      />

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:hidden">
        {services.map((service) => (
          <ServiceCard
            key={service.id}
            service={service}
            disabled={disabled}
            onEdit={onEdit}
            onStatusChange={onStatusChange}
          />
        ))}
      </div>
    </>
  );
}

// ============================================================
// SERVICE STATUS CONFIRMATION
// ============================================================

function StatusConfirmation({ service, busy, error, onConfirm, onCancel }) {
  const activating = !service.isActive;

  return (
    <section
      className={`
        ${CARD}
        flex flex-col gap-5
        ${activating ? "!border-success/20" : "!border-danger/20"}
      `}
    >
      <header className="flex items-start gap-4">
        <span
          className={`
            flex h-12 w-12 shrink-0
            items-center justify-center rounded-xl
            ${
              activating
                ? "bg-success-soft text-success"
                : "bg-danger-soft text-danger"
            }
          `}
        >
          <BrandIcon name={activating ? "check" : "lock"} size={24} />
        </span>

        <div className="flex min-w-0 flex-col gap-2">
          <h2
            className={`
              font-display !text-xl !font-extrabold
              ${activating ? "!text-ink" : "!text-danger"}
            `}
          >
            {activating ? "Activate treatment?" : "Deactivate treatment?"}
          </h2>

          <p className="text-sm leading-6 text-muted">
            {activating
              ? "Make this treatment available in the active catalog."
              : "Remove this treatment from the active catalog."}
          </p>
        </div>
      </header>

      {/* Selected treatment */}

      <div
        className="
          flex min-w-0 flex-wrap items-center
          justify-between gap-4
          rounded-card border border-line
          bg-canvas p-4
        "
      >
        <div className="flex min-w-0 items-center gap-3">
          <ServiceThumbnail service={service} />

          <div className="flex min-w-0 flex-col gap-1">
            <p className="break-words text-sm font-bold text-ink">
              {service.name}
            </p>

            <p className="text-xs text-muted">
              {service.category || "Uncategorized"}
              {" · "}Service #{service.id}
            </p>
          </div>
        </div>

        <ServiceStatus isActive={service.isActive} />
      </div>

      <InformationNotice title="Historical records">
        Historical appointment records will be preserved when the treatment's
        availability changes.
      </InformationNotice>

      <FormError message={error} />

      <footer className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
        <Button
          variant={activating ? "primary" : "danger"}
          disabled={busy}
          loading={busy}
          onClick={onConfirm}
        >
          {!busy && (
            <BrandIcon name={activating ? "check" : "lock"} size={17} />
          )}

          {busy
            ? "Updating..."
            : activating
              ? "Confirm activation"
              : "Confirm deactivation"}
        </Button>

        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </footer>
    </section>
  );
}

// ============================================================
// LOADING SKELETON
// ============================================================

function ServicesSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading treatments"
      className="
        min-w-0 animate-pulse
        motion-reduce:animate-none
      "
    >
      {/* Desktop skeleton */}

      <div
        className="
          hidden overflow-hidden rounded-panel
          border border-line bg-surface
          shadow-card lg:block
        "
      >
        <div className="grid grid-cols-6 gap-4 border-b border-line bg-secondary p-5">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-3 w-3/4 rounded bg-line-strong" />
          ))}
        </div>

        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="
              flex items-center gap-4
              border-b border-line p-5
              last:border-b-0
            "
          >
            <div className="h-12 w-12 shrink-0 rounded-xl bg-secondary" />

            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <div className="h-4 w-2/3 rounded bg-line" />

              <div className="h-3 w-1/3 rounded bg-secondary" />
            </div>

            <div className="h-4 w-16 rounded bg-line" />

            <div className="h-7 w-20 rounded-full bg-brand-soft" />

            <div className="h-9 w-24 rounded-xl bg-secondary" />
          </div>
        ))}
      </div>

      {/* Mobile skeleton */}

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={`${CARD} flex flex-col gap-5`}>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 rounded-xl bg-secondary" />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="h-3 w-1/2 rounded bg-secondary" />

                <div className="h-5 w-3/4 rounded bg-line" />

                <div className="h-3 w-1/3 rounded bg-secondary" />
              </div>
            </div>

            <div className="h-7 w-24 rounded-full bg-brand-soft" />

            <div className="h-20 rounded-card bg-secondary" />

            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 rounded-xl bg-secondary" />
              <div className="h-16 rounded-xl bg-secondary" />
            </div>

            <div className="flex gap-2 border-t border-line pt-4">
              <div className="h-9 w-20 rounded-xl bg-secondary" />

              <div className="h-9 w-24 rounded-xl bg-brand-soft" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ filtered, disabled, onAction }) {
  return (
    <div
      className={`
        ${CARD}
        flex flex-col items-center
        gap-4 py-14 text-center
      `}
    >
      <span
        className="
          flex h-16 w-16 items-center
          justify-center rounded-2xl
          bg-brand-soft text-brand-text
        "
      >
        <BrandIcon name="scissors" size={30} />
      </span>

      <h2 className="font-display !text-xl !font-extrabold !text-ink">
        No treatments found
      </h2>

      <p className="max-w-sm text-sm leading-6 text-muted">
        {filtered
          ? "Try adjusting your search or filters to find the treatments you are looking for."
          : "Create your first treatment to begin building the Blissora service catalog."}
      </p>

      <Button
        disabled={disabled}
        onClick={onAction}
        variant={filtered ? "secondary" : "primary"}
      >
        <BrandIcon name={filtered ? "arrow" : "plus"} size={18} />

        {filtered ? "View all treatments" : "Add treatment"}
      </Button>
    </div>
  );
}

// ============================================================
// RESULTS TOOLBAR
// ============================================================

function ResultsToolbar({
  loading,
  error,
  count,
  total,
  filtered,
  disabled,
  onRefresh,
  onReset,
}) {
  return (
    <div
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface px-4 py-3
      "
    >
      <div className="flex min-w-0 items-center gap-3">
        <BrandIcon name="scissors" size={20} className="text-brand-text" />

        <p role="status" className="text-sm text-muted">
          {loading ? (
            "Loading treatments..."
          ) : error ? (
            "Treatments unavailable"
          ) : (
            <>
              <strong className="font-bold text-ink">{total ?? count}</strong>{" "}
              treatments {total != null ? "found" : "loaded"}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onReset}
          >
            <BrandIcon name="close" size={14} />
            Clear filters
          </Button>
        )}

        <Button
          variant="secondary"
          size="sm"
          disabled={loading || disabled}
          onClick={onRefresh}
        >
          <RefreshIcon />
          Refresh
        </Button>
      </div>
    </div>
  );
}

// ============================================================
// PAGINATION
// ============================================================

function Pagination({ page, pagination, disabled, onChange }) {
  return (
    <nav
      aria-label="Service pagination"
      className="
        flex min-w-0 flex-wrap items-center
        justify-between gap-3
        rounded-card border border-line
        bg-surface p-4
      "
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <span className="rotate-180">
          <BrandIcon name="arrow" size={16} />
        </span>
        Previous
      </Button>

      <span className="text-xs font-medium tabular-nums text-muted">
        Page <strong className="text-ink">{pagination.page}</strong>
        {pagination.totalPages !== null &&
          ` of ${Math.max(1, pagination.totalPages)}`}
      </span>

      <Button
        variant="secondary"
        size="sm"
        disabled={
          disabled ||
          pagination.totalPages === null ||
          page >= pagination.totalPages
        }
        onClick={() => onChange(page + 1)}
      >
        Next
        <BrandIcon name="arrow" size={16} />
      </Button>
    </nav>
  );
}

// ============================================================
// MAIN ADMIN SERVICES PAGE
// ============================================================

export default function AdminServicesPage() {
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);
  const panelRef = useRef(null);

  // ==========================================================
  // READ URL FILTERS
  // ==========================================================

  const search = (searchParams.get("search") || "").trim();

  const requestedStatus = searchParams.get("isActive") || "";

  const status = ["true", "false"].includes(requestedStatus)
    ? requestedStatus
    : "";

  const page = parseInteger(searchParams.get("page")) || 1;

  const filterKey = JSON.stringify([search, status]);

  const requestKey = JSON.stringify([filterKey, page, attempt]);

  const current = result?.key === requestKey ? result : null;

  const activePanel = panel?.key === requestKey ? panel : null;

  const loading = !current;
  const error = current?.error;
  const services = current?.services || [];
  const pagination = current?.pagination;

  const filtered = Boolean(search || status);

  const controlsDisabled = busy || Boolean(activePanel);

  // ==========================================================
  // LOAD SERVICES
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadServices() {
      try {
        const data = await getAdminServices(
          {
            ...(search && { search }),

            ...(status !== "" && {
              isActive: status === "true",
            }),

            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const records = Array.isArray(data) ? data : data?.services;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected services response.");
        }

        const total = parseInteger(data?.pagination?.total);

        const limit = parseInteger(data?.pagination?.limit) || PAGE_SIZE;

        const totalPages =
          parseInteger(data?.pagination?.totalPages) ??
          (total !== null ? Math.ceil(total / limit) : null);

        setResult({
          key: requestKey,
          services: records,
          pagination: {
            total,
            totalPages,
            page: parseInteger(data?.pagination?.page) || page,
          },
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          error: errorMessage(error, "Unable to load treatments."),
        });
      }
    }

    void loadServices();

    return () => controller.abort();
  }, [search, status, page, requestKey]);

  // Scroll to the active management form.

  useEffect(() => {
    if (activePanel) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [activePanel]);

  // ==========================================================
  // PANEL CONTROLS
  // ==========================================================

  function closePanel() {
    if (actionLock.current) return;

    setPanel(null);
    setActionError("");
  }

  function openPanel(type, service = null) {
    if (actionLock.current || activePanel) return;

    setActionError("");

    setPanel({
      key: requestKey,
      type,
      service,
    });
  }

  // ==========================================================
  // FILTER AND PAGINATION CONTROLS
  // ==========================================================

  function updateFilters(next) {
    if (actionLock.current || activePanel) return;

    closePanel();

    const params = new URLSearchParams();

    if (next.search) {
      params.set("search", next.search);
    }

    if (next.status) {
      params.set("isActive", next.status);
    }

    if (next.page > 1) {
      params.set("page", String(next.page));
    }

    setSearchParams(params);
  }

  function resetFilters() {
    updateFilters({
      search: "",
      status: "",
      page: 1,
    });
  }

  function refresh() {
    if (actionLock.current || activePanel) return;

    closePanel();
    setAttempt((previous) => previous + 1);
  }

  // ==========================================================
  // SERVICE MUTATIONS
  // ==========================================================

  async function performAction(action, successMessage) {
    if (actionLock.current) return;

    actionLock.current = true;

    setBusy(true);
    setActionError("");

    try {
      await action();

      showToast(successMessage, "success");

      setPanel(null);

      // Reload authoritative service information.

      setAttempt((previous) => previous + 1);
    } catch (error) {
      setActionError(errorMessage(error, "Unable to save treatment changes."));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  async function handleSave(payload) {
    if (activePanel?.type === "create") {
      await performAction(
        () => createAdminService(payload),
        "Treatment created successfully.",
      );
    } else if (activePanel?.type === "edit") {
      await performAction(
        () => updateAdminService(activePanel.service.id, payload),
        "Treatment updated successfully.",
      );
    }
  }

  async function handleStatusUpdate() {
    const service = activePanel?.service;

    if (
      activePanel?.type !== "status" ||
      !service ||
      typeof service.isActive !== "boolean"
    ) {
      return;
    }

    const nextStatus = !service.isActive;

    await performAction(
      () => updateAdminServiceStatus(service.id, nextStatus),

      nextStatus ? "Treatment activated." : "Treatment deactivated.",
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section
      aria-labelledby="admin-services-title"
      className="
        flex min-w-0 flex-col gap-6
        font-sans text-ink sm:gap-8
      "
    >
      {/* Page heading */}

      <header className="flex flex-wrap items-start justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-3">
          <span
            className="
              text-[11px] font-bold uppercase
              tracking-eyebrow text-brand-text
            "
          >
            TREATMENT CATALOG
          </span>

          <h1
            id="admin-services-title"
            className="
              font-display !text-3xl
              !font-extrabold !tracking-headline
              !text-ink sm:!text-4xl
            "
          >
            Service management
            <span className="text-brand">.</span>
          </h1>

          <p className="max-w-xl text-sm leading-7 text-muted">
            Manage treatments, pricing, service durations and catalog
            availability across Blissora.
          </p>
        </div>

        <Button disabled={controlsDisabled} onClick={() => openPanel("create")}>
          <BrandIcon name="plus" size={19} />
          Add treatment
        </Button>
      </header>

      {/* Create, edit and status confirmation panels */}

      {activePanel && (
        <div ref={panelRef} className="min-w-0 scroll-mt-28">
          {activePanel.type === "status" ? (
            <StatusConfirmation
              service={activePanel.service}
              busy={busy}
              error={actionError}
              onConfirm={handleStatusUpdate}
              onCancel={closePanel}
            />
          ) : (
            <ServiceForm
              key={activePanel.service?.id ?? "create"}
              service={activePanel.service}
              busy={busy}
              error={actionError}
              onSave={handleSave}
              onCancel={closePanel}
            />
          )}
        </div>
      )}

      {/* Search and filtering */}

      <ServiceFilters
        key={filterKey}
        search={search}
        status={status}
        disabled={controlsDisabled}
        onApply={updateFilters}
      />

      {/* Results toolbar */}

      <ResultsToolbar
        loading={loading}
        error={error}
        count={services.length}
        total={pagination?.total}
        filtered={filtered}
        disabled={controlsDisabled}
        onRefresh={refresh}
        onReset={resetFilters}
      />

      {/* Service listing */}

      <div aria-busy={loading} className="min-w-0">
        {loading ? (
          <ServicesSkeleton />
        ) : error ? (
          <div className={`${CARD} flex flex-col gap-4`}>
            <h2 className="font-display !text-lg !font-extrabold !text-ink">
              Treatment catalog unavailable
            </h2>

            <FormError message={error} />

            <Button
              variant="secondary"
              disabled={controlsDisabled}
              onClick={refresh}
              className="self-start"
            >
              <RefreshIcon />
              Try again
            </Button>
          </div>
        ) : services.length ? (
          <ServiceResults
            services={services}
            disabled={controlsDisabled}
            onEdit={(service) => openPanel("edit", service)}
            onStatusChange={(service) => openPanel("status", service)}
          />
        ) : (
          <EmptyState
            filtered={filtered || page > 1}
            disabled={controlsDisabled}
            onAction={() =>
              filtered || page > 1 ? resetFilters() : openPanel("create")
            }
          />
        )}
      </div>

      {/* Server-driven pagination */}

      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <Pagination
          page={page}
          pagination={pagination}
          disabled={controlsDisabled}
          onChange={(nextPage) =>
            updateFilters({
              search,
              status,
              page: nextPage,
            })
          }
        />
      )}

      {/* Historical data information */}

      <InformationNotice title="Catalog and appointment history">
        Deactivating a treatment preserves historical appointment records.
        Existing appointment prices and durations remain governed by the stored
        booking information.
      </InformationNotice>
    </section>
  );
}
