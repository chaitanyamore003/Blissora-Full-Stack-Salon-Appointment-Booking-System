import { api } from "./client.api";

// ============================================================
// SALON OPERATING HOURS
// ============================================================

export async function getAdminSalonHours({ signal } = {}) {
  const response = await api.get("/admin/salon-hours", {
    signal,
  });

  return response.data.data;
}

// dayOfWeek: Monday = 1, Sunday = 7
// payload: { openTime, closeTime, isClosed }

export async function updateSalonHours(dayOfWeek, payload) {
  const response = await api.put(
    `/admin/salon-hours/${encodeURIComponent(dayOfWeek)}`,
    payload,
  );

  return response.data.data;
}

// ============================================================
// STAFF WORKING SCHEDULES
// ============================================================

export async function getAdminStaffSchedules(staffId, { signal } = {}) {
  const response = await api.get(
    `/admin/staff/${encodeURIComponent(staffId)}/schedules`,
    { signal },
  );

  return response.data.data;
}

// payload: { startTime, endTime, isWorking }

export async function updateStaffSchedule(staffId, dayOfWeek, payload) {
  const response = await api.put(
    `/admin/staff/${encodeURIComponent(staffId)}/schedules/${encodeURIComponent(dayOfWeek)}`,
    payload,
  );

  return response.data.data;
}

// ============================================================
// SALON HOLIDAYS
// ============================================================

export async function getAdminHolidays(filters = {}, { signal } = {}) {
  const response = await api.get("/admin/holidays", {
    params: filters,
    signal,
  });

  return response.data.data;
}

// payload: { date, reason }

export async function createAdminHoliday(payload) {
  const response = await api.post("/admin/holidays", payload);

  return response.data.data;
}

export async function updateAdminHoliday(holidayId, payload) {
  const response = await api.patch(
    `/admin/holidays/${encodeURIComponent(holidayId)}`,
    payload,
  );

  return response.data.data;
}

export async function deleteAdminHoliday(holidayId) {
  const response = await api.delete(
    `/admin/holidays/${encodeURIComponent(holidayId)}`,
  );

  return response.data?.data;
}

// ============================================================
// STAFF LEAVES
// ============================================================

export async function getAdminStaffLeaves(
  staffId,
  filters = {},
  { signal } = {},
) {
  const response = await api.get(
    `/admin/staff/${encodeURIComponent(staffId)}/leaves`,
    {
      params: filters,
      signal,
    },
  );

  return response.data.data;
}

// payload: { startDateTime, endDateTime, reason }

export async function createAdminStaffLeave(staffId, payload) {
  const response = await api.post(
    `/admin/staff/${encodeURIComponent(staffId)}/leaves`,
    payload,
  );

  return response.data.data;
}

export async function updateAdminStaffLeave(staffId, leaveId, payload) {
  const response = await api.patch(
    `/admin/staff/${encodeURIComponent(staffId)}/leaves/${encodeURIComponent(leaveId)}`,
    payload,
  );

  return response.data.data;
}

export async function deleteAdminStaffLeave(staffId, leaveId) {
  const response = await api.delete(
    `/admin/staff/${encodeURIComponent(staffId)}/leaves/${encodeURIComponent(leaveId)}`,
  );

  return response.data?.data;
}
