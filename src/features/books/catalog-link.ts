import { z } from "zod";

const CatalogLinkStateSchema = z.object({ catalogSearch: z.string().startsWith("?") });

export function catalogLinkState(search: string) {
  return { catalogSearch: search };
}

export function catalogBackHref(state: unknown): string {
  const result = CatalogLinkStateSchema.safeParse(state);
  return result.success ? `/catalogue${result.data.catalogSearch}` : "/catalogue";
}
