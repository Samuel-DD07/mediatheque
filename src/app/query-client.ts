import { QueryClient } from "@tanstack/react-query";
import { HttpError } from "@/shared/api/http";

// Créé une seule fois, hors de tout composant : c'est lui qui garde le cache.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Une donnée de moins de 10 s est « fraîche » : pas de requête en double entre le préchargement
      // au survol et l'ouverture de la fiche. Court, et les mutations invalident : peu de risque.
      staleTime: 10_000,
      // Une erreur 4xx (404…) ne s'arrangera pas en réessayant : on ne retente que les autres.
      retry: (failureCount, error) =>
        !(error instanceof HttpError && error.status < 500) && failureCount < 3,
    },
  },
});
