import type { Book } from "../api/schemas";
import { BookCard } from "./BookCard";

export function BookGrid({ books }: { books: readonly Book[] }) {
  if (books.length === 0) {
    return <p>Aucun livre ne correspond.</p>;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}
