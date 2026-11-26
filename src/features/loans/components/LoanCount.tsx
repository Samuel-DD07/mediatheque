import { useQuery } from "@tanstack/react-query";
import { bookQueries } from "@/features/books";

// Le nombre d'emprunts est une donnée du serveur : il vient du cache de TanStack Query,
// et se met à jour tout seul quand une mutation invalide ["books"].
export function LoanCount({ userId }: { userId: string }) {
  const { data } = useQuery(bookQueries.borrowedBy(userId));
  if (data === undefined) return null;
  return (
    <span className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">
      {data.length}
      <span className="sr-only">{data.length > 1 ? " emprunts" : " emprunt"}</span>
    </span>
  );
}
