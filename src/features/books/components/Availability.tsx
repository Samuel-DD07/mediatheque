import type { Book } from "../api/schemas";
import { formatDate } from "@/shared/lib/format";

export function Availability({ book }: { book: Pick<Book, "borrowedBy" | "dueDate"> }) {
  if (book.borrowedBy === null) {
    return <p className="text-emerald-700 dark:text-emerald-400">Disponible</p>;
  }
  return (
    <p className="text-muted-foreground">
      Emprunté{book.dueDate && `, retour prévu le ${formatDate(book.dueDate)}`}
    </p>
  );
}
