import { z } from "zod";

/** Erreur HTTP : le statut (404, 409…) et le code métier renvoyé par le serveur ("isbn_taken"…). */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, code: string | undefined) {
    super(code ? `Erreur ${status} (${code})` : `Erreur ${status}`);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

const ErrorBodySchema = z.object({ error: z.string() });

/** Le seul appel à fetch du projet : chaque réponse est validée par `schema`. */
export async function http<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  const text = await response.text();
  const body: unknown = text === "" ? undefined : JSON.parse(text);

  if (!response.ok) {
    const error = ErrorBodySchema.safeParse(body);
    throw new HttpError(response.status, error.success ? error.data.error : undefined);
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    console.error(z.prettifyError(result.error));
    throw new Error("Réponse inattendue du serveur");
  }
  return result.data;
}
