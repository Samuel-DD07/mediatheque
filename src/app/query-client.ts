import { QueryClient } from "@tanstack/react-query";
import { HttpError } from "@/shared/api/http";

// Créé une seule fois, hors de tout composant : c'est lui qui garde le cache.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Une erreur 4xx (404…) ne s'arrangera pas en réessayant : on ne retente que les autres.
      retry: (failureCount, error) =>
        !(error instanceof HttpError && error.status < 500) && failureCount < 3,
    },
  },
});
