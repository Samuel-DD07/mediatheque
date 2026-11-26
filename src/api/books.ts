import { z } from "zod";
import { BookSchema, type Book, type Genre } from "@/domain/book";
import { http } from "./http";

export function fetchBooksByGenre(genre: Genre | "tous"): Promise<Book[]> {
  const params = new URLSearchParams({ _sort: "title" });
  if (genre !== "tous") params.set("genre", genre);
  return http(`/books?${params}`, z.array(BookSchema));
}

export function fetchBook(id: string): Promise<Book> {
  return http(`/books/${encodeURIComponent(id)}`, BookSchema);
}
