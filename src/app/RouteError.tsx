import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { ErrorView } from "@/shared/ui/ErrorView";

export function RouteError() {
  const error = useRouteError();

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
