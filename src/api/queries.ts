import { queryOptions } from "@tanstack/react-query";
import type { Genre } from "@/domain/book";
import { fetchBooksByGenre } from "./books";

export const bookQueries = {
  all: () => ["books"] as const,
  byGenre: (genre: Genre | "tous") =>
    queryOptions({
      queryKey: [...bookQueries.all(), "list", genre],
      queryFn: () => fetchBooksByGenre(genre),
    }),
};
