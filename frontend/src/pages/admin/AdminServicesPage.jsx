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

import { formatPrice, formatDuration } from "../../utils/booking";

const PAGE_SIZE = 10;

const CARD = `
  min-w-0 rounded-card border border-line
  bg-surface p-5 shadow-soft
`;

const FIELD = `
  min-h-[44px] w-full rounded-xl border border-line
  bg-surface px-3 py-2.5 text-sm text-ink
  outline-none transition-colors
  focus:border-brand focus:ring-2 focus:ring-brand-accent/30
  disabled:opacity-50
`;

const FOCUS = `
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const PRIMARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl bg-brand px-4 py-2.5
  text-sm font-semibold !text-white
  transition-colors hover:bg-brand-hover
  disabled:cursor-not-allowed disabled:opacity-50
`;

const SECONDARY = `
  ${FOCUS}
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-4 py-2.5 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft disabled:opacity-50
`;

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

// ============================================================
// SERVICE STATUS
// ============================================================

function ServiceStatus({ isActive }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full
        px-3 py-1.5 text-xs font-semibold
        ${
          isActive === true
            ? "bg-success-soft text-success"
            : isActive === false
              ? "bg-danger-soft text-danger"
              : "bg-canvas text-muted"
        }
      `}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {isActive === true
        ? "Active"
        : isActive === false
          ? "Inactive"
          : "Unknown"}
    </span>
  );
}

// ============================================================
// CREATE AND EDIT SERVICE FORM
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

    void onSave(payload);
  }

  return (
    <form onSubmit={handleSubmit} className={`${CARD} flex flex-col gap-5`}>
      <header className="flex flex-col gap-2">
        <h2 className="font-display !text-xl !font-extrabold text-ink">
          {editing ? "Edit treatment" : "Create treatment"}
        </h2>

        <p className="text-sm leading-6 text-muted">
          {editing
            ? "Update the treatment information and booking configuration."
            : "Add a new treatment to the Blissora service catalog."}
        </p>
      </header>

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink">
              Service name *
            </span>

            <input
              required
              value={values.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Enter service name"
              className={FIELD}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink">Category *</span>

            <input
              required
              value={values.category}
              onChange={(event) => updateField("category", event.target.value)}
              placeholder="Enter treatment category"
              className={FIELD}
            />
          </label>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Description</span>

          <textarea
            rows={4}
            value={values.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Describe the treatment..."
            className={`${FIELD} resize-y`}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink">Price (₹) *</span>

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

          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink">
              Duration (min) *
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

          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink">
              Buffer time (min) *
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

        <p className="text-xs leading-5 text-muted">
          Buffer time reserves additional preparation or cleanup time after the
          treatment.
        </p>

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Image URL</span>

          <input
            type="url"
            value={values.imageUrl}
            onChange={(event) => updateField("imageUrl", event.target.value)}
            placeholder="https://example.com/treatment.jpg"
            className={FIELD}
          />

          <span className="text-xs text-muted">
            Optional. Enter an existing image URL.
          </span>
        </label>

        {editing && (
          <p className="text-xs leading-5 text-muted">
            Existing descriptions and image URLs are retained if their fields
            are left blank.
          </p>
        )}

        {!editing && (
          <label
            className="
            flex items-start gap-3 rounded-xl
            border border-line bg-canvas p-4
          "
          >
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) =>
                updateField("isActive", event.target.checked)
              }
              className="mt-1 h-4 w-4 accent-brand"
            />

            <span className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-ink">
                Activate service immediately
              </span>

              <span className="text-xs leading-5 text-muted">
                Active services can appear in the public catalog.
              </span>
            </span>
          </label>
        )}
      </fieldset>

      {(validationError || error) && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft p-4 text-sm text-danger"
        >
          {validationError || error}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <button type="submit" disabled={busy} className={PRIMARY}>
          <BrandIcon name="check" size={17} />

          {busy
            ? "Saving treatment..."
            : editing
              ? "Save changes"
              : "Create treatment"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={SECONDARY}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ============================================================
// FILTERS
// ============================================================

function ServiceFilters({ search, status, disabled, onApply }) {
  const [query, setQuery] = useState(search);
  const [active, setActive] = useState(status);

  function handleSubmit(event) {
    event.preventDefault();

    onApply({
      search: query.trim(),
      status: active,
      page: 1,
    });
  }

  function reset() {
    setQuery("");
    setActive("");

    onApply({
      search: "",
      status: "",
      page: 1,
    });
  }

  return (
    <form onSubmit={handleSubmit} className={`${CARD} flex flex-col gap-4`}>
      <h2 className="!text-sm !font-bold text-ink">
        Search and filter treatments
      </h2>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">
            Search treatments
          </span>

          <input
            type="search"
            value={query}
            disabled={disabled}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search treatments..."
            className={FIELD}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink">Service status</span>

          <select
            value={active}
            disabled={disabled}
            onChange={(event) => setActive(event.target.value)}
            className={FIELD}
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={disabled} className={PRIMARY}>
          <BrandIcon name="search" size={17} />
          Apply filters
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={reset}
          className={SECONDARY}
        >
          Reset filters
        </button>
      </div>
    </form>
  );
}

// ============================================================
// SERVICE LISTING
// ============================================================

function ServiceTable({ services, disabled, onEdit, onStatusChange }) {
  return (
    <div
      className="
      overflow-hidden rounded-card border border-line
      bg-surface shadow-soft
    "
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line bg-canvas">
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
                  className="px-4 py-4 text-xs font-semibold text-muted"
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
                className="transition-colors hover:bg-brand-soft/30"
              >
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="
                      flex h-11 w-11 shrink-0 items-center
                      justify-center rounded-xl bg-brand-soft text-brand
                    "
                    >
                      <BrandIcon name="scissors" size={22} />
                    </span>

                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="font-semibold text-ink">
                        {service.name}
                      </span>

                      <span className="text-xs text-muted">
                        {service.category || "—"}
                      </span>

                      <span className="text-[11px] text-muted">
                        Service #{service.id}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="whitespace-nowrap px-4 py-4 font-semibold text-ink">
                  {service.price != null
                    ? formatPrice(Number(service.price))
                    : "—"}
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-muted">
                  {formatDuration(parseInteger(service.durationMinutes))}
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-muted">
                  {service.bufferMinutes != null
                    ? `${service.bufferMinutes} min`
                    : "—"}
                </td>

                <td className="px-4 py-4">
                  <ServiceStatus isActive={service.isActive} />
                </td>

                <td className="px-4 py-4">
                  <div className="flex flex-col items-start gap-2">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onEdit(service)}
                      className="
                        rounded-lg border border-line px-3 py-2
                        text-xs font-semibold text-brand
                        hover:bg-brand-soft disabled:opacity-50
                        focus-visible:ring-2 focus-visible:ring-brand
                      "
                    >
                      Edit
                    </button>

                    {typeof service.isActive === "boolean" && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onStatusChange(service)}
                        className={`
                          ${FOCUS}
                          rounded-lg border px-3 py-2
                          text-xs font-semibold disabled:opacity-50
                          ${
                            service.isActive
                              ? "border-danger/20 text-danger hover:bg-danger-soft"
                              : "border-success/20 text-success hover:bg-success-soft"
                          }
                        `}
                      >
                        {service.isActive ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </div>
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
// STATUS CONFIRMATION
// ============================================================

function StatusConfirmation({ service, busy, error, onConfirm, onCancel }) {
  const activating = !service.isActive;

  return (
    <section className={`${CARD} flex flex-col gap-4`}>
      <h2 className="font-display !text-xl !font-extrabold text-ink">
        {activating ? "Activate treatment?" : "Deactivate treatment?"}
      </h2>

      <p className="text-sm leading-6 text-muted">
        {activating
          ? "Make this treatment available in the active catalog: "
          : "Remove this treatment from the active catalog: "}
        <strong className="text-ink">{service.name}</strong>.
      </p>

      <p className="text-xs leading-5 text-muted">
        Historical appointment records will be preserved.
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft p-4 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={
            activating ? PRIMARY : `${PRIMARY} !bg-danger hover:opacity-90`
          }
        >
          {busy
            ? "Updating..."
            : activating
              ? "Confirm activation"
              : "Confirm deactivation"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={SECONDARY}
        >
          Cancel
        </button>
      </div>
    </section>
  );
}

function ServicesSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading treatments"
      className={`${CARD} animate-pulse motion-reduce:animate-none`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="
            flex items-center gap-4 border-b
            border-line py-5 last:border-b-0
          "
        >
          <div className="h-11 w-11 rounded-xl bg-brand-soft" />

          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/3 rounded bg-line" />
            <div className="h-3 w-1/4 rounded bg-brand-soft" />
          </div>

          <div className="h-7 w-20 rounded-full bg-brand-soft" />
        </div>
      ))}
    </div>
  );
}

// ============================================================
// MAIN PAGE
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

  // Fetch services using server-side filters.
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

  useEffect(() => {
    if (activePanel) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [activePanel]);

  function closePanel() {
    if (actionLock.current) return;

    setPanel(null);
    setActionError("");
  }

  function openPanel(type, service = null) {
    if (actionLock.current) return;

    setActionError("");

    setPanel({
      key: requestKey,
      type,
      service,
    });
  }

  function updateFilters(next) {
    if (actionLock.current) return;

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

  function refresh() {
    if (actionLock.current) return;

    closePanel();
    setAttempt((previous) => previous + 1);
  }

  async function performAction(action, successMessage) {
    if (actionLock.current) return;

    actionLock.current = true;
    setBusy(true);
    setActionError("");

    try {
      await action();

      showToast(successMessage, "success");

      setPanel(null);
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

  return (
    <section className="flex min-w-0 flex-col gap-6">
      {/* Page heading */}
      <header
        className="
        flex flex-wrap items-start justify-between gap-4
      "
      >
        <div className="flex flex-col gap-2">
          <h1
            className="
            font-display !text-3xl !font-extrabold
            !tracking-headline text-ink
          "
          >
            Service management
          </h1>

          <p className="max-w-xl text-sm leading-6 text-muted">
            Manage treatments, pricing, service durations and catalog
            availability across Blissora.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => openPanel("create")}
          className={PRIMARY}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          Add treatment
        </button>
      </header>

      {/* Create, edit or status confirmation panel */}
      {activePanel && (
        <div ref={panelRef} className="scroll-mt-28">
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

      <ServiceFilters
        key={filterKey}
        search={search}
        status={status}
        disabled={busy}
        onApply={updateFilters}
      />

      {/* Results summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {loading
            ? "Loading treatments..."
            : error
              ? "Treatments unavailable"
              : pagination?.total != null
                ? `${pagination.total} treatments found`
                : `${services.length} treatments loaded`}
        </p>

        <button
          type="button"
          disabled={loading || busy}
          onClick={refresh}
          className={SECONDARY}
        >
          Refresh
        </button>
      </div>

      {/* Service results */}
      <div aria-busy={loading}>
        {loading ? (
          <ServicesSkeleton />
        ) : error ? (
          <div className={`${CARD} flex flex-col gap-4`}>
            <p
              role="alert"
              className="rounded-xl bg-danger-soft p-4 text-sm text-danger"
            >
              {error}
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={refresh}
              className={`${SECONDARY} self-start`}
            >
              Try again
            </button>
          </div>
        ) : services.length ? (
          <ServiceTable
            services={services}
            disabled={busy}
            onEdit={(service) => openPanel("edit", service)}
            onStatusChange={(service) => openPanel("status", service)}
          />
        ) : (
          <div
            className={`${CARD} flex flex-col items-center gap-4 py-12 text-center`}
          >
            <span
              className="
              flex h-14 w-14 items-center justify-center
              rounded-2xl bg-brand-soft text-brand
            "
            >
              <BrandIcon name="scissors" size={26} />
            </span>

            <h2 className="font-display !text-xl !font-extrabold text-ink">
              No treatments found
            </h2>

            <p className="text-sm leading-6 text-muted">
              {search || status || page > 1
                ? "Try adjusting your search or filters."
                : "Create your first treatment to begin building the catalog."}
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                search || status || page > 1
                  ? updateFilters({
                      search: "",
                      status: "",
                      page: 1,
                    })
                  : openPanel("create")
              }
              className={PRIMARY}
            >
              {search || status || page > 1
                ? "View all treatments"
                : "Add treatment"}
            </button>
          </div>
        )}
      </div>

      {/* Server-driven pagination */}
      {!loading && !error && (page > 1 || pagination?.totalPages > 1) && (
        <nav
          aria-label="Service pagination"
          className={`${CARD} flex flex-wrap items-center justify-between gap-3`}
        >
          <button
            type="button"
            disabled={page <= 1 || busy}
            onClick={() =>
              updateFilters({
                search,
                status,
                page: page - 1,
              })
            }
            className={SECONDARY}
          >
            Previous
          </button>

          <span className="text-sm font-medium text-muted">
            Page {pagination.page}
            {pagination.totalPages !== null &&
              ` of ${Math.max(1, pagination.totalPages)}`}
          </span>

          <button
            type="button"
            disabled={
              busy ||
              pagination.totalPages === null ||
              page >= pagination.totalPages
            }
            onClick={() =>
              updateFilters({
                search,
                status,
                page: page + 1,
              })
            }
            className={SECONDARY}
          >
            Next
            <BrandIcon name="arrow" size={16} />
          </button>
        </nav>
      )}

      {/* Historical data preservation */}
      <div className="flex items-start gap-3 rounded-xl bg-brand-soft p-4">
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <p className="text-xs leading-5 text-muted">
          Deactivating a treatment preserves historical appointment records.
          Existing appointment prices and durations remain governed by the
          stored booking information.
        </p>
      </div>
    </section>
  );
}
