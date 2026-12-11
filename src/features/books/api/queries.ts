import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { CatalogSearch } from "../search";
import { fetchBook, fetchBooks, fetchBorrowedBy, fetchNewBooks } from "./books";

export const bookQueries = {
  all: () => ["books"] as const,
  list: (filters: CatalogSearch) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "list", filters],
      queryFn: () => fetchBooks(filters),
      placeholderData: keepPreviousData,
    }),
  // Liste infinie : chaque « page » du cache est un paquet de 8 livres.
  newBooks: () =>
    infiniteQueryOptions({
      queryKey: [...bookQueries.all(), "new"],
      queryFn: ({ pageParam }) => fetchNewBooks(pageParam),
      initialPageParam: 1,
      getNextPageParam: (lastPage, _pages, lastPageParam) =>
        lastPageParam < lastPage.pages ? lastPageParam + 1 : undefined,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "detail", id],
      queryFn: () => fetchBook(id),
    }),
  borrowedBy: (userId: string) =>
    queryOptions({
      queryKey: [...bookQueries.all(), "borrowedBy", userId],
      queryFn: () => fetchBorrowedBy(userId),
    }),
};
