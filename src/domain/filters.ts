import { GENRES, type Book, type Genre } from "./book";

export const SORTS = ["title", "-year"] as const;
export type Sort = (typeof SORTS)[number];

export type Filters = {
  q: string;
  genre: Genre | "tous";
  sort: Sort;
};

/** Valeur d'un <select> -> Genre, sans `as` : une valeur inconnue devient "tous". */
export function parseGenre(value: string): Genre | "tous" {
  return GENRES.find((genre) => genre === value) ?? "tous";
}

export function parseSort(value: string): Sort {
  return SORTS.find((sort) => sort === value) ?? "title";
}

/** Livres à afficher : filtrés par genre et par titre, puis triés. Ne modifie pas `books`. */
export function visibleBooks(books: readonly Book[], filters: Filters): Book[] {
  const q = filters.q.trim().toLowerCase();
  return books
    .filter((book) => filters.genre === "tous" || book.genre === filters.genre)
    .filter((book) => book.title.toLowerCase().includes(q))
    .toSorted((a, b) =>
      filters.sort === "title" ? a.title.localeCompare(b.title, "fr") : b.year - a.year,
    );
}
