import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { z } from "zod";
import { http } from "@/shared/api/http";
import { ErrorView } from "@/shared/ui/ErrorView";

/** Signale l'erreur au serveur (monitoring). Les échecs d'envoi sont ignorés. */
function reportError(error: unknown) {
  const isError = error instanceof Error;
  void http("/errors", z.unknown(), {
    method: "POST",
    body: JSON.stringify({
      message: isError ? error.message : String(error),
      stack: isError ? error.stack : undefined,
      url: location.href,
      date: new Date().toISOString(),
    }),
  }).catch(() => {});
}

export function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  // Une seule fois par erreur ; une 404 n'est pas un bug, on ne la signale pas.
  useEffect(() => {
    if (!notFound) reportError(error);
  }, [error, notFound]);

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <div className="grid justify-items-start gap-3 p-6">
        <h1 className="text-2xl font-bold">Page introuvable</h1>
        <p>{typeof error.data === "string" ? error.data : "Cette page n'existe pas."}</p>
        <Link to="/catalogue" className="text-primary underline underline-offset-4">
          Aller au catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6">
      <ErrorView error={error} />
    </div>
  );
}
