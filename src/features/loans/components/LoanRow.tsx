import { Link } from "react-router";
import { GenreBadge, type Book } from "@/features/books";
import { daysUntil, formatDate, formatDueIn } from "@/shared/lib/format";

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
        <Link to={`/catalogue/${book.id}`} className="font-semibold text-sky-800 underline">
          {book.title}
        </Link>
        <div>
          <GenreBadge genre={book.genre} />
        </div>
        {dueDate && (
          <p className={late ? "font-medium text-red-700" : ""}>
            {late
              ? `En retard : ${formatDueIn(dueDate)} (${formatDate(dueDate)})`
              : `À rendre ${formatDueIn(dueDate)} (${formatDate(dueDate)})`}
          </p>
        )}
      </div>
      <button type="button" className="rounded border px-3 py-1" onClick={() => onReturn(book.id)}>
        Rendre
      </button>
    </li>
  );
}
