import { z } from "zod";

// Le lien d'une carte emporte les filtres du catalogue dans l'état de navigation,
// pour que « ← Retour au catalogue » les retrouve.
const CatalogLinkStateSchema = z.object({ catalogSearch: z.string().startsWith("?") });

export function catalogLinkState(search: string) {
  return { catalogSearch: search };
}

/** L'état de l'historique est une donnée externe : sans filtres valides, on revient au catalogue nu. */
export function catalogBackHref(state: unknown): string {
  const result = CatalogLinkStateSchema.safeParse(state);
  return result.success ? `/catalogue${result.data.catalogSearch}` : "/catalogue";
}
