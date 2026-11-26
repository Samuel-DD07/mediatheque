import { useState } from "react";
import { Link } from "react-router";
import type { Book } from "../api/schemas";
import { Availability } from "./Availability";
import { GenreBadge } from "./GenreBadge";

export function BookCard({ book }: { book: Book }) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <article className="grid gap-2 rounded-xl border p-4">
      <h2 className="font-semibold">{book.title}</h2>
      <div>
        <GenreBadge genre={book.genre} />
      </div>
      <p>{book.author}</p>
      <Availability book={book} />
      <Link to={`/catalogue/${book.id}`} className="justify-self-start text-sky-800 underline">
        Voir la fiche
      </Link>
      <button
        type="button"
        className="justify-self-start underline"
        aria-expanded={showDetails}
        onClick={() => setShowDetails((shown) => !shown)}
      >
        {showDetails ? "Moins d'infos" : "Plus d'infos"}
      </button>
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
