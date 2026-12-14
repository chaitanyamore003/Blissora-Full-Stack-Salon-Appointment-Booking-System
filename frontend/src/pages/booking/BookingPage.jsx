import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import { getServices } from "../../api/service.api";
import { getAvailability } from "../../api/availability.api";

import {
  createAppointment,
  getAppointmentById,
  verifyAppointmentPayment,
} from "../../api/appointment.api";

import { getErrorInfo } from "../../api/client.api";
import { openRazorpayCheckout } from "../../utils/razorpay";

import {
  getBookingDateRange,
  isBookingDateAllowed,
  formatBookingDate,
  formatSlotTime,
  formatSlotRange,
  formatPrice,
  formatDuration,
  getReservationExpiry,
  isReservationExpired,
  formatCountdown,
} from "../../utils/booking";

import BrandIcon from "../../components/brand/BrandIcon";

import {
  ServicePicker,
  BookingDatePicker,
} from "../../components/booking/BookingPickers";

// ============================================================
// SHARED STYLES
// ============================================================

const FOCUS = `
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-brand
  focus-visible:ring-offset-2 focus-visible:ring-offset-surface
`;

const FIELD = `
  ${FOCUS}
  min-h-[48px] w-full min-w-0
  rounded-xl border border-line
  bg-canvas px-4 py-3
  text-base leading-6 text-ink
  placeholder:text-placeholder caret-brand
  transition-colors duration-200
  hover:border-brand-accent
  disabled:cursor-not-allowed disabled:opacity-60
  motion-reduce:transition-none
  sm:text-sm
  [color-scheme:inherit]
`;

const PRIMARY = `
  ${FOCUS}
  inline-flex min-h-[48px] w-full
  items-center justify-center gap-2
  rounded-xl border border-transparent
  bg-brand px-5 py-3
  text-sm font-semibold !text-brand-on
  transition-colors duration-200
  hover:bg-brand-hover
  disabled:cursor-not-allowed disabled:opacity-50
  motion-reduce:transition-none
`;

const TEXT_ACTION = `
  ${FOCUS}
  inline-flex min-h-[40px] items-center justify-center
  gap-2 rounded-lg px-2 py-2
  text-sm font-semibold !text-brand-text
  underline-offset-4 hover:underline
  disabled:cursor-not-allowed disabled:opacity-50
`;

const TERMINAL_STATUSES = new Set([
  "EXPIRED",
  "CANCELLED",
  "COMPLETED",
  "NO_SHOW",
]);

// ============================================================
// HELPERS
// ============================================================

function errorMessage(error, fallback) {
  return error?.response
    ? getErrorInfo(error).message || fallback
    : error?.message || fallback;
}

function displayPrice(value) {
  if (value == null || String(value).trim() === "") {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? formatPrice(amount) : "—";
}

function displayDuration(value) {
  const duration = Number(value);

  return Number.isSafeInteger(duration) && duration > 0
    ? formatDuration(duration)
    : "—";
}

function extractAppointment(data) {
  return data?.appointment ?? data;
}

function validAppointmentId(id) {
  return (
    /^[1-9]\d*$/.test(String(id ?? "")) && Number.isSafeInteger(Number(id))
  );
}

function validPaymentResponse(data) {
  return [
    data?.razorpay_order_id,
    data?.razorpay_payment_id,
    data?.razorpay_signature,
  ].every((value) => typeof value === "string" && value.trim().length > 0);
}

// ============================================================
// LOAD COMPLETE SERVICE CATALOG
// ============================================================

async function loadCatalog(signal) {
  const firstPage = await getServices(
    {
      page: 1,
      limit: 10,
      sort: "name",
    },
    { signal },
  );

  const totalPages = Number(firstPage?.pagination?.totalPages);

  if (
    !Array.isArray(firstPage?.services) ||
    !Number.isSafeInteger(totalPages) ||
    totalPages < 0
  ) {
    throw new Error("Unable to read the treatment catalog.");
  }

  const records = [...firstPage.services];

  for (let page = 2; page <= totalPages; page += 1) {
    const data = await getServices(
      {
        page,
        limit: 10,
        sort: "name",
      },
      { signal },
    );

    if (!Array.isArray(data?.services)) {
      throw new Error("Unable to load the complete treatment catalog.");
    }

    records.push(...data.services);
  }

  return [
    ...new Map(
      records
        .filter((service) => service.isActive !== false)
        .map((service) => [String(service.id), service]),
    ).values(),
  ];
}

// ============================================================
// BOOKING SECTION
// ============================================================

function BookingSection({ number, title, description, children }) {
  return (
    <section
      className="
        flex min-w-0 flex-col gap-5
        rounded-panel border border-line
        bg-surface p-5 shadow-soft sm:p-6
      "
    >
      <header className="flex items-start gap-3.5">
        <span
          aria-hidden="true"
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center rounded-xl
            bg-brand-soft text-sm font-bold
            tabular-nums text-brand-text
          "
        >
          {number}
        </span>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            className="
              font-display !text-lg !font-extrabold
              !leading-snug !tracking-tight !text-ink
            "
          >
            {title}
          </h2>

          <p className="text-sm leading-6 text-muted">{description}</p>
        </div>
      </header>

      {children}
    </section>
  );
}

// ============================================================
// NOTICE
// ============================================================

function Notice({ children, error = false, onRetry }) {
  return (
    <div
      role={error ? "alert" : undefined}
      className={[
        "flex min-w-0 items-start gap-3",
        "rounded-xl border p-4 text-sm leading-6",
        error
          ? "border-danger/20 bg-danger-soft text-danger"
          : "border-line bg-canvas text-muted",
      ].join(" ")}
    >
      <BrandIcon
        name="info"
        size={18}
        className={[
          "mt-0.5 shrink-0",
          error ? "text-danger" : "text-brand-text",
        ].join(" ")}
      />

      <div className="min-w-0 flex-1 break-words">
        {children}

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={`
              ${FOCUS}
              mt-2 block rounded-md
              py-1 text-sm font-semibold
              underline underline-offset-4
              disabled:cursor-not-allowed
              disabled:opacity-50
            `}
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================
// SUMMARY ROW
// ============================================================

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-sm leading-6 text-muted">{label}</dt>

      <dd
        className="
          min-w-0 break-words text-right
          text-sm font-semibold leading-6 text-ink
        "
      >
        {value ?? "Not selected"}
      </dd>
    </div>
  );
}

// ============================================================
// LOADING SLOTS
// ============================================================

function LoadingSlots() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading appointment availability…</span>

      <div
        aria-hidden="true"
        className="
          grid grid-cols-2 gap-3
          sm:grid-cols-3 xl:grid-cols-4
        "
      >
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="
                h-12 animate-pulse rounded-xl
                bg-secondary motion-reduce:animate-none
              "
          />
        ))}
      </div>
    </div>
  );
}

// ============================================================
// MAIN BOOKING FLOW
// ============================================================

function BookingFlow({ user, authLoading }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const [catalog, setCatalog] = useState(null);
  const [catalogAttempt, setCatalogAttempt] = useState(0);

  const [availabilityResult, setAvailabilityResult] = useState(null);

  const [availabilityAttempt, setAvailabilityAttempt] = useState(0);

  const [notes, setNotes] = useState("");

  const [reservation, setReservation] = useState(null);

  const [paymentResponse, setPaymentResponse] = useState(null);

  const [paymentBusy, setPaymentBusy] = useState(false);

  const [paymentError, setPaymentError] = useState("");

  const [paymentMessage, setPaymentMessage] = useState("");

  const [terminal, setTerminal] = useState(false);
  const [checkOnly, setCheckOnly] = useState(false);

  const [creationUncertain, setCreationUncertain] = useState(false);

  const [now, setNow] = useState(Date.now);

  const paymentLock = useRef(false);
  const mounted = useRef(true);

  const isCustomer = user?.role === "CUSTOMER";

  const { minDate, maxDate } = getBookingDateRange();

  // ==========================================================
  // QUERY PARAMETERS
  // ==========================================================

  const requestedServiceId = searchParams.get("serviceId") || "";

  const requestedStaffId = searchParams.get("staffId") || "";

  const requestedDate = searchParams.get("date");

  const requestedSlot = searchParams.get("startDateTime") || "";

  const date = isBookingDateAllowed(requestedDate) ? requestedDate : minDate;

  // ==========================================================
  // CURRENT SERVICE
  // ==========================================================

  const currentCatalog = catalog?.attempt === catalogAttempt ? catalog : null;

  const services = currentCatalog?.services || [];

  const service =
    services.find((item) => String(item.id) === requestedServiceId) || null;

  const serviceId = service ? String(service.id) : "";

  // ==========================================================
  // CURRENT AVAILABILITY
  // ==========================================================

  const availabilityKey = JSON.stringify([
    serviceId,
    date,
    availabilityAttempt,
  ]);

  const currentAvailability =
    availabilityResult?.key === availabilityKey ? availabilityResult : null;

  const availability = currentAvailability?.data;

  const availabilityLoading = Boolean(serviceId) && !currentAvailability;

  const professionals = availability?.staff || [];

  const professional =
    professionals.find(
      (member) => String(member.staffId) === requestedStaffId,
    ) || null;

  const slots = (professional?.slots || []).filter(
    (slot) => Date.parse(slot.startDateTime) > now,
  );

  const selectedSlot =
    slots.find((slot) => slot.startDateTime === requestedSlot) || null;

  const closed = availability?.closureReason;

  const canBook = Boolean(
    service &&
    professional &&
    selectedSlot &&
    !closed &&
    !availabilityLoading &&
    !currentAvailability?.error,
  );

  // ==========================================================
  // RESERVATION STATE
  // ==========================================================

  const reservedAppointment = reservation?.appointment;

  const reservationExpiry = getReservationExpiry(reservedAppointment);

  const reservationTimeEnded =
    Boolean(reservedAppointment) &&
    isReservationExpired(reservedAppointment, now);

  const selectionLocked =
    paymentBusy || Boolean(reservation) || creationUncertain;

  // Preserve the original selection after reservation.
  const summary = reservation?.selection || {
    serviceName: service?.name,
    category: service?.category,
    staffName: professional?.name,
    date,
    startDateTime: selectedSlot?.startDateTime,
    endDateTime: selectedSlot?.endDateTime,
    durationMinutes: service?.durationMinutes,
    price: service?.price,
  };

  const orderAmount = reservedAppointment?.payment?.amountPaise;

  const summaryPrice =
    orderAmount != null &&
    String(orderAmount).trim() !== "" &&
    Number.isSafeInteger(Number(orderAmount)) &&
    Number(orderAmount) > 0
      ? Number(orderAmount) / 100
      : (reservedAppointment?.price ?? summary.price);

  // ==========================================================
  // SELECTION MANAGEMENT
  // ==========================================================

  function updateSelection(changes) {
    const next = new URLSearchParams(searchParams);

    Object.entries(changes).forEach(([key, value]) => {
      if (value == null || value === "") {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });

    setSearchParams(next, {
      replace: true,
    });
  }

  function selectService(value) {
    updateSelection({
      serviceId: value,
      date,
      staffId: "",
      startDateTime: "",
    });
  }

  function selectDate(value) {
    if (!isBookingDateAllowed(value)) return;

    updateSelection({
      date: value,
      startDateTime: "",
    });
  }

  function selectProfessional(value) {
    updateSelection({
      staffId: value,
      startDateTime: "",
    });
  }

  function refreshAvailability() {
    updateSelection({
      startDateTime: "",
    });

    setAvailabilityAttempt((value) => value + 1);
  }

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // ==========================================================
  // FETCH SERVICE CATALOG
  // ==========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCatalog() {
      try {
        const data = await loadCatalog(controller.signal);

        if (controller.signal.aborted) return;

        setCatalog({
          attempt: catalogAttempt,
          services: data,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setCatalog({
          attempt: catalogAttempt,
          error: errorMessage(error, "Unable to load treatments."),
        });
      }
    }

    void fetchCatalog();

    return () => controller.abort();
  }, [catalogAttempt]);

  // ==========================================================
  // FETCH AVAILABILITY
  // ==========================================================

  useEffect(() => {
    if (!serviceId) return;

    const controller = new AbortController();

    async function fetchAvailability() {
      try {
        const data = await getAvailability(
          {
            serviceId,
            date,
          },
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(data?.staff)) {
          throw new Error("Unable to read appointment availability.");
        }

        setAvailabilityResult({
          key: availabilityKey,
          data,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        setAvailabilityResult({
          key: availabilityKey,
          error: errorMessage(
            error,
            "Unable to load appointment availability.",
          ),
        });
      }
    }

    void fetchAvailability();

    return () => controller.abort();
  }, [serviceId, date, availabilityKey]);

  // ==========================================================
  // RESERVATION COUNTDOWN
  // ==========================================================

  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(Date.now()),
      reservation && !terminal ? 1000 : 15000,
    );

    return () => window.clearInterval(timer);
  }, [reservation, terminal]);

  // ==========================================================
  // APPOINTMENT STATUS
  // ==========================================================

  async function fetchAppointment(id) {
    const data = await getAppointmentById(id);

    const appointment = extractAppointment(data);

    if (
      String(appointment?.id) !== String(id) ||
      typeof appointment?.status !== "string"
    ) {
      throw new Error("Unable to confirm appointment status.");
    }

    return appointment;
  }

  function syncReservation(current, latest) {
    const updated = {
      ...current,

      appointment: {
        ...current.appointment,
        ...latest,

        // Do not retain outdated payment information.
        payment: latest.payment ?? null,
      },
    };

    setReservation(updated);
    setNow(Date.now());

    return updated;
  }

  function handleTerminalStatus(appointment) {
    if (!mounted.current) return true;

    if (
      validAppointmentId(appointment?.id) &&
      appointment.status === "CONFIRMED" &&
      appointment.payment?.status === "PAID"
    ) {
      navigate(
        `/booking/confirmation?appointmentId=${encodeURIComponent(
          appointment.id,
        )}`,
        { replace: true },
      );

      return true;
    }

    if (TERMINAL_STATUSES.has(appointment?.status)) {
      setTerminal(true);
      setPaymentError("");

      setPaymentMessage(
        appointment.status === "EXPIRED"
          ? "Your reservation has expired. Select another available time."
          : `This appointment is ${appointment.status
              .toLowerCase()
              .replaceAll("_", " ")}. View its details in My appointments.`,
      );

      return true;
    }

    return false;
  }

  function resetBooking() {
    if (paymentLock.current) return;

    setReservation(null);
    setPaymentResponse(null);
    setTerminal(false);
    setCheckOnly(false);
    setCreationUncertain(false);
    setPaymentError("");
    setPaymentMessage("");
    setNow(Date.now());

    refreshAvailability();
  }

  // ==========================================================
  // RESERVATION AND PAYMENT
  // ==========================================================

  async function handlePayment() {
    if (paymentLock.current || authLoading || terminal || creationUncertain) {
      return;
    }

    if (!reservation && !canBook) return;

    if (!user) {
      navigate("/login", {
        state: {
          from: location,
          backgroundLocation: location,
        },
      });

      return;
    }

    if (!isCustomer) {
      setPaymentError(
        "Please sign in with a customer account to book an appointment.",
      );

      return;
    }

    paymentLock.current = true;

    setPaymentBusy(true);
    setPaymentError("");
    setPaymentMessage("");

    let current = reservation;
    let credentials = paymentResponse;
    let creating = false;
    let checkoutSubmitted = Boolean(credentials);

    try {
      // ------------------------------------------------------
      // CREATE APPOINTMENT RESERVATION
      // ------------------------------------------------------

      if (!current) {
        if (
          !isBookingDateAllowed(date) ||
          !selectedSlot ||
          Date.parse(selectedSlot.startDateTime) <= Date.now()
        ) {
          refreshAvailability();

          throw new Error(
            "This slot is no longer available. Select another time.",
          );
        }

        creating = true;

        const data = await createAppointment({
          serviceId: service.id,
          staffId: professional.staffId,
          startDateTime: selectedSlot.startDateTime,
          notes,
        });

        if (!mounted.current) return;

        const appointment = extractAppointment(data);

        if (!validAppointmentId(appointment?.id)) {
          throw new Error("Unable to confirm reservation creation.");
        }

        current = {
          appointment,

          // Preserve the original Razorpay order.
          checkoutAppointment: appointment,

          selection: {
            serviceName: appointment.serviceName || service.name,

            category: service.category,

            staffName:
              appointment.staff?.user?.name ||
              appointment.staffName ||
              professional.name,

            date: appointment.startDateTime || date,

            startDateTime:
              appointment.startDateTime || selectedSlot.startDateTime,

            endDateTime: appointment.endDateTime || selectedSlot.endDateTime,

            durationMinutes:
              appointment.durationMinutes ?? service.durationMinutes,

            price: appointment.price,
          },
        };

        setReservation(current);
        setNow(Date.now());

        creating = false;

        if (handleTerminalStatus(appointment)) {
          return;
        }
      } else {
        // Check existing reservation before retrying.
        const latest = await fetchAppointment(current.appointment.id);

        if (!mounted.current) return;

        current = syncReservation(current, latest);

        if (handleTerminalStatus(latest)) {
          return;
        }
      }

      const appointment = current.appointment;

      // ------------------------------------------------------
      // VERIFY CHECKOUT ELIGIBILITY
      // ------------------------------------------------------

      if (
        appointment.status !== "PENDING_PAYMENT" ||
        appointment.payment?.status !== "PENDING"
      ) {
        setCheckOnly(true);

        setPaymentMessage(
          "Payment is not currently awaiting checkout. Check the appointment status again or view My appointments.",
        );

        return;
      }

      // ------------------------------------------------------
      // OPEN RAZORPAY CHECKOUT
      // ------------------------------------------------------

      if (!credentials) {
        if (checkOnly) {
          setPaymentMessage(
            "Checkout eligibility could not be confirmed. Check this appointment's status again or view My appointments before making another payment.",
          );

          return;
        }

        if (
          isReservationExpired(appointment) ||
          isReservationExpired(current.checkoutAppointment)
        ) {
          setCheckOnly(true);

          setPaymentMessage(
            "Checkout is unavailable. Check the reservation status again before making another booking.",
          );

          return;
        }

        const originalOrder = current.checkoutAppointment.payment;

        const latestOrder = appointment.payment;

        if (
          !originalOrder?.razorpayOrderId ||
          latestOrder.razorpayOrderId !== originalOrder.razorpayOrderId ||
          latestOrder.amountPaise == null ||
          Number(latestOrder.amountPaise) !==
            Number(originalOrder.amountPaise) ||
          latestOrder.currency !== originalOrder.currency
        ) {
          setCheckOnly(true);

          throw new Error(
            "Unable to verify the original payment order. Check your appointment details.",
          );
        }

        if (!mounted.current) return;

        const checkout = await openRazorpayCheckout(
          current.checkoutAppointment,
          user,
        );

        if (!mounted.current) return;

        if (checkout?.status === "dismissed" || checkout?.status === "failed") {
          setPaymentMessage(
            checkout.message ||
              "Payment was not completed. You can retry payment for this reservation.",
          );

          return;
        }

        if (checkout?.status !== "submitted") {
          setCheckOnly(true);

          throw new Error(
            "Unable to confirm checkout status. Check your appointment before paying again.",
          );
        }

        checkoutSubmitted = true;

        if (
          !validPaymentResponse(checkout.paymentResponse) ||
          checkout.paymentResponse.razorpay_order_id !==
            originalOrder.razorpayOrderId
        ) {
          setCheckOnly(true);

          throw new Error("Incomplete payment verification response.");
        }

        credentials = checkout.paymentResponse;

        // Keep verification credentials in memory only.
        setPaymentResponse(credentials);
        setCheckOnly(true);
      }

      // ------------------------------------------------------
      // VERIFY PAYMENT
      // ------------------------------------------------------

      if (!mounted.current) return;

      const data = await verifyAppointmentPayment(appointment.id, credentials);

      if (!mounted.current) return;

      const verified = extractAppointment(data);

      if (
        String(verified?.id) === String(appointment.id) &&
        typeof verified?.status === "string"
      ) {
        current = syncReservation(current, verified);

        if (handleTerminalStatus(verified)) {
          return;
        }
      }

      // Retrieve current state if verification was partial.
      const latest = await fetchAppointment(appointment.id);

      if (!mounted.current) return;

      current = syncReservation(current, latest);

      if (!handleTerminalStatus(latest)) {
        setCheckOnly(true);

        setPaymentMessage(
          "Payment confirmation is not yet available. Check the payment status again.",
        );
      }
    } catch (error) {
      if (!mounted.current) return;

      const status = error?.response?.status;

      if (creating && !current) {
        if ([400, 409, 422].includes(status)) {
          setPaymentError(
            errorMessage(error, "Unable to reserve this appointment."),
          );

          if (status === 409) {
            refreshAvailability();
          }
        } else {
          // The POST request may have created a reservation
          // even when its response could not be confirmed.
          setCreationUncertain(true);

          setPaymentError(
            "Reservation creation could not be confirmed. Check My appointments before attempting another booking.",
          );
        }
      } else if (error?.code === "PAYMENT_RESPONSE_UNCERTAIN") {
        setCheckOnly(true);

        setPaymentError(
          "The payment response could not be confirmed. Use Check payment status before making another payment.",
        );
      } else if (checkoutSubmitted || credentials) {
        setCheckOnly(true);

        setPaymentError(
          "Payment verification could not be confirmed. Check payment status before making another payment.",
        );
      } else {
        setPaymentError(
          errorMessage(error, "Unable to complete your booking."),
        );
      }
    } finally {
      paymentLock.current = false;

      if (mounted.current) {
        setPaymentBusy(false);
      }
    }
  }

  // ==========================================================
  // DISPLAY MESSAGES
  // ==========================================================

  const paymentButtonLabel = authLoading
    ? "Checking your session…"
    : paymentBusy
      ? "Processing…"
      : paymentResponse || checkOnly || reservationTimeEnded
        ? "Check payment status"
        : reservation
          ? "Retry test payment"
          : !user
            ? "Sign in to continue"
            : "Continue to test payment";

  const closedMessage =
    closed === "HOLIDAY"
      ? "The salon is closed for a holiday on this date."
      : closed === "SALON_CLOSED"
        ? "The salon is closed on this date."
        : "Appointment availability is currently restricted.";

  // ==========================================================
  // PAGE UI
  // ==========================================================

  return (
    <section
      aria-labelledby="booking-title"
      className="
        bl-container min-h-[75vh]
        pb-12 pt-6 sm:pb-16 sm:pt-10
      "
    >
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 sm:mb-8">
        <ol className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <li>
            <Link
              to="/"
              className={`
                ${FOCUS}
                inline-flex rounded-md py-1
                hover:text-brand-text
              `}
            >
              Home
            </Link>
          </li>

          <li aria-hidden="true">
            <BrandIcon name="chevron" size={13} />
          </li>

          <li>
            <Link
              to="/services"
              className={`
                ${FOCUS}
                inline-flex rounded-md py-1
                hover:text-brand-text
              `}
            >
              Treatments
            </Link>
          </li>

          <li aria-hidden="true">
            <BrandIcon name="chevron" size={13} />
          </li>

          <li aria-current="page" className="font-semibold text-ink">
            Book appointment
          </li>
        </ol>
      </nav>

      {/* Page header */}
      <header
        className="
          mb-7 flex flex-col items-start gap-5
          sm:mb-8
          lg:flex-row lg:items-end
          lg:justify-between
        "
      >
        <div className="flex min-w-0 flex-col gap-3">
          <p
            className="
              text-[11px] font-semibold uppercase
              tracking-eyebrow text-brand-text
            "
          >
            Your next visit
          </p>

          <h1
            id="booking-title"
            className="
              font-display !text-3xl !font-extrabold
              !leading-tight !tracking-headline
              !text-ink sm:!text-4xl
            "
          >
            Book your appointment
          </h1>

          <p className="max-w-xl text-sm leading-7 text-muted">
            Choose your treatment, your professional and a time that works for
            you.
          </p>
        </div>

        <span
          className="
            inline-flex shrink-0 items-center gap-2
            rounded-full border border-line
            bg-surface px-3.5 py-2
            text-xs font-medium text-muted
          "
        >
          <BrandIcon name="lock" size={14} className="text-brand-text" />
          Test payments only
        </span>
      </header>

      {/* Main booking layout */}
      <div
        className="
          grid min-w-0 items-start gap-6
          lg:grid-cols-[minmax(0,1fr)_350px]
          xl:grid-cols-[minmax(0,1fr)_380px]
          xl:gap-8
        "
      >
        {/* Appointment selection */}
        <fieldset
          disabled={selectionLocked}
          className="flex min-w-0 flex-col gap-5"
        >
          <legend className="sr-only">Appointment preferences</legend>

          {/* ==================================================
              STEP 01 — TREATMENT
          ================================================== */}

          <BookingSection
            number="01"
            title="Choose your treatment"
            description="Start with the service you would like to book."
          >
            {!currentCatalog ? (
              <div role="status" aria-live="polite">
                <span className="sr-only">Loading treatments…</span>

                <div
                  aria-hidden="true"
                  className="
                    h-[76px] animate-pulse rounded-2xl
                    bg-secondary motion-reduce:animate-none
                  "
                />
              </div>
            ) : currentCatalog.error ? (
              <Notice
                error
                onRetry={() => setCatalogAttempt((value) => value + 1)}
              >
                {currentCatalog.error}
              </Notice>
            ) : !services.length ? (
              <Notice>No treatments are currently available.</Notice>
            ) : (
              <>
                {/* Custom themed service dropdown */}
                <ServicePicker
                  services={services}
                  value={serviceId}
                  onChange={selectService}
                  formatPrice={displayPrice}
                  formatDuration={displayDuration}
                  disabled={selectionLocked}
                />

                {/* Selected treatment information */}
                {service && (
                  <div
                    className="
                      flex flex-wrap items-start
                      justify-between gap-4
                      rounded-xl border border-line
                      bg-canvas p-4
                    "
                  >
                    <div className="flex min-w-0 flex-col gap-2">
                      <p className="break-words text-sm font-semibold text-ink">
                        {service.name}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                        {service.category && (
                          <>
                            <span>{service.category}</span>

                            <span aria-hidden="true">·</span>
                          </>
                        )}

                        <span className="inline-flex items-center gap-1.5">
                          <BrandIcon name="clock" size={13} />

                          {displayDuration(service.durationMinutes)}
                        </span>
                      </div>
                    </div>

                    <p
                      className="
                        font-display text-lg
                        font-extrabold tracking-tight
                        text-ink
                      "
                    >
                      {displayPrice(service.price)}
                    </p>
                  </div>
                )}
              </>
            )}
          </BookingSection>

          {/* ==================================================
              STEP 02 — DATE
          ================================================== */}

          <BookingSection
            number="02"
            title="Choose a date"
            description="Find a day that fits your schedule."
          >
            {/* Custom themed calendar */}
            <BookingDatePicker
              value={date}
              minDate={minDate}
              maxDate={maxDate}
              onChange={selectDate}
              formatDate={formatBookingDate}
              disabled={!service || selectionLocked}
            />

            <p
              id="booking-timezone"
              className="
                flex items-start gap-2
                text-xs leading-6 text-muted
              "
            >
              <BrandIcon
                name="clock"
                size={15}
                className="
                  mt-1 shrink-0 text-brand-text
                "
              />
              All appointment times are shown in IST (Asia/Kolkata).
            </p>
          </BookingSection>

          {/* ==================================================
              STEP 03 — PROFESSIONAL
          ================================================== */}

          <BookingSection
            number="03"
            title="Select your professional"
            description="Choose someone offering your selected treatment."
          >
            {!service ? (
              <Notice>Select a treatment to find professionals.</Notice>
            ) : availabilityLoading ? (
              <LoadingSlots />
            ) : currentAvailability?.error ? (
              <Notice error onRetry={refreshAvailability}>
                {currentAvailability.error}
              </Notice>
            ) : closed ? (
              <Notice>{closedMessage} Please choose another date.</Notice>
            ) : !professionals.length ? (
              <Notice>
                No eligible professionals were found for this date. Please try
                another day.
              </Notice>
            ) : (
              <div
                role="group"
                aria-label="Available professionals"
                className="grid gap-3 sm:grid-cols-2"
              >
                {professionals.map((member) => {
                  const active = String(member.staffId) === requestedStaffId;

                  const slotCount = (member.slots || []).filter(
                    (slot) => Date.parse(slot.startDateTime) > now,
                  ).length;

                  const initial = member.name?.trim()?.charAt(0).toUpperCase();

                  return (
                    <button
                      key={member.staffId}
                      type="button"
                      aria-pressed={active}
                      disabled={slotCount === 0}
                      onClick={() => selectProfessional(member.staffId)}
                      className={[
                        FOCUS,
                        "flex min-w-0 items-center gap-3",
                        "rounded-xl border p-4 text-left text-ink",
                        "transition-colors duration-200",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                        "motion-reduce:transition-none",
                        active
                          ? "border-brand bg-brand-soft"
                          : "border-line bg-surface hover:border-brand-accent hover:bg-canvas",
                      ].join(" ")}
                    >
                      {/* Professional avatar */}
                      <span
                        aria-hidden="true"
                        className={[
                          "flex h-11 w-11 shrink-0",
                          "items-center justify-center rounded-full",
                          "text-sm font-bold",
                          active
                            ? "bg-brand text-brand-on"
                            : "bg-secondary text-ink",
                        ].join(" ")}
                      >
                        {initial || <BrandIcon name="user" size={20} />}
                      </span>

                      {/* Professional information */}
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="break-words text-sm font-semibold text-ink">
                          {member.name || "Salon professional"}
                        </span>

                        <span className="text-xs leading-5 text-muted">
                          {slotCount === 0
                            ? "No available times"
                            : `${slotCount} available ${
                                slotCount === 1 ? "time" : "times"
                              }`}
                        </span>
                      </span>

                      {active && (
                        <BrandIcon
                          name="check"
                          size={18}
                          className="
                            shrink-0 text-brand-text
                          "
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </BookingSection>

          {/* ==================================================
              STEP 04 — APPOINTMENT TIME
          ================================================== */}

          <BookingSection
            number="04"
            title="Choose an appointment time"
            description="Select an available time for your visit."
          >
            {availabilityLoading ? (
              <LoadingSlots />
            ) : closed ? (
              <Notice>{closedMessage}</Notice>
            ) : currentAvailability?.error ? (
              <Notice>Availability could not be loaded.</Notice>
            ) : !professional ? (
              <Notice>Select a professional to view available times.</Notice>
            ) : !slots.length ? (
              <Notice onRetry={refreshAvailability}>
                No available times remain for this professional. Choose another
                professional or date.
              </Notice>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-muted">
                    {formatBookingDate(date)}
                  </p>

                  <button
                    type="button"
                    onClick={refreshAvailability}
                    className={TEXT_ACTION}
                  >
                    Refresh times
                  </button>
                </div>

                <div
                  role="group"
                  aria-label="Available appointment times"
                  className="
                    grid grid-cols-2 gap-3
                    sm:grid-cols-3 xl:grid-cols-4
                  "
                >
                  {slots.map((slot) => {
                    const active =
                      selectedSlot?.startDateTime === slot.startDateTime;

                    return (
                      <button
                        key={slot.startDateTime}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updateSelection({
                            date,
                            startDateTime: slot.startDateTime,
                          })
                        }
                        className={[
                          FOCUS,
                          "inline-flex min-h-[48px]",
                          "items-center justify-center",
                          "rounded-xl border px-3 py-3",
                          "text-sm font-semibold tabular-nums",
                          "transition-colors duration-200",
                          "disabled:cursor-not-allowed",
                          "motion-reduce:transition-none",
                          active
                            ? "border-brand bg-brand !text-brand-on"
                            : "border-line bg-surface text-ink hover:border-brand-accent hover:bg-brand-soft",
                        ].join(" ")}
                      >
                        {formatSlotTime(slot.startDateTime)}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs leading-6 text-muted">
                  Availability is checked again when your reservation is
                  created.
                </p>
              </>
            )}
          </BookingSection>

          {/* ==================================================
              STEP 05 — OPTIONAL NOTES
          ================================================== */}

          {isCustomer && (
            <BookingSection
              number="05"
              title="Add a note"
              description="Anything your professional should know? This is optional."
            >
              <label htmlFor="booking-notes" className="sr-only">
                Appointment notes
              </label>

              <textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Add any relevant appointment notes…"
                className={`${FIELD} resize-y`}
              />
            </BookingSection>
          )}
        </fieldset>

        {/* ====================================================
            BOOKING SUMMARY
        ==================================================== */}

        <aside
          aria-labelledby="booking-summary-title"
          className="
            min-w-0 lg:sticky lg:top-24
          "
        >
          <div
            className="
              overflow-hidden rounded-panel
              border border-line bg-surface
              shadow-card
            "
          >
            {/* Summary header */}
            <header className="border-b border-line p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-2">
                  <h2
                    id="booking-summary-title"
                    className="
                      font-display !text-xl
                      !font-extrabold
                      !tracking-tight !text-ink
                    "
                  >
                    Your appointment
                  </h2>

                  <p className="text-xs leading-6 text-muted">
                    {reservation
                      ? `Reservation #${reservedAppointment.id}`
                      : "Review your visit before continuing."}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="
                    flex h-10 w-10 shrink-0
                    items-center justify-center
                    rounded-xl bg-brand-soft
                    text-brand-text
                  "
                >
                  <BrandIcon name="calendar" size={20} />
                </span>
              </div>
            </header>

            {/* Summary content */}
            <div className="flex min-w-0 flex-col gap-5 p-5 sm:p-6">
              {/* Selected service */}
              {summary.serviceName ? (
                <div
                  className="
                    flex min-w-0 items-start gap-3
                    rounded-xl border border-line
                    bg-canvas p-4
                  "
                >
                  <span
                    aria-hidden="true"
                    className="
                      flex h-11 w-11 shrink-0
                      items-center justify-center
                      rounded-xl bg-brand-soft
                      text-brand-text
                    "
                  >
                    <BrandIcon name="scissors" size={22} />
                  </span>

                  <div className="flex min-w-0 flex-col gap-1.5">
                    <p className="break-words text-sm font-bold leading-6 text-ink">
                      {reservedAppointment?.serviceName || summary.serviceName}
                    </p>

                    {summary.category && (
                      <p className="break-words text-xs leading-5 text-muted">
                        {summary.category}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <Notice>Your selected treatment will appear here.</Notice>
              )}

              {/* Appointment details */}
              <dl className="flex flex-col gap-4">
                <SummaryRow
                  label="Professional"
                  value={
                    reservedAppointment?.staff?.user?.name ||
                    reservedAppointment?.staffName ||
                    summary.staffName
                  }
                />

                <SummaryRow
                  label="Date"
                  value={formatBookingDate(
                    reservedAppointment?.startDateTime || summary.date,
                  )}
                />

                <SummaryRow
                  label="Time (IST)"
                  value={
                    summary.startDateTime
                      ? formatSlotRange(
                          reservedAppointment?.startDateTime ||
                            summary.startDateTime,

                          reservedAppointment?.endDateTime ||
                            summary.endDateTime,
                        )
                      : undefined
                  }
                />

                <SummaryRow
                  label="Duration"
                  value={displayDuration(
                    reservedAppointment?.durationMinutes ??
                      summary.durationMinutes,
                  )}
                />
              </dl>

              {/* Total amount */}
              <div className="border-t border-line pt-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-col gap-1.5">
                    <p className="text-sm font-semibold text-ink">
                      Total amount
                    </p>

                    <p className="text-xs text-muted">INR · Test payment</p>
                  </div>

                  <p
                    className="
                      break-words font-display
                      text-3xl font-extrabold
                      leading-tight tracking-headline
                      text-ink
                    "
                  >
                    {displayPrice(summaryPrice)}
                  </p>
                </div>
              </div>

              {/* ==============================================
                  RESERVATION TIMER
              ============================================== */}

              {reservation && !terminal && (
                <div
                  className={[
                    "flex flex-col gap-3 rounded-xl border p-4",
                    reservationTimeEnded
                      ? "border-warning/20 bg-warning-soft"
                      : "border-line bg-canvas",
                  ].join(" ")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                      <BrandIcon
                        name="clock"
                        size={15}
                        className={
                          reservationTimeEnded
                            ? "text-warning"
                            : "text-brand-text"
                        }
                      />
                      Reservation status
                    </span>

                    {reservationExpiry != null && (
                      <span
                        className={[
                          "font-mono text-sm font-bold tabular-nums",
                          reservationTimeEnded
                            ? "text-warning"
                            : "text-brand-text",
                        ].join(" ")}
                      >
                        {formatCountdown(reservationExpiry, now)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-6 text-muted">
                    {paymentResponse
                      ? "Payment submitted. Waiting for confirmation."
                      : reservationTimeEnded
                        ? "Reservation time has ended. Check its status before continuing."
                        : checkOnly
                          ? "Checkout is unavailable. Check the appointment status before making another payment."
                          : "Your appointment is reserved temporarily while you complete payment."}
                  </p>
                </div>
              )}

              {/* Payment error */}
              {paymentError && <Notice error>{paymentError}</Notice>}

              {/* Payment status */}
              {paymentMessage && (
                <div role="status" aria-live="polite">
                  <Notice>{paymentMessage}</Notice>
                </div>
              )}

              {/* Customer role restriction */}
              {user && !isCustomer && (
                <Notice>
                  Appointments can only be booked using a customer account.
                </Notice>
              )}

              {/* ==============================================
                  PAYMENT ACTIONS
              ============================================== */}

              <div className="flex flex-col gap-2">
                {creationUncertain ? (
                  <>
                    <Link
                      to="/account/appointments"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={PRIMARY}
                    >
                      Check my appointments
                      <BrandIcon name="diagonal" size={17} />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </Link>

                    <button
                      type="button"
                      onClick={resetBooking}
                      disabled={paymentBusy}
                      className={TEXT_ACTION}
                    >
                      I checked and no reservation was created
                    </button>
                  </>
                ) : terminal ? (
                  <button
                    type="button"
                    onClick={resetBooking}
                    disabled={paymentBusy}
                    className={PRIMARY}
                  >
                    Choose another time
                    <BrandIcon name="arrow" size={18} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePayment}
                    disabled={
                      authLoading ||
                      paymentBusy ||
                      (!reservation && !canBook) ||
                      Boolean(user && !isCustomer)
                    }
                    aria-busy={paymentBusy || undefined}
                    className={PRIMARY}
                  >
                    {paymentBusy && (
                      <span
                        aria-hidden="true"
                        className="
                          h-4 w-4 shrink-0
                          animate-spin rounded-full
                          border-2 border-brand-on/30
                          border-t-brand-on
                          motion-reduce:animate-none
                        "
                      />
                    )}

                    {paymentButtonLabel}

                    {!paymentBusy && !authLoading && (
                      <BrandIcon name="arrow" size={18} />
                    )}
                  </button>
                )}

                {reservation && !creationUncertain && (
                  <Link
                    to={`/account/appointments/${encodeURIComponent(
                      reservedAppointment.id,
                    )}`}
                    className={TEXT_ACTION}
                  >
                    View appointment details
                  </Link>
                )}
              </div>

              {/* ==============================================
                  RAZORPAY TEST MODE DISCLOSURE
              ============================================== */}

              <div
                className="
                  flex items-start gap-3
                  rounded-xl bg-brand-soft p-4
                "
              >
                <BrandIcon
                  name="lock"
                  size={17}
                  className="
                    mt-0.5 shrink-0 text-brand-text
                  "
                />

                <div className="flex min-w-0 flex-col gap-1.5">
                  <p className="text-xs font-semibold text-brand-text">
                    Razorpay Test Mode
                  </p>

                  <p className="text-xs leading-6 text-muted">
                    This demonstration uses test payments. No real money will be
                    charged.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-4 px-3 text-center text-xs leading-6 text-muted">
            Your appointment is confirmed after payment is verified.
          </p>
        </aside>
      </div>
    </section>
  );
}

// ============================================================
// BOOKING PAGE
// ============================================================

// Reset booking and payment state when the authenticated
// account changes.

export default function BookingPage() {
  const { user, loading } = useAuth();

  return (
    <BookingFlow
      key={user ? `${user.role}:${user.id}` : "guest"}
      user={user}
      authLoading={loading}
    />
  );
}
