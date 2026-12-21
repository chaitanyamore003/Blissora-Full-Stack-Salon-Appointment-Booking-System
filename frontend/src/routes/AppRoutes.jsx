import { Routes, Route, useLocation } from "react-router-dom";

// Layouts
import RootLayout from "../layouts/RootLayout";
import AccountLayout from "../layouts/AccountLayout";
import AuthLayout from "../layouts/AuthLayout";
import StaffLayout from "../layouts/StaffLayout";
import AdminLayout from "../layouts/AdminLayout";

// Authentication and authorization guards
import RequireAuth from "../components/auth/RequireAuth";
import RequireRole from "../components/auth/RequireRole";
import GuestOnly from "../components/auth/GuestOnly";

// Public pages
import LandingPage from "../pages/LandingPage";
import NotFoundPage from "../pages/NotFoundPage";

// Service pages
import ServicePage from "../pages/services/ServicePage";
import ServiceDetailsPage from "../pages/services/ServiceDetailsPage";

// Public staff pages
import StaffPage from "../pages/staff/StaffPage";
import StaffDetailsPage from "../pages/staff/StaffDetailsPage";

// Booking pages
import BookingPage from "../pages/booking/BookingPage";
import BookingConfirmationPage from "../pages/booking/BookingConfirmationPage";

// Authentication pages
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../pages/auth/ResetPasswordPage";

// Shared account pages
import AccountPage from "../pages/account/AccountPage";
import ProfilePage from "../pages/account/ProfilePage";
import PasswordPage from "../pages/account/PasswordPage";

// Customer account pages
import AppointmentsPage from "../pages/account/AppointmentsPage";
import AppointmentDetailsPage from "../pages/account/AppointmentDetailsPage";
import ReviewsPage from "../pages/account/ReviewsPage";

// Staff workspace pages
import StaffDashboardPage from "../pages/staff/StaffDashboardPage";
import StaffAppointmentsPage from "../pages/staff/StaffAppointmentsPage";
import StaffAppointmentDetailsPage from "../pages/staff/StaffAppointmentDetailsPage";
import StaffReviewsPage from "../pages/staff/StaffReviewsPage";

// Administrator workspace pages
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminServicesPage from "../pages/admin/AdminServicesPage";
import AdminStaffPage from "../pages/admin/AdminStaffPage";
import AdminAppointmentsPage from "../pages/admin/AdminAppointmentsPage";
import AdminAppointmentDetailsPage from "../pages/admin/AdminAppointmentDetailsPage";
import AdminSchedulingPage from "../pages/admin/AdminSchedulingPage";

// ============================================================
// AUTHENTICATION MODAL CONFIGURATION
// ============================================================

const AUTH_PATHS = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]);

const PUBLIC_BACKGROUND_PATHS = new Set([
  "/",
  "/services",
  "/staff",
  "/booking",
]);

const HOME_LOCATION = {
  pathname: "/",
  search: "",
  hash: "",
  state: null,
  key: "auth-modal-home",
};

// ============================================================
// BACKGROUND ROUTE VALIDATION
// ============================================================

function isPublicBackground(location) {
  if (!location || typeof location.pathname !== "string") {
    return false;
  }

  const pathname = location.pathname.replace(/\/+$/, "") || "/";

  if (PUBLIC_BACKGROUND_PATHS.has(pathname)) {
    return true;
  }

  // Public treatment and professional detail pages.
  return /^\/(?:services|staff)\/[1-9]\d*$/.test(pathname);
}

function getAuthBackground(location) {
  const background = location.state?.backgroundLocation;
  const from = location.state?.from;

  // Prefer the page from which the modal was opened.
  if (isPublicBackground(background)) {
    return background;
  }

  // Preserve public booking context when login is required.
  if (isPublicBackground(from)) {
    return from;
  }

  // Direct visits and protected-route redirects display
  // authentication over the landing page.
  return HOME_LOCATION;
}

// ============================================================
// APPLICATION ROUTES
// ============================================================

export default function AppRoutes() {
  const location = useLocation();

  const pathname = location.pathname.replace(/\/+$/, "").toLowerCase() || "/";

  const isAuthRoute = AUTH_PATHS.has(pathname);

  const backgroundLocation = isAuthRoute
    ? getAuthBackground(location)
    : undefined;

  // Preserve the background when switching between
  // login, registration, and password recovery or
  // closing the popup.

  const modalLocation = isAuthRoute
    ? {
        ...location,
        state: {
          ...location.state,
          backgroundLocation,
        },
      }
    : undefined;

  return (
    <>
      {/* ======================================================
          MAIN APPLICATION ROUTES

          When an authentication modal is open, these routes
          continue rendering the underlying public page.
      ====================================================== */}

      <Routes location={backgroundLocation}>
        {/* ====================================================
            PUBLIC ROUTES
        ==================================================== */}

        <Route element={<RootLayout />}>
          <Route index element={<LandingPage />} />

          {/* Treatment catalog */}

          <Route path="services" element={<ServicePage />} />

          <Route path="services/:id" element={<ServiceDetailsPage />} />

          {/* Public salon professionals */}

          <Route path="staff" element={<StaffPage />} />

          <Route path="staff/:id" element={<StaffDetailsPage />} />

          {/* Public booking selection */}

          <Route path="booking" element={<BookingPage />} />

          {/* Public fallback */}

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* ====================================================
            AUTHENTICATED ACCOUNT ROUTES
        ==================================================== */}

        <Route
          path="account"
          element={
            <RequireAuth>
              <AccountLayout />
            </RequireAuth>
          }
        >
          {/* Shared account settings */}

          <Route index element={<AccountPage />} />

          <Route path="profile" element={<ProfilePage />} />

          <Route path="password" element={<PasswordPage />} />

          {/* Customer-only account management */}

          <Route element={<RequireRole allowedRoles={["CUSTOMER"]} />}>
            <Route path="appointments" element={<AppointmentsPage />} />

            <Route
              path="appointments/:id"
              element={<AppointmentDetailsPage />}
            />

            <Route path="reviews" element={<ReviewsPage />} />
          </Route>
        </Route>

        {/* ====================================================
            STAFF WORKSPACE
        ==================================================== */}

        <Route element={<RequireAuth />}>
          <Route element={<RequireRole allowedRoles={["STAFF"]} />}>
            <Route path="staff" element={<StaffLayout />}>
              <Route path="dashboard" element={<StaffDashboardPage />} />

              <Route path="appointments" element={<StaffAppointmentsPage />} />

              <Route
                path="appointments/:id"
                element={<StaffAppointmentDetailsPage />}
              />

              <Route path="reviews" element={<StaffReviewsPage />} />
            </Route>
          </Route>
        </Route>

        {/* ====================================================
            ADMINISTRATOR WORKSPACE
        ==================================================== */}

        <Route element={<RequireAuth />}>
          <Route element={<RequireRole allowedRoles={["ADMIN"]} />}>
            <Route path="admin" element={<AdminLayout />}>
              {/* Dashboard */}

              <Route index element={<AdminDashboardPage />} />

              {/* User management */}

              <Route path="users" element={<AdminUsersPage />} />

              {/* Treatment management */}

              <Route path="services" element={<AdminServicesPage />} />

              {/* Staff management */}

              <Route path="staff" element={<AdminStaffPage />} />

              {/* Appointment management */}

              <Route path="appointments" element={<AdminAppointmentsPage />} />

              <Route
                path="appointments/:id"
                element={<AdminAppointmentDetailsPage />}
              />

              {/* Scheduling management */}

              <Route path="scheduling" element={<AdminSchedulingPage />} />

              {/* Administrator workspace fallback */}

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Route>

        {/* ====================================================
            CUSTOMER BOOKING CONFIRMATION
        ==================================================== */}

        <Route
          element={
            <RequireAuth>
              <RootLayout />
            </RequireAuth>
          }
        >
          <Route element={<RequireRole allowedRoles={["CUSTOMER"]} />}>
            <Route
              path="booking/confirmation"
              element={<BookingConfirmationPage />}
            />
          </Route>
        </Route>
      </Routes>

      {/* ======================================================
          AUTHENTICATION MODAL ROUTES

          Rendered independently above the main application.
          AuthLayout handles the popup and backdrop.
      ====================================================== */}

      {isAuthRoute && (
        <Routes location={modalLocation}>
          <Route
            element={
              <GuestOnly>
                <AuthLayout />
              </GuestOnly>
            }
          >
            <Route path="login" element={<LoginPage />} />

            <Route path="register" element={<RegisterPage />} />

            <Route path="forgot-password" element={<ForgotPasswordPage />} />

            <Route path="reset-password" element={<ResetPasswordPage />} />
          </Route>
        </Routes>
      )}
    </>
  );
}
