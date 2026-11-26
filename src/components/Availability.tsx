import type { Book } from "@/domain/book";
import { formatDate } from "@/lib/format";

export function Availability({ book }: { book: Pick<Book, "borrowedBy" | "dueDate"> }) {
  if (book.borrowedBy === null) {
    return <p className="text-emerald-700">Disponible</p>;
  }
  return (
    <p className="text-muted-foreground">
      Emprunté{book.dueDate && `, retour prévu le ${formatDate(book.dueDate)}`}
    </p>
  );
}
