import { createBrowserRouter, Navigate } from "react-router";
import { BookPage } from "@/routes/BookPage";
import { CatalogPage } from "@/routes/CatalogPage";
import { NotFound } from "@/routes/NotFound";
import { RootLayout } from "@/routes/RootLayout";
import { RouteError } from "@/routes/RouteError";

// Créé une seule fois, hors de tout composant.
export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/catalogue" replace /> },
      { path: "catalogue", element: <CatalogPage /> },
      { path: "catalogue/:bookId", element: <BookPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
