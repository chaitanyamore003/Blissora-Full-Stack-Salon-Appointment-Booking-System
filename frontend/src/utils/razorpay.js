import { getReservationExpiry } from "./booking";

const CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const SCRIPT_TIMEOUT_MS = 15000;

const LOGO_URL = `${import.meta.env.BASE_URL || "/"}Blissora_Logo_full.png`;
const LOGO_TIMEOUT_MS = 4000;

const DEFAULT_BRAND_COLOR = "#FF0049";
const APP_BLUR_PX = 6;

let scriptPromise = null;
let logoPromise = null;
let checkoutInProgress = false;

// ---------------------------------------------------------------------------
// Checkout logo
// ---------------------------------------------------------------------------

// Load the existing public logo once and convert it into a data URL.
// Logo loading is optional: a missing image must not prevent checkout.
function loadCheckoutLogo() {
  if (logoPromise) {
    return logoPromise;
  }

  logoPromise = (async () => {
    const controller = new AbortController();

    const timeout = window.setTimeout(() => {
      controller.abort();
    }, LOGO_TIMEOUT_MS);

    try {
      const response = await fetch(LOGO_URL, {
        signal: controller.signal,
      });

      if (!response.ok) {
        return undefined;
      }

      const blob = await response.blob();

      // Also reject a SPA fallback returning index.html for a missing asset.
      if (!blob.size || !blob.type.startsWith("image/")) {
        return undefined;
      }

      return await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          resolve(
            typeof reader.result === "string" ? reader.result : undefined,
          );
        };

        reader.onerror = () => {
          reject(
            reader.error || new Error("Unable to read the checkout logo."),
          );
        };

        reader.onabort = () => {
          reject(new Error("Checkout logo loading was cancelled."));
        };

        reader.readAsDataURL(blob);
      });
    } catch {
      // Razorpay can use its default branding if the logo is unavailable.
      return undefined;
    } finally {
      window.clearTimeout(timeout);
    }
  })();

  return logoPromise;
}

// ---------------------------------------------------------------------------
// Checkout appearance
// ---------------------------------------------------------------------------

function getRazorpayTheme() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      color: DEFAULT_BRAND_COLOR,
    };
  }

  const styles = window.getComputedStyle(document.documentElement);
  const brandColor = styles.getPropertyValue("--theme-brand").trim();

  return {
    color: /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(brandColor)
      ? brandColor
      : DEFAULT_BRAND_COLOR,

    // Leave backdrop_color unset so Razorpay uses its own backdrop.
  };
}

// Blur only the React app while the external checkout is open.
function blurApplicationForCheckout() {
  const app = document.getElementById("root");

  if (!app) {
    return () => {};
  }

  const previousFilter = app.style.getPropertyValue("filter");
  const previousPriority = app.style.getPropertyPriority("filter");

  const existingFilter = window.getComputedStyle(app).filter;

  const checkoutFilter =
    existingFilter && existingFilter !== "none"
      ? `${existingFilter} blur(${APP_BLUR_PX}px)`
      : `blur(${APP_BLUR_PX}px)`;

  let restored = false;

  app.style.setProperty("filter", checkoutFilter, previousPriority);

  return () => {
    if (restored) return;

    restored = true;

    if (previousFilter) {
      app.style.setProperty("filter", previousFilter, previousPriority);
    } else {
      app.style.removeProperty("filter");
    }
  };
}

// ---------------------------------------------------------------------------
// Razorpay script loading
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Payment validation
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Checkout
// ---------------------------------------------------------------------------

export async function openRazorpayCheckout(appointment, customer = {}) {
  if (checkoutInProgress) {
    throw new Error("A payment checkout is already in progress.");
  }

  const payment = validatePayment(appointment);

  // Avoid loading checkout for an expired reservation.
  getCheckoutTimeout(appointment);

  checkoutInProgress = true;

  let restoreApplication = () => {};

  try {
    // Load the SDK and optional logo together.
    const [Razorpay, logo] = await Promise.all([
      loadRazorpay(),
      loadCheckoutLogo(),
    ]);

    // Recheck expiry after both resources have finished loading.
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

        // Display the existing Blissora logo in the checkout header.
        ...(logo ? { image: logo } : {}),

        description: appointment.serviceName || "Salon appointment",

        prefill: {
          name: customer?.name || "",
          email: customer?.email || "",
          contact: customer?.phone || "",
        },

        theme: getRazorpayTheme(),

        remember_customer: false,

        // Limit checkout to the remaining reservation time.
        timeout,

        // Retry through the booking page using the existing order.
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

            // Backend verification is still required.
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

          // Keep the background blurred until checkout is dismissed.
        });

        restoreApplication = blurApplicationForCheckout();

        checkout.open();
      } catch (error) {
        fail(error);
      }
    });
  } finally {
    try {
      restoreApplication();
    } finally {
      checkoutInProgress = false;
    }
  }
}
