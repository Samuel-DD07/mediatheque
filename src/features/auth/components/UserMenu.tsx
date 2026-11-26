import { Link, useLocation } from "react-router";
import { loginHref } from "../redirect";
import { useAuthStore } from "../store";
import { Button } from "@/shared/ui/button";

export function UserMenu() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const location = useLocation();

  if (!user) {
    // Après connexion, on revient sur la page où l'on était (sauf la page de connexion elle-même).
    const here = location.pathname === "/login" ? "/catalogue" : location.pathname + location.search;
    return (
      <Link to={loginHref(here)} className="underline">
        Se connecter
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <span>{user.name}</span>
      <Button type="button" variant="ghost" onClick={logout}>
        Se déconnecter
      </Button>
    </div>
  );
}
