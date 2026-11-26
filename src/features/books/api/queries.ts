import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { CatalogSearch } from "../search";
import { fetchBook, fetchBooks } from "./books";

export const bookQueries = {
  all: () => ["books"] as const,
  list: (filters: CatalogSearch) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "list", filters],
      queryFn: () => fetchBooks(filters),
      placeholderData: keepPreviousData,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "detail", id],
      queryFn: () => fetchBook(id),
    }),
};
