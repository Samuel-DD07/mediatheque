import { Navigate, Outlet, useLocation } from "react-router";
import type { User } from "../api";
import { loginHref } from "../redirect";
import { useAuthStore } from "../store";

type RequireAuthProps = { role?: User["role"] };

// Layout de route : protège toutes ses routes enfants.
export function RequireAuth({ role }: RequireAuthProps) {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to={loginHref(location.pathname + location.search)} replace />;
  }
  if (role && user.role !== role) {
    return <Navigate to="/catalogue" replace />;
  }
  return <Outlet />;
}
