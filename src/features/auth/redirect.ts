import { z } from "zod";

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
