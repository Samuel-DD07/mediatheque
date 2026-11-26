import { QueryClient } from "@tanstack/react-query";

// Créé une seule fois, hors de tout composant : c'est lui qui garde le cache.
export const queryClient = new QueryClient();
