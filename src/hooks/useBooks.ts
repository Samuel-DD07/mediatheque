import { useEffect, useState } from "react";
import { fetchBooksByGenre } from "@/api/books";
import type { Book, Genre } from "@/domain/book";

type BooksState =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "success"; books: Book[] };

export function useBooks(genre: Genre | "tous") {
  const [state, setState] = useState<BooksState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false; // passe à true si genre change avant la réponse
    setState({ status: "loading" });
    fetchBooksByGenre(genre).then(
      (books) => {
        if (!ignore) setState({ status: "success", books });
      },
      (error: unknown) => {
        if (!ignore) setState({ status: "error", error });
      },
    );
    return () => {
      ignore = true;
    };
  }, [genre, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}
