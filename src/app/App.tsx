import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { DataRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { useThemeStore } from "@/features/theme";
import { Toaster } from "@/shared/ui/sonner";

type AppProps = {
  queryClient: QueryClient;
  router: DataRouter;
};

// Reçoit ses dépendances : main.tsx crée les vraies, les tests en créent des neuves.
export function App({ queryClient, router }: AppProps) {
  const theme = useThemeStore((state) => state.theme);
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster theme={theme} richColors />
      <ReactQueryDevtools buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}
