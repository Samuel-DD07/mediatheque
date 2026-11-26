import { z } from "zod";

// redirect vient de l'URL : on n'accepte qu'un chemin interne. "//site.com" et "/\site.com"
// sont lus par le navigateur comme une autre origine : refusés aussi.
const RedirectSchema = z
  .string()
  .refine((path) => path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\"))
  .catch("/catalogue");

export function safeRedirect(value: string | null): string {
  return RedirectSchema.parse(value ?? "");
}

export function loginHref(path: string): string {
  return `/login?redirect=${encodeURIComponent(path)}`;
}
