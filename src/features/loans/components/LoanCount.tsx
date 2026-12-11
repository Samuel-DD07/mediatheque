import { useQuery } from "@tanstack/react-query";
import { bookQueries } from "@/features/books";
import { plural } from "@/shared/lib/plural";

export function LoanCount({ userId }: { userId: string }) {
  const { data } = useQuery(bookQueries.borrowedBy(userId));
  if (data === undefined) return null;
  return (
    <span className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">
      {data.length}
      <span className="sr-only">{` ${plural(data.length, { one: "emprunt", other: "emprunts" })}`}</span>
    </span>
  );
}
