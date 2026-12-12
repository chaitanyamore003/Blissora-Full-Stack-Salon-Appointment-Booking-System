import { api } from "./client.api";

// Get appointments assigned to the authenticated staff member.
export async function getStaffAppointments(filters = {}, { signal } = {}) {
  const response = await api.get("/staff/appointments", {
    params: filters,
    signal,
  });

  return response.data.data;
}

// Get an individual assigned appointment.
export async function getStaffAppointmentById(appointmentId, { signal } = {}) {
  const response = await api.get(
    `/staff/appointments/${encodeURIComponent(appointmentId)}`,
    { signal },
  );

  return response.data.data;
}

// Mark an eligible appointment as completed or no-show.
export async function updateStaffAppointmentStatus(appointmentId, status) {
  if (!["COMPLETED", "NO_SHOW"].includes(status)) {
    throw new Error("Invalid appointment status.");
  }

  const response = await api.patch(
    `/staff/appointments/${encodeURIComponent(appointmentId)}/status`,
    { status },
  );

  return response.data.data;
}

// Get customer reviews received by the authenticated staff member.
export async function getStaffReviews(filters = {}, { signal } = {}) {
  const response = await api.get("/staff/reviews", {
    params: filters,
    signal,
  });

  return response.data.data;
}
