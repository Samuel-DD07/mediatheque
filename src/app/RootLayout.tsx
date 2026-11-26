import { Link, NavLink, Outlet } from "react-router";

export function RootLayout() {
  return (
    <>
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
        <Outlet />
      </main>
    </>
  );
}
