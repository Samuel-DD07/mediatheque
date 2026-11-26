import { z } from "zod";
import { BookSchema, type Book } from "./schemas";
import type { CatalogSearch } from "../search";
import { http } from "@/shared/api/http";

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

export function fetchBook(id: string): Promise<Book> {
  return http(`/books/${encodeURIComponent(id)}`, BookSchema);
}
