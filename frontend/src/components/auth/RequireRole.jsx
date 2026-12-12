import { Outlet } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import AccessDeniedPage from "../../pages/AccessDeniedPage";

export default function RequireRole({ allowedRoles = [], children }) {
  const { user } = useAuth();

  const hasPermission = Boolean(user) && allowedRoles.includes(user.role);

  if (!hasPermission) {
    return <AccessDeniedPage />;
  }

  return children ?? <Outlet />;
}
