import { Suspense } from "react";
import { Link, NavLink, Outlet, useNavigation } from "react-router";
import { Spinner } from "@/shared/ui/Spinner";

export function RootLayout() {
  const navigation = useNavigation();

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
        <nav>
          <NavLink
            to="/catalogue"
            className={({ isActive }) => (isActive ? "font-semibold underline" : "text-muted-foreground")}
          >
            Catalogue
          </NavLink>
        </nav>
      </header>
      <main>
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}
