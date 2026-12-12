import { api } from "./client.api";

// Get public reviews with optional filters.
export async function getReviews(
  { staffId, serviceId, page, limit } = {},
  { signal } = {},
) {
  const params = {};

  if (staffId != null) params.staffId = staffId;
  if (serviceId != null) params.serviceId = serviceId;
  if (page != null) params.page = page;
  if (limit != null) params.limit = limit;

  const response = await api.get("/reviews", {
    params,
    signal,
  });

  return response.data.data;
}

// Get reviews submitted by the authenticated customer.
export async function getMyReviews(filters = {}, { signal } = {}) {
  const response = await api.get("/reviews/me", {
    params: filters,
    signal,
  });

  return response.data.data;
}

// Check whether an appointment already has a review.
export async function getAppointmentReview(appointmentId, { signal } = {}) {
  const response = await api.get(
    `/appointments/${encodeURIComponent(appointmentId)}/review`,
    { signal },
  );

  return response.data.data;
}

// Submit a review for a completed appointment.
export async function createReview({ appointmentId, rating, comment }) {
  const payload = {
    appointmentId,
    rating,
  };

  if (typeof comment === "string" && comment.trim()) {
    payload.comment = comment.trim();
  }

  const response = await api.post("/reviews", payload);

  return response.data.data;
}

// Update an existing customer review.
export async function updateReview(reviewId, { rating, comment }) {
  const payload = {};

  if (rating !== undefined) {
    payload.rating = rating;
  }

  if (typeof comment === "string") {
    payload.comment = comment.trim();
  }

  const response = await api.patch(
    `/reviews/${encodeURIComponent(reviewId)}`,
    payload,
  );

  return response.data.data;
}

// Delete an existing customer review.
export async function deleteReview(reviewId) {
  const response = await api.delete(`/reviews/${encodeURIComponent(reviewId)}`);

  return response.data?.data;
}
