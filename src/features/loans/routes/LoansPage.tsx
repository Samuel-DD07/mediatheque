import { useSuspenseQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/features/auth";
import { bookQueries, useReturnBook } from "@/features/books";
import { Panel } from "@/shared/ui/Panel";
import { LoanRow } from "../components/LoanRow";

export function LoansPage() {
  const user = useCurrentUser(); // la route est sous RequireAuth
  const { data: books } = useSuspenseQuery(bookQueries.borrowedBy(user.id));
  const returnBook = useReturnBook(user.id);

  return (
    <Panel title="Mes emprunts">
      {returnBook.isError && (
        <p role="alert" className="text-destructive">
          Le retour a échoué : le livre est revenu dans la liste.
        </p>
      )}
      {books.length === 0 ? (
        <p>Vous n'avez aucun emprunt en cours.</p>
      ) : (
        <ul className="grid gap-3">
          {books.map((book) => (
            <LoanRow key={book.id} book={book} onReturn={(id) => returnBook.mutate(id)} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
