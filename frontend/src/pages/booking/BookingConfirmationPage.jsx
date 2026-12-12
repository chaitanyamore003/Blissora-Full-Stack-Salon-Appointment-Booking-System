import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getAppointmentById } from "../../api/appointment.api";
import { getErrorInfo } from "../../api/client.api";

import BrandIcon from "../../components/brand/BrandIcon";

import {
  formatBookingDate,
  formatSlotRange,
  formatDuration,
  formatPrice,
} from "../../utils/booking";

const PRIMARY = `
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl bg-brand px-5 py-3
  text-sm font-semibold !text-white
  transition-colors hover:bg-brand-hover
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const SECONDARY = `
  inline-flex min-h-[44px] items-center justify-center
  gap-2 rounded-xl border border-line bg-surface
  px-5 py-3 text-sm font-semibold !text-ink
  transition-colors hover:border-brand-accent
  hover:bg-brand-soft
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-brand focus-visible:ring-offset-2
`;

const STATUS_CONTENT = {
  PENDING_PAYMENT: {
    title: "Payment pending",
    description:
      "Your payment has not been verified. This appointment is not yet confirmed.",
    style: "bg-warning-soft text-warning",
  },
  CONFIRMED: {
    title: "Checking payment status",
    description:
      "Your appointment is marked confirmed, but its paid status could not be verified.",
    style: "bg-warning-soft text-warning",
  },
  COMPLETED: {
    title: "Appointment completed",
    description:
      "Your appointment has been completed. Visit its details to manage your review and access any available invoice.",
    style: "bg-brand-soft text-brand",
  },
  CANCELLED: {
    title: "Appointment cancelled",
    description: "This appointment has been cancelled.",
    style: "bg-danger-soft text-danger",
  },
  NO_SHOW: {
    title: "Appointment marked as no-show",
    description: "This appointment is recorded as a no-show.",
    style: "bg-canvas text-muted",
  },
  EXPIRED: {
    title: "Reservation expired",
    description:
      "Your reservation has expired. Please create a new booking if you still wish to visit.",
    style: "bg-warning-soft text-warning",
  },
};

function DetailRow({ label, value }) {
  return (
    <div
      className="
      flex items-start justify-between gap-4
      border-b border-line py-3.5 last:border-b-0
    "
    >
      <dt className="text-sm text-muted">{label}</dt>

      <dd className="min-w-0 break-words text-right text-sm font-semibold text-ink">
        {value ?? "—"}
      </dd>
    </div>
  );
}

function ConfirmationSkeleton() {
  return (
    <div
      role="status"
      aria-label="Verifying appointment confirmation"
      className="
        flex animate-pulse flex-col items-center gap-5
        rounded-panel border border-line bg-surface p-8
        shadow-soft motion-reduce:animate-none
      "
    >
      <div className="h-16 w-16 rounded-full bg-brand-soft" />
      <div className="h-7 w-2/3 rounded bg-line" />
      <div className="h-4 w-3/4 rounded bg-brand-soft" />
      <div className="h-56 w-full rounded-xl bg-canvas" />
      <div className="h-12 w-full rounded-xl bg-brand-soft" />
    </div>
  );
}

function ConfirmationError({ message, onRetry }) {
  return (
    <section
      role="alert"
      className="
        flex flex-col items-center gap-5 rounded-panel
        border border-line bg-surface p-8 text-center shadow-soft
      "
    >
      <span
        className="
        flex h-14 w-14 items-center justify-center
        rounded-full bg-danger-soft text-danger
      "
      >
        <BrandIcon name="info" size={26} />
      </span>

      <h1 className="font-display !text-2xl !font-extrabold text-ink">
        Appointment unavailable
      </h1>

      <p className="max-w-md text-sm leading-6 text-muted">{message}</p>

      <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        {onRetry && (
          <button type="button" onClick={onRetry} className={PRIMARY}>
            Try again
          </button>
        )}

        <Link to="/account/appointments" className={SECONDARY}>
          My appointments
          <BrandIcon name="arrow" size={17} />
        </Link>
      </div>
    </section>
  );
}

function ConfirmationContent({ appointment, onRefresh }) {
  const confirmed =
    appointment.status === "CONFIRMED" &&
    appointment.payment?.status === "PAID";

  const content = confirmed
    ? {
        title: "Your appointment is confirmed!",
        description:
          "Your payment has been verified successfully. We look forward to welcoming you to Blissora.",
        style: "bg-success-soft text-success",
      }
    : STATUS_CONTENT[appointment.status] || {
        title: "Appointment status",
        description: "View your appointment details for more information.",
        style: "bg-brand-soft text-brand",
      };

  const staffName =
    appointment.staff?.user?.name || appointment.staffName || "Not specified";

  const detailsPath = `/account/appointments/${encodeURIComponent(appointment.id)}`;

  const paymentLabel =
    {
      PAID: "Paid",
      PENDING: "Pending",
      EXPIRED: "Expired",
    }[appointment.payment?.status] || "Unavailable";

  return (
    <section
      className="
      flex min-w-0 flex-col gap-6 rounded-panel
      border border-line bg-surface p-5
      shadow-card sm:p-8
    "
    >
      {/* Confirmation status */}
      <header className="flex flex-col items-center gap-4 text-center">
        <span
          aria-hidden="true"
          className={`
            flex h-16 w-16 items-center justify-center
            rounded-full ${content.style}
          `}
        >
          <BrandIcon name={confirmed ? "check" : "info"} size={30} />
        </span>

        <h1
          className="
          font-display !text-2xl !font-extrabold
          !tracking-headline text-ink sm:!text-3xl
        "
        >
          {content.title}
        </h1>

        <p className="max-w-md text-sm leading-6 text-muted">
          {content.description}
        </p>

        <span
          className="
          rounded-full border border-line bg-canvas
          px-4 py-2 text-xs font-semibold text-muted
        "
        >
          Booking reference #{appointment.id}
        </span>
      </header>

      {/* Appointment details */}
      <div
        className="
        flex flex-col gap-4 rounded-card
        border border-line bg-canvas p-5
      "
      >
        <div className="flex items-center gap-3">
          <span
            className="
            flex h-12 w-12 shrink-0 items-center
            justify-center rounded-xl bg-brand-soft text-brand
          "
          >
            <BrandIcon name="scissors" size={24} />
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <h2
              className="
              break-words font-display !text-lg
              !font-extrabold text-ink
            "
            >
              {appointment.serviceName || "Salon appointment"}
            </h2>

            <p className="text-sm text-muted">With {staffName}</p>
          </div>
        </div>

        <dl className="border-t border-line pt-1">
          <DetailRow
            label="Appointment date"
            value={formatBookingDate(appointment.startDateTime)}
          />

          <DetailRow
            label="Time (IST)"
            value={formatSlotRange(
              appointment.startDateTime,
              appointment.endDateTime,
            )}
          />

          <DetailRow
            label="Duration"
            value={formatDuration(appointment.durationMinutes)}
          />

          <DetailRow label="Payment status" value={paymentLabel} />
        </dl>

        <div
          className="
          flex items-center justify-between gap-4
          rounded-xl border border-line bg-surface p-4
        "
        >
          <span className="text-sm font-semibold text-ink">
            {appointment.payment?.status === "PAID"
              ? "Amount paid"
              : "Appointment amount"}
          </span>

          <span
            className="
            font-display text-2xl font-extrabold text-brand
          "
          >
            {formatPrice(appointment.price)}
          </span>
        </div>
      </div>

      {/* Payment mode disclosure */}
      <div
        className="
        flex items-start gap-3 rounded-xl
        bg-brand-soft p-4
      "
      >
        <span className="mt-0.5 shrink-0 text-brand">
          <BrandIcon name="info" size={18} />
        </span>

        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-brand">Razorpay Test Mode</p>

          <p className="text-xs leading-5 text-muted">
            This booking uses a demonstration payment system. No real payment is
            collected.
          </p>
        </div>
      </div>

      {/* Customer appointment navigation */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to={detailsPath} className={PRIMARY}>
          View appointment
          <BrandIcon name="arrow" size={17} />
        </Link>

        <Link to="/account/appointments" className={SECONDARY}>
          My appointments
        </Link>
      </div>

      {/* Additional status-specific actions */}
      {!confirmed &&
        ["PENDING_PAYMENT", "CONFIRMED"].includes(appointment.status) && (
          <button type="button" onClick={onRefresh} className={SECONDARY}>
            Refresh appointment status
          </button>
        )}

      {["EXPIRED", "CANCELLED"].includes(appointment.status) && (
        <Link to="/booking" className={SECONDARY}>
          Book another appointment
        </Link>
      )}

      <Link
        to="/"
        className="
          self-center rounded-lg px-3 py-2
          text-sm font-semibold !text-brand hover:underline
          focus-visible:outline-none focus-visible:ring-2
          focus-visible:ring-brand
        "
      >
        Back to home
      </Link>
    </section>
  );
}

function AppointmentConfirmation({ appointmentId }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const current = result?.attempt === attempt ? result : null;

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointment() {
      try {
        const data = await getAppointmentById(appointmentId, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const appointment = data?.appointment || data;

        if (
          !appointment ||
          String(appointment.id) !== appointmentId ||
          typeof appointment.status !== "string"
        ) {
          throw new Error("Unexpected appointment response.");
        }

        setResult({
          attempt,
          appointment,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        const info = getErrorInfo(error);
        const unavailable = [403, 404].includes(info.status);

        setResult({
          attempt,
          unavailable,
          error: unavailable
            ? "This appointment does not exist or is not accessible from your account."
            : (error?.response ? info.message : error?.message) ||
              "Unable to retrieve appointment confirmation.",
        });
      }
    }

    void loadAppointment();

    return () => controller.abort();
  }, [appointmentId, attempt]);

  function refresh() {
    setAttempt((previous) => previous + 1);
  }

  if (!current) {
    return <ConfirmationSkeleton />;
  }

  if (current.error) {
    return (
      <ConfirmationError
        message={current.error}
        onRetry={current.unavailable ? undefined : refresh}
      />
    );
  }

  return (
    <ConfirmationContent
      appointment={current.appointment}
      onRefresh={refresh}
    />
  );
}

export default function BookingConfirmationPage() {
  const [searchParams] = useSearchParams();

  const appointmentId = searchParams.get("appointmentId") || "";

  const validId =
    /^[1-9]\d*$/.test(appointmentId) &&
    Number.isSafeInteger(Number(appointmentId));

  return (
    <div className="bl-container">
      <div className="mx-auto w-full max-w-[640px] py-8 sm:py-12">
        {validId ? (
          <AppointmentConfirmation
            key={appointmentId}
            appointmentId={appointmentId}
          />
        ) : (
          <ConfirmationError message="The booking confirmation link contains an invalid appointment reference." />
        )}
      </div>
    </div>
  );
}
