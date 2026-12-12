import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getRoleHome } from "../../routes/rolePaths";

import Loader from "../shared/Loader";

export default function GuestOnly({ children }) {
  const { user, loading, isAuthenticated } = useAuth();

  // Wait for session restoration before rendering
  // guest-only pages.
  if (loading) {
    return <Loader fullScreen />;
  }

  // Authenticated users should not access login
  // or registration pages.
  if (isAuthenticated) {
    return <Navigate to={getRoleHome(user?.role)} replace />;
  }

  // Allow guests to sign in or register.
  // Also supports nested guest-only routes.
  return children ?? <Outlet />;
}
