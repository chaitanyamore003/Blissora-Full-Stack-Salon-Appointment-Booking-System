import { api } from "./client.api";

// Fetch salon operating hours.
export async function getSalonHours({ signal } = {}) {
  const response = await api.get("/salon-hours", {
    signal,
  });

  return response.data.data;
}

// Fetch available appointment slots for a treatment and date.
// staffId is optional.
export async function getAvailability(
  { date, serviceId, staffId },
  { signal } = {},
) {
  const params = {
    date,
    serviceId,
  };

  if (staffId !== undefined && staffId !== null && staffId !== "") {
    params.staffId = staffId;
  }

  const response = await api.get("/availability", {
    params,
    signal,
  });

  return response.data.data;
}
