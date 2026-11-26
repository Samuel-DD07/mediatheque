import type { QueryClient } from "@tanstack/react-query";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import { BookPage, CatalogPage } from "@/features/books";
import { NotFound } from "./NotFound";
import { RootLayout } from "./RootLayout";
import { RouteError } from "./RouteError";

// Le QueryClient sera utilisé par les loaders (étape 9) : on le reçoit au lieu de l'importer.
export function createRoutes(_queryClient: QueryClient): RouteObject[] {
  return [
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
  ];
}

export function createAppRouter(queryClient: QueryClient) {
  return createBrowserRouter(createRoutes(queryClient));
}
