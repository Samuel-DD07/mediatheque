import { HttpError } from "@/shared/api/http";
import { Button } from "./button";

function errorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.status === 404) return "Introuvable (erreur 404).";
    if (error.status >= 500) return `Le serveur ne répond pas (erreur ${error.status}).`;
    return `Le serveur a refusé la demande (erreur ${error.status}).`;
  }
  if (error instanceof Error) return error.message;
  return "Une erreur inattendue est survenue.";
}

type ErrorViewProps = {
  error: unknown;
  onRetry?: () => void;
};

export function ErrorView({ error, onRetry }: ErrorViewProps) {
  return (
    <div role="alert" className="grid justify-items-start gap-2 rounded-xl border border-destructive/40 p-4 text-destructive">
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <Button type="button" variant="outline" onClick={onRetry}>
          Réessayer
        </Button>
      )}
    </div>
  );
}
