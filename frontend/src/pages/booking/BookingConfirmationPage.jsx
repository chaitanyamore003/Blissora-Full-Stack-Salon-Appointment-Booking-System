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

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-brand
  focus-visible:ring-offset-2 focus-visible:ring-offset-surface
`;

const ACTION = `
  ${FOCUS}
  inline-flex min-h-[46px] items-center justify-center
  gap-2 rounded-xl px-5 py-3
  text-sm font-semibold
  transition-colors duration-200
  motion-reduce:transition-none
`;

const PRIMARY = `
  ${ACTION}
  border border-transparent
  bg-brand !text-brand-on
  hover:bg-brand-hover
`;

const SECONDARY = `
  ${ACTION}
  border border-line bg-surface !text-ink
  hover:border-brand-accent hover:bg-brand-soft
`;

const STATUS_CONTENT = {
  PENDING_PAYMENT: {
    label: "Payment pending",
    title: "Your appointment is awaiting payment.",
    description:
      "Payment has not been verified, so this appointment is not yet confirmed. Refresh the status if you have just completed checkout.",
    icon: "clock",
    tone: "bg-warning-soft text-warning",
  },

  CONFIRMED: {
    label: "Verification pending",
    title: "Payment confirmation is pending.",
    description:
      "Your appointment is marked as confirmed, but its paid status could not be verified. Refresh the status to check again.",
    icon: "info",
    tone: "bg-warning-soft text-warning",
  },

  COMPLETED: {
    label: "Completed",
    title: "Your appointment is complete.",
    description:
      "Thank you for visiting Blissora. Open your appointment details to view your visit and share your experience.",
    icon: "check",
    tone: "bg-brand-soft text-brand-text",
  },

  CANCELLED: {
    label: "Cancelled",
    title: "This appointment was cancelled.",
    description:
      "This booking is no longer scheduled. You can view its details or choose a new appointment.",
    icon: "close",
    tone: "bg-danger-soft text-danger",
  },

  NO_SHOW: {
    label: "No-show",
    title: "This appointment was marked as a no-show.",
    description:
      "Your appointment is recorded as a no-show. Open its details to review the booking information.",
    icon: "user",
    tone: "bg-secondary text-muted",
  },

  EXPIRED: {
    label: "Expired",
    title: "Your reservation has expired.",
    description:
      "This reservation is no longer active. Start a new booking to check the latest available times.",
    icon: "clock",
    tone: "bg-warning-soft text-warning",
  },
};

const PAYMENT_LABELS = {
  PAID: "Paid",
  PENDING: "Pending",
  EXPIRED: "Expired",
};

function getDisplayAmount(appointment) {
  const paymentAmount = appointment.payment?.amountPaise;

  // A verified payment's amount is stored in paise.
  if (
    appointment.payment?.status === "PAID" &&
    paymentAmount != null &&
    String(paymentAmount).trim() !== ""
  ) {
    const amountPaise = Number(paymentAmount);

    if (Number.isSafeInteger(amountPaise) && amountPaise >= 0) {
      return amountPaise / 100;
    }
  }

  // Use the booking's price snapshot rather than the current catalog price.
  const price = appointment.price;

  if (price == null || String(price).trim() === "") {
    return null;
  }

  const amount = Number(price);

  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function DetailRow({ label, value }) {
  return (
    <div
      className="
        flex items-start justify-between gap-4
        border-b border-line py-4 last:border-b-0
      "
    >
      <dt className="shrink-0 text-sm leading-6 text-muted">{label}</dt>

      <dd
        className="
          min-w-0 break-words text-right
          text-sm font-semibold leading-6 text-ink
        "
      >
        {value ?? "Not available"}
      </dd>
    </div>
  );
}

function ConfirmationSkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="
        overflow-hidden rounded-panel
        border border-line bg-surface shadow-card
      "
    >
      <span className="sr-only">Checking your appointment details…</span>

      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none"
      >
        <div className="border-b border-line p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 shrink-0 rounded-2xl bg-secondary" />

            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="h-3 w-28 rounded bg-secondary" />
              <div className="h-8 w-4/5 rounded bg-secondary" />
              <div className="h-4 w-full rounded bg-secondary" />
              <div className="h-3 w-36 rounded bg-secondary" />
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-[1.2fr_1fr]">
          <div className="space-y-5 p-6 sm:p-8">
            <div className="h-14 w-3/4 rounded-xl bg-secondary" />

            {[0, 1, 2].map((item) => (
              <div key={item} className="h-10 rounded-lg bg-secondary" />
            ))}
          </div>

          <div
            className="
              space-y-5 border-t border-line
              bg-canvas p-6 sm:p-8
              md:border-l md:border-t-0
            "
          >
            <div className="h-4 w-32 rounded bg-secondary" />
            <div className="h-10 w-36 rounded bg-secondary" />
            <div className="h-24 rounded-xl bg-secondary" />
          </div>
        </div>

        <div className="border-t border-line p-6 sm:px-8">
          <div className="h-12 w-full rounded-xl bg-secondary sm:w-52" />
        </div>
      </div>
    </section>
  );
}

function ConfirmationError({ message, onRetry }) {
  return (
    <section
      role="alert"
      aria-labelledby="confirmation-error-title"
      className="
        flex flex-col items-center gap-5
        rounded-panel border border-line
        bg-surface px-5 py-10 text-center
        shadow-card sm:px-8 sm:py-12
      "
    >
      <span
        aria-hidden="true"
        className="
          flex h-16 w-16 items-center justify-center
          rounded-2xl bg-danger-soft text-danger
        "
      >
        <BrandIcon name="info" size={28} />
      </span>

      <div className="flex max-w-md flex-col gap-3">
        <h1
          id="confirmation-error-title"
          className="
            font-display !text-2xl !font-extrabold
            !leading-tight !tracking-tight !text-ink
            sm:!text-3xl
          "
        >
          Appointment unavailable
        </h1>

        <p className="text-sm leading-7 text-muted">{message}</p>
      </div>

      <div
        className="
          mt-1 flex w-full flex-col gap-3
          sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center
        "
      >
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
  const paymentStatus = appointment.payment?.status;
  const paid = paymentStatus === "PAID";

  // Confirmation requires both values from the server.
  const confirmed = appointment.status === "CONFIRMED" && paid;

  const canRefresh =
    !confirmed && ["PENDING_PAYMENT", "CONFIRMED"].includes(appointment.status);

  const canBookAgain = ["EXPIRED", "CANCELLED"].includes(appointment.status);

  const canAccessInvoice = appointment.status === "COMPLETED" && paid;

  const content = confirmed
    ? {
        label: "Booking confirmed",
        title: "Your appointment is confirmed.",
        description:
          "Your payment has been verified. We look forward to welcoming you to Blissora.",
        icon: "check",
        tone: "bg-success-soft text-success",
      }
    : STATUS_CONTENT[appointment.status] || {
        label: "Appointment status",
        title: "Your appointment details.",
        description:
          "Open your appointment details for more information about this booking.",
        icon: "info",
        tone: "bg-secondary text-muted",
      };

  const staffName =
    appointment.staff?.user?.name || appointment.staffName || "Not specified";

  const detailsPath = `/account/appointments/${encodeURIComponent(
    appointment.id,
  )}`;

  const paymentLabel = PAYMENT_LABELS[paymentStatus] || "Unavailable";
  const amount = getDisplayAmount(appointment);

  const validStart = Number.isFinite(Date.parse(appointment.startDateTime));

  const validEnd = Number.isFinite(Date.parse(appointment.endDateTime));

  const duration = Number(appointment.durationMinutes);

  return (
    <section
      aria-labelledby="confirmation-title"
      className="
        overflow-hidden rounded-panel
        border border-line bg-surface shadow-card
      "
    >
      {/* Booking status */}
      <header className="border-b border-line p-5 sm:p-8">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:gap-5">
          <span
            aria-hidden="true"
            className={`
              flex h-14 w-14 shrink-0
              items-center justify-center rounded-2xl
              ${content.tone}
            `}
          >
            <BrandIcon name={content.icon} size={28} />
          </span>

          <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
            <span
              className={`
                inline-flex items-center gap-2 rounded-full
                px-3 py-1 text-xs font-semibold
                ${content.tone}
              `}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-current"
              />

              {content.label}
            </span>

            <h1
              id="confirmation-title"
              className="
                font-display !text-2xl !font-extrabold
                !leading-tight !tracking-tight !text-ink
                sm:!text-3xl
              "
            >
              {content.title}
            </h1>

            <p className="max-w-2xl text-sm leading-7 text-muted">
              {content.description}
            </p>

            <p className="text-xs leading-6 text-muted">
              Booking reference{" "}
              <span className="break-all font-semibold tabular-nums text-ink">
                #{appointment.id}
              </span>
            </p>
          </div>
        </div>
      </header>

      {/* Appointment and payment information */}
      <div className="grid md:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0 p-5 sm:p-8">
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="
                flex h-12 w-12 shrink-0 items-center
                justify-center rounded-xl
                bg-brand-soft text-brand-text
              "
            >
              <BrandIcon name="scissors" size={23} />
            </span>

            <div className="flex min-w-0 flex-col gap-1">
              <p
                className="
                  text-[11px] font-semibold
                  uppercase tracking-eyebrow text-muted
                "
              >
                Your treatment
              </p>

              <h2
                className="
                  break-words font-display !text-xl
                  !font-extrabold !leading-snug
                  !tracking-tight !text-ink
                "
              >
                {appointment.serviceName || "Salon appointment"}
              </h2>

              <p className="break-words text-sm leading-6 text-muted">
                With <span className="font-medium text-ink">{staffName}</span>
              </p>
            </div>
          </div>

          <dl className="mt-6 border-t border-line">
            <DetailRow
              label="Date"
              value={
                validStart
                  ? formatBookingDate(appointment.startDateTime)
                  : "Not available"
              }
            />

            <DetailRow
              label="Time (IST)"
              value={
                validStart && validEnd
                  ? formatSlotRange(
                      appointment.startDateTime,
                      appointment.endDateTime,
                    )
                  : "Not available"
              }
            />

            <DetailRow
              label="Duration"
              value={
                Number.isFinite(duration) && duration > 0
                  ? formatDuration(duration)
                  : "Not available"
              }
            />
          </dl>

          {canAccessInvoice && (
            <div
              className="
                mt-4 flex items-start gap-2.5
                rounded-xl border border-line
                bg-canvas p-4
              "
            >
              <BrandIcon
                name="info"
                size={17}
                className="mt-0.5 shrink-0 text-brand-text"
              />

              <p className="text-xs leading-6 text-muted">
                Open your appointment details to access any available invoice
                and manage your review.
              </p>
            </div>
          )}
        </div>

        <aside
          aria-labelledby="payment-summary-title"
          className="
            min-w-0 border-t border-line
            bg-canvas p-5 sm:p-8
            md:border-l md:border-t-0
          "
        >
          <h2
            id="payment-summary-title"
            className="
              font-display !text-base !font-bold
              !tracking-tight !text-ink
            "
          >
            Payment summary
          </h2>

          <div className="mt-5 flex flex-col gap-2">
            <p className="text-xs font-medium text-muted">
              {paid ? "Amount paid · test payment" : "Appointment amount"}
            </p>

            <p
              className="
                break-words font-display text-3xl
                font-extrabold leading-tight
                tracking-headline text-ink
              "
            >
              {amount !== null ? formatPrice(amount) : "Not available"}
            </p>
          </div>

          <dl className="mt-5 border-t border-line">
            <DetailRow
              label="Payment status"
              value={
                <span
                  className={[
                    "inline-flex items-center gap-1.5",
                    paid ? "text-success" : "text-muted",
                  ].join(" ")}
                >
                  {paid && <BrandIcon name="check" size={16} />}
                  {paymentLabel}
                </span>
              }
            />
          </dl>

          <div
            className="
              mt-5 flex items-start gap-3
              rounded-xl bg-brand-soft p-4
            "
          >
            <BrandIcon
              name="info"
              size={18}
              className="mt-0.5 shrink-0 text-brand-text"
            />

            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="text-xs font-semibold text-brand-text">
                Razorpay Test Mode
              </p>

              <p className="text-xs leading-6 text-muted">
                This booking uses test payments. No real money is collected.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Customer actions */}
      <footer className="border-t border-line p-5 sm:px-8 sm:py-6">
        <div className="grid gap-3 sm:flex sm:flex-wrap">
          <Link to={detailsPath} className={PRIMARY}>
            View appointment
            <BrandIcon name="arrow" size={18} />
          </Link>

          <Link to="/account/appointments" className={SECONDARY}>
            My appointments
          </Link>

          {canRefresh && (
            <button type="button" onClick={onRefresh} className={SECONDARY}>
              Refresh status
            </button>
          )}

          {canBookAgain && (
            <Link to="/booking" className={SECONDARY}>
              Book another appointment
            </Link>
          )}
        </div>
      </footer>
    </section>
  );
}

function AppointmentConfirmation({ appointmentId }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  // A refresh immediately returns to the loading state.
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
          throw new Error(
            "We could not read your appointment details. Please try again.",
          );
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
              "Unable to retrieve your appointment. Please try again.",
        });
      }
    }

    void loadAppointment();

    return () => {
      controller.abort();
    };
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
      <div className="mx-auto w-full max-w-4xl py-6 sm:py-10 lg:py-12">
        <nav aria-label="Booking navigation" className="mb-5 sm:mb-6">
          <Link
            to="/"
            className={`
              ${FOCUS}
              group inline-flex min-h-[44px]
              items-center gap-2 rounded-xl
              border border-line bg-surface
              px-4 py-2.5 text-sm font-semibold !text-ink
              transition-colors duration-200
              hover:border-brand-accent hover:bg-brand-soft
              motion-reduce:transition-none
            `}
          >
            <BrandIcon name="arrow" size={17} className="rotate-180" />
            Back to home
          </Link>
        </nav>

        {validId ? (
          <AppointmentConfirmation
            key={appointmentId}
            appointmentId={appointmentId}
          />
        ) : (
          <ConfirmationError message="The booking confirmation link contains an invalid appointment reference. Open My appointments to find your booking." />
        )}
      </div>
    </div>
  );
}
