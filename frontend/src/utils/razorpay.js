import { getReservationExpiry } from "./booking";

const CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";

const SCRIPT_TIMEOUT_MS = 15000;

let scriptPromise = null;
let checkoutInProgress = false;

// Load the official Razorpay script only when required.
export function loadRazorpay() {
  if (typeof window.Razorpay === "function") {
    return Promise.resolve(window.Razorpay);
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = CHECKOUT_URL;
    script.async = true;

    function cleanup() {
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
    }

    function fail(message) {
      cleanup();
      script.remove();

      reject(new Error(message));
    }

    const timeout = window.setTimeout(() => {
      fail("Payment gateway took too long to load. Please try again.");
    }, SCRIPT_TIMEOUT_MS);

    script.onload = () => {
      if (typeof window.Razorpay !== "function") {
        fail("Unable to initialize the payment gateway.");
        return;
      }

      cleanup();
      resolve(window.Razorpay);
    };

    script.onerror = () => {
      fail("Unable to load the payment gateway. Check your connection.");
    };

    try {
      document.head.appendChild(script);
    } catch {
      fail("Unable to initialize the payment gateway.");
    }
  }).finally(() => {
    scriptPromise = null;
  });

  return scriptPromise;
}

// Validate payment information received from the backend.
function validatePayment(appointment) {
  const payment = appointment?.payment;

  if (
    appointment?.id == null ||
    appointment.status !== "PENDING_PAYMENT" ||
    payment?.status !== "PENDING"
  ) {
    throw new Error("This appointment is not awaiting payment.");
  }

  // Blissora supports Razorpay Test Mode only.
  if (
    typeof payment.keyId !== "string" ||
    !payment.keyId.startsWith("rzp_test_")
  ) {
    throw new Error("Only Razorpay Test Mode payments are supported.");
  }

  if (
    typeof payment.razorpayOrderId !== "string" ||
    !payment.razorpayOrderId.startsWith("order_") ||
    !Number.isSafeInteger(payment.amountPaise) ||
    payment.amountPaise < 100 ||
    payment.currency !== "INR"
  ) {
    throw new Error("Invalid payment details received from the server.");
  }

  return payment;
}

// Calculate the remaining reservation time in seconds.
function getCheckoutTimeout(appointment) {
  const expiry = getReservationExpiry(appointment);

  if (!Number.isFinite(expiry)) {
    throw new Error("Unable to determine the reservation expiry time.");
  }

  const remainingSeconds = Math.floor((expiry - Date.now()) / 1000);

  if (remainingSeconds <= 0) {
    throw new Error(
      "Your reservation has expired. Check your appointment status before booking again.",
    );
  }

  return remainingSeconds;
}

// Validate the successful checkout callback.
function validateCheckoutResponse(response, expectedOrderId) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    response ?? {};

  if (
    typeof razorpay_order_id !== "string" ||
    razorpay_order_id !== expectedOrderId ||
    typeof razorpay_payment_id !== "string" ||
    !razorpay_payment_id.startsWith("pay_") ||
    typeof razorpay_signature !== "string" ||
    !razorpay_signature.trim()
  ) {
    const error = new Error(
      "Unable to validate the payment response. Check your appointment status before attempting another payment.",
    );

    error.code = "PAYMENT_RESPONSE_UNCERTAIN";

    throw error;
  }

  return {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  };
}

// Open checkout using an existing appointment reservation.
export async function openRazorpayCheckout(appointment, customer = {}) {
  if (checkoutInProgress) {
    throw new Error("A payment checkout is already in progress.");
  }

  const payment = validatePayment(appointment);

  // Avoid loading checkout for an expired reservation.
  getCheckoutTimeout(appointment);

  checkoutInProgress = true;

  try {
    const Razorpay = await loadRazorpay();

    // Recheck expiry after loading the external script.
    const timeout = getCheckoutTimeout(appointment);

    return await new Promise((resolve, reject) => {
      let settled = false;
      let paymentFailure = null;

      function finish(result) {
        if (settled) return;

        settled = true;
        resolve(result);
      }

      function fail(error) {
        if (settled) return;

        settled = true;
        reject(error);
      }

      const options = {
        key: payment.keyId,
        order_id: payment.razorpayOrderId,
        amount: payment.amountPaise,
        currency: payment.currency,

        name: "Blissora",

        description: appointment.serviceName || "Salon appointment",

        prefill: {
          name: customer?.name || "",
          email: customer?.email || "",
          contact: customer?.phone || "",
        },

        theme: {
          color: "#51366D",
        },

        remember_customer: false,

        // Limit checkout to the remaining reservation time.
        timeout,

        // Retry through our booking page using the same order.
        retry: {
          enabled: false,
        },

        handler(response) {
          if (settled) return;

          try {
            const paymentResponse = validateCheckoutResponse(
              response,
              payment.razorpayOrderId,
            );

            // A successful checkout response still requires
            // verification by our backend.
            finish({
              status: "submitted",
              paymentResponse,
            });
          } catch (error) {
            fail(error);
          }
        },

        modal: {
          confirm_close: true,
          escape: true,
          backdropclose: false,

          ondismiss() {
            if (settled) return;

            const expired = getReservationExpiry(appointment) <= Date.now();

            if (expired) {
              finish({
                status: "dismissed",
                message:
                  "Your reservation payment window has ended. Check your appointment status.",
              });

              return;
            }

            if (paymentFailure) {
              finish({
                status: "failed",
                message: paymentFailure,
              });

              return;
            }

            finish({
              status: "dismissed",
              message: "Payment checkout was closed.",
            });
          },
        },
      };

      try {
        const checkout = new Razorpay(options);

        checkout.on("payment.failed", (response) => {
          if (settled) return;

          paymentFailure =
            response?.error?.description ||
            "Payment could not be completed. Please try again.";
        });

        checkout.open();
      } catch (error) {
        fail(error);
      }
    });
  } finally {
    checkoutInProgress = false;
  }
}
