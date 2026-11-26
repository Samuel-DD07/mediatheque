import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "react-router";
import { bookQueries } from "../api/queries";
import { catalogBackHref } from "../catalog-link";
import { BorrowPanel } from "../components/BorrowPanel";
import { GenreBadge } from "../components/GenreBadge";

export function BookPage() {
  const { bookId = "" } = useParams(); // string | undefined : l'URL n'est pas typée
  const location = useLocation();
  // Le loader a déjà rempli le cache (ou levé la 404) : data est toujours un Book.
  const { data: book } = useSuspenseQuery(bookQueries.detail(bookId));

  return (
    <article className="grid justify-items-start gap-3 p-6">
      <Link to={catalogBackHref(location.state)} className="text-primary underline underline-offset-4">
        ← Retour au catalogue
      </Link>
      <h1 className="text-2xl font-bold">{book.title}</h1>
      <GenreBadge genre={book.genre} />
      <p>
        {book.author}, {book.year}
      </p>
      <BorrowPanel book={book} />
    </article>
  );
}
