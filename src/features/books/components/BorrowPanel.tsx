import { Link, useLocation } from "react-router";
import { loginHref, useAuthStore } from "@/features/auth";
import { HttpError } from "@/shared/api/http";
import { formatDueIn } from "@/shared/lib/format";
import { useBorrowBook } from "../api/mutations";
import type { Book } from "../api/schemas";
import { Availability } from "./Availability";
import { Button } from "@/shared/ui/button";

// Le serveur renvoie un code, le client choisit les mots.
function borrowErrorMessage(error: Error): string {
  if (error instanceof HttpError && error.status === 409) {
    if (error.code === "already_borrowed") return "Quelqu'un vient d'emprunter ce livre.";
    if (error.code === "loan_limit") return "Vous avez déjà 3 emprunts : rendez un livre d'abord.";
  }
  return "L'emprunt a échoué, réessayez.";
}

export function BorrowPanel({ book }: { book: Book }) {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const borrow = useBorrowBook();

  if (user && book.borrowedBy === user.id && book.dueDate) {
    return <p className="text-emerald-700">{`Vous avez emprunté ce livre : à rendre ${formatDueIn(book.dueDate)}.`}</p>;
  }

  return (
    <div className="grid justify-items-start gap-2">
      <Availability book={book} />
      {book.borrowedBy === null &&
        (user ? (
          <Button
            type="button"
            className="justify-self-start"
            disabled={borrow.isPending}
            onClick={() => borrow.mutate({ id: book.id, userId: user.id })}
          >
            {borrow.isPending ? "Emprunt…" : "Emprunter"}
          </Button>
        ) : (
          <Link to={loginHref(location.pathname)} className="text-primary underline underline-offset-4">
            Se connecter pour emprunter
          </Link>
        ))}
      {borrow.isError && (
        <p role="alert" className="text-destructive">
          {borrowErrorMessage(borrow.error)}
        </p>
      )}
    </div>
  );
}
