import { z } from "zod";
import { BookSchema, type Book, type BookInput } from "./schemas";
import type { CatalogSearch } from "../search";
import { http } from "@/shared/api/http";
import { addDays, toIsoDate } from "@/shared/lib/format";

const PAGE_SIZE = import.meta.env.VITE_PAGE_SIZE;

const BookPageSchema = z.object({
  data: z.array(BookSchema),
  items: z.number(),
  pages: z.number(),
});
export type BookPage = z.infer<typeof BookPageSchema>;

export function fetchBooks({ q, genre, sort, page }: CatalogSearch): Promise<BookPage> {
  const params = new URLSearchParams({
    _page: String(page),
    _per_page: PAGE_SIZE,
    _sort: sort,
  });
  if (q) params.set("title:contains", q);
  if (genre !== "tous") params.set("genre", genre);
  return http(`/books?${params}`, BookPageSchema);
}

/** Les nouveautés par paquets de 8, les plus récentes (année décroissante) d'abord. */
export const NEW_BOOKS_PAGE_SIZE = 8;
export function fetchNewBooks(page: number): Promise<BookPage> {
  const params = new URLSearchParams({
    _page: String(page),
    _per_page: String(NEW_BOOKS_PAGE_SIZE),
    _sort: "-year",
  });
  return http(`/books?${params}`, BookPageSchema);
}

export function fetchBook(id: string): Promise<Book> {
  return http(`/books/${encodeURIComponent(id)}`, BookSchema);
}

/** Emprunt pour 21 jours. 409 already_borrowed ou loan_limit si le serveur refuse. */
export function borrowBook(id: string, userId: string): Promise<Book> {
  return http(`/books/${encodeURIComponent(id)}`, BookSchema, {
    method: "PATCH",
    body: JSON.stringify({ borrowedBy: userId, dueDate: toIsoDate(addDays(new Date(), 21)) }),
  });
}

export function returnBook(id: string): Promise<Book> {
  return http(`/books/${encodeURIComponent(id)}`, BookSchema, {
    method: "PATCH",
    body: JSON.stringify({ borrowedBy: null, dueDate: null }),
  });
}

/** Les emprunts d'un lecteur, le plus urgent d'abord. */
export function fetchBorrowedBy(userId: string): Promise<Book[]> {
  const params = new URLSearchParams({ borrowedBy: userId, _sort: "dueDate" });
  return http(`/books?${params}`, z.array(BookSchema));
}

/** Ajout d'un livre (admin). Le serveur revérifie tout et répond 409 isbn_taken si l'ISBN existe déjà. */
export function createBook(input: BookInput): Promise<Book> {
  return http("/books", BookSchema, { method: "POST", body: JSON.stringify(input) });
}
