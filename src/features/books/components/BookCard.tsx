import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { bookQueries } from "../api/queries";
import type { Book } from "../api/schemas";
import { catalogLinkState } from "../catalog-link";
import { Availability } from "./Availability";
import { GenreBadge } from "./GenreBadge";
import { Button } from "@/shared/ui/button";

export function BookCard({ book }: { book: Book }) {
  const [showDetails, setShowDetails] = useState(false);
  const queryClient = useQueryClient();
  const location = useLocation();

  // Précharger dès l'intention (survol ou focus clavier) : la fiche est souvent prête avant le clic.
  function prefetch() {
    void queryClient.prefetchQuery(bookQueries.detail(book.id));
  }

  return (
    <article className="grid gap-2 rounded-xl border p-4">
      <h2 className="font-semibold">{book.title}</h2>
      <div>
        <GenreBadge genre={book.genre} />
      </div>
      <p>{book.author}</p>
      <Availability book={book} />
      <Link
        to={`/catalogue/${book.id}`}
        state={catalogLinkState(location.search)}
        className="justify-self-start text-primary underline underline-offset-4"
        onMouseEnter={prefetch}
        onFocus={prefetch}
      >
        Voir la fiche
      </Link>
      <Button
        type="button"
        variant="link"
        className="justify-self-start px-0"
        aria-expanded={showDetails}
        onClick={() => setShowDetails((shown) => !shown)}
      >
        {showDetails ? "Moins d'infos" : "Plus d'infos"}
      </Button>
      {showDetails && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-sm">
          <dt>Année</dt>
          <dd>{book.year}</dd>
          <dt>ISBN</dt>
          <dd>{book.isbn}</dd>
        </dl>
      )}
    </article>
  );
}
