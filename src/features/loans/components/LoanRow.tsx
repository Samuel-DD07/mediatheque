import { Link } from "react-router";
import { GenreBadge, type Book } from "@/features/books";
import { daysUntil, formatDate, formatDueIn } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

type LoanRowProps = {
  book: Book;
  onReturn: (id: string) => void;
};

export function LoanRow({ book, onReturn }: LoanRowProps) {
  const dueDate = book.dueDate;
  const late = dueDate !== null && daysUntil(dueDate) < 0;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border p-4">
      <div className="grid flex-1 gap-1">
        <Link to={`/catalogue/${book.id}`} className="font-semibold text-primary underline underline-offset-4">
          {book.title}
        </Link>
        <div>
          <GenreBadge genre={book.genre} />
        </div>
        {dueDate && (
          <p className={cn(late && "font-medium text-destructive")}>
            {late
              ? `En retard : ${formatDueIn(dueDate)} (${formatDate(dueDate)})`
              : `À rendre ${formatDueIn(dueDate)} (${formatDate(dueDate)})`}
          </p>
        )}
      </div>
      <Button type="button" variant="outline" onClick={() => onReturn(book.id)}>
        Rendre
      </Button>
    </li>
  );
}
