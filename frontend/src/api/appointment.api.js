import { api } from "./client.api";

// Create a pending appointment reservation.
export async function createAppointment({
  staffId,
  serviceId,
  startDateTime,
  notes,
}) {
  const response = await api.post("/appointments", {
    staffId,
    serviceId,
    startDateTime,
    ...(notes?.trim() && { notes: notes.trim() }),
  });

  return response.data.data;
}

// Fetch the authenticated customer's appointments.
export async function getAppointments(filters = {}, { signal } = {}) {
  const response = await api.get("/appointments", {
    params: filters,
    signal,
  });

  return response.data.data;
}

// Fetch an individual appointment.
export async function getAppointmentById(id, { signal } = {}) {
  const response = await api.get(`/appointments/${encodeURIComponent(id)}`, {
    signal,
  });

  return response.data.data;
}

// Cancel an eligible appointment.
export async function cancelAppointment(id, { cancellationReason } = {}) {
  const response = await api.patch(
    `/appointments/${encodeURIComponent(id)}/cancel`,
    {
      ...(cancellationReason?.trim() && {
        cancellationReason: cancellationReason.trim(),
      }),
    },
  );

  return response.data.data;
}

// Reschedule an eligible appointment.
export async function rescheduleAppointment(id, { startDateTime }) {
  const response = await api.patch(
    `/appointments/${encodeURIComponent(id)}/reschedule`,
    { startDateTime },
  );

  return response.data.data;
}

// Verify the Razorpay Checkout payment on the backend.
export async function verifyAppointmentPayment(
  id,
  { razorpay_order_id, razorpay_payment_id, razorpay_signature },
) {
  const response = await api.post(
    `/appointments/${encodeURIComponent(id)}/payment/verify`,
    {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    },
  );

  return response.data.data;
}

// Fetch the PDF invoice for a completed, paid appointment.
export async function getAppointmentInvoice(id, { signal } = {}) {
  const response = await api.get(
    `/appointments/${encodeURIComponent(id)}/invoice`,
    {
      responseType: "blob",
      signal,
    },
  );

  return response.data;
}
