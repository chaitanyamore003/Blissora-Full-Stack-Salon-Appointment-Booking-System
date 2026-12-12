import { api } from "./client.api";

// Fetch public services with category filtering, sorting and pagination.
export async function getServices(
  { category, sort, page, limit } = {},
  { signal } = {},
) {
  const params = {};

  if (category) params.category = category;
  if (sort) params.sort = sort;
  if (page !== undefined) params.page = page;
  if (limit !== undefined) params.limit = limit;

  const response = await api.get("/services", {
    params,
    signal,
  });

  return response.data.data;
}

// Fetch available service categories.
export async function getServiceCategories({ signal } = {}) {
  const response = await api.get("/services/categories", {
    signal,
  });

  return response.data.data;
}

// Fetch an individual service by ID.
export async function getServiceById(id, { signal } = {}) {
  const response = await api.get(`/services/${encodeURIComponent(id)}`, {
    signal,
  });

  return response.data.data;
}
