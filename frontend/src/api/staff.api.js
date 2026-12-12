import { api } from "./client.api";

// Fetch public staff members.
export async function getStaff({ signal } = {}) {
  const response = await api.get("/staff", {
    signal,
  });

  return response.data.data;
}

// Fetch an individual staff profile.
export async function getStaffById(id, { signal } = {}) {
  const response = await api.get(`/staff/${encodeURIComponent(id)}`, {
    signal,
  });

  return response.data.data;
}

// Fetch treatments assigned to a staff member.
export async function getStaffServices(id, { signal } = {}) {
  const response = await api.get(`/staff/${encodeURIComponent(id)}/services`, {
    signal,
  });

  return response.data.data;
}
