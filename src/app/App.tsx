import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { DataRouter } from "react-router";
import { RouterProvider } from "react-router/dom";

type AppProps = {
  queryClient: QueryClient;
  router: DataRouter;
};

// Reçoit ses dépendances : main.tsx crée les vraies, les tests en créent des neuves.
export function App({ queryClient, router }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ReactQueryDevtools buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}
