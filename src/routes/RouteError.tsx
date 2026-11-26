import { useRouteError } from "react-router";
import { ErrorView } from "@/components/ErrorView";

export function RouteError() {
  const error = useRouteError();
  return (
    <div className="p-6">
      <ErrorView error={error} />
    </div>
  );
}
