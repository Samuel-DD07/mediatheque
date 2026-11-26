import { Suspense } from "react";
import { Link, NavLink, Outlet, useNavigation } from "react-router";
import { useAuthStore, UserMenu } from "@/features/auth";
import { LoanCount } from "@/features/loans";
import { ThemeToggle } from "@/features/theme";
import { Spinner } from "@/shared/ui/Spinner";

export function RootLayout() {
  const navigation = useNavigation();
  const user = useAuthStore((state) => state.user);
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "font-semibold underline" : "text-muted-foreground";

  return (
    <>
      {/* Barre fine pendant qu'un loader travaille : l'ancienne page reste affichée. */}
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-0 h-0.5 bg-sky-700 transition-opacity ${navigation.state === "loading" ? "opacity-100" : "opacity-0"}`}
      />
      <header className="flex items-center gap-6 border-b px-6 py-4">
        <Link to="/" className="text-xl font-bold">
          Médiathèque
        </Link>
        <nav className="flex items-center gap-4">
          <NavLink to="/catalogue" className={linkClass}>
            Catalogue
          </NavLink>
          {user && (
            <span className="flex items-center gap-1.5">
              <NavLink to="/emprunts" className={linkClass}>
                Mes emprunts
              </NavLink>
              <LoanCount userId={user.id} />
            </span>
          )}
          {/* Confort d'affichage seulement : c'est l'API qui doit refuser un non-admin. */}
          {user?.role === "admin" && (
            <NavLink to="/admin" className={linkClass}>
              Administration
            </NavLink>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <ThemeToggle />
          <UserMenu />
        </div>
      </header>
      <main>
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}
