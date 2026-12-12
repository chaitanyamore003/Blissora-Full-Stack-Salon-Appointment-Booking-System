import { api } from "./client.api";

// ============================================================
// ADMIN DASHBOARD
// ============================================================

export async function getAdminDashboard({ signal } = {}) {
  const response = await api.get("/admin/dashboard", {
    signal,
  });

  return response.data.data;
}

// ============================================================
// USER MANAGEMENT
// ============================================================

export async function getAdminUsers(filters = {}, { signal } = {}) {
  const response = await api.get("/admin/users", {
    params: filters,
    signal,
  });

  return response.data.data;
}

export async function getAdminUserById(userId, { signal } = {}) {
  const response = await api.get(`/admin/users/${encodeURIComponent(userId)}`, {
    signal,
  });

  return response.data.data;
}

export async function updateAdminUserStatus(userId, isActive) {
  const response = await api.patch(
    `/admin/users/${encodeURIComponent(userId)}/status`,
    { isActive },
  );

  return response.data.data;
}

// ============================================================
// SERVICE MANAGEMENT
// ============================================================

export async function getAdminServices(filters = {}, { signal } = {}) {
  const response = await api.get("/admin/services", {
    params: filters,
    signal,
  });

  return response.data.data;
}

export async function createAdminService(payload) {
  const response = await api.post("/admin/services", payload);

  return response.data.data;
}

export async function updateAdminService(serviceId, payload) {
  const response = await api.patch(
    `/admin/services/${encodeURIComponent(serviceId)}`,
    payload,
  );

  return response.data.data;
}

export async function updateAdminServiceStatus(serviceId, isActive) {
  const response = await api.patch(
    `/admin/services/${encodeURIComponent(serviceId)}/status`,
    { isActive },
  );

  return response.data.data;
}

// Backend performs a soft delete.
export async function deleteAdminService(serviceId) {
  const response = await api.delete(
    `/admin/services/${encodeURIComponent(serviceId)}`,
  );

  return response.data?.data;
}

// ============================================================
// STAFF MANAGEMENT
// ============================================================

export async function getAdminStaff(filters = {}, { signal } = {}) {
  const response = await api.get("/admin/staff", {
    params: filters,
    signal,
  });

  return response.data.data;
}

export async function createAdminStaff(payload) {
  const response = await api.post("/admin/staff", payload);

  return response.data.data;
}

export async function updateAdminStaff(staffId, payload) {
  const response = await api.patch(
    `/admin/staff/${encodeURIComponent(staffId)}`,
    payload,
  );

  return response.data.data;
}

// Backend performs a soft delete.
export async function deleteAdminStaff(staffId) {
  const response = await api.delete(
    `/admin/staff/${encodeURIComponent(staffId)}`,
  );

  return response.data?.data;
}

// Assign services using the staff profile ID, not the user ID.
export async function updateAdminStaffServices(staffId, payload) {
  const response = await api.put(
    `/admin/staff/${encodeURIComponent(staffId)}/services`,
    payload,
  );

  return response.data.data;
}

// ============================================================
// APPOINTMENT MANAGEMENT
// ============================================================

export async function getAdminAppointments(filters = {}, { signal } = {}) {
  const response = await api.get("/admin/appointments", {
    params: filters,
    signal,
  });

  return response.data.data;
}

export async function getAdminAppointmentById(appointmentId, { signal } = {}) {
  const response = await api.get(
    `/admin/appointments/${encodeURIComponent(appointmentId)}`,
    { signal },
  );

  return response.data.data;
}

export async function cancelAdminAppointment(
  appointmentId,
  { cancellationReason } = {},
) {
  const reason =
    typeof cancellationReason === "string" ? cancellationReason.trim() : "";

  const response = await api.patch(
    `/admin/appointments/${encodeURIComponent(appointmentId)}/cancel`,
    reason ? { cancellationReason: reason } : {},
  );

  return response.data.data;
}

export async function rescheduleAdminAppointment(
  appointmentId,
  { startDateTime },
) {
  const response = await api.patch(
    `/admin/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
    { startDateTime },
  );

  return response.data.data;
}

export async function updateAdminAppointmentStatus(appointmentId, status) {
  if (!["COMPLETED", "NO_SHOW"].includes(status)) {
    throw new Error("Invalid appointment status.");
  }

  const response = await api.patch(
    `/admin/appointments/${encodeURIComponent(appointmentId)}/status`,
    { status },
  );

  return response.data.data;
}
