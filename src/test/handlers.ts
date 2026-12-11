import { delay, http, HttpResponse } from "msw";
import type { Book } from "@/features/books";
import type { User } from "@/features/auth";

// Un mini json-server en mémoire : mêmes adresses, mêmes réponses, mêmes erreurs que server.mjs.

export const lea: User = { id: "u2", email: "lea@mediatheque.fr", name: "Léa Martin", role: "member" };
export const admin: User = { id: "u1", email: "admin@mediatheque.fr", name: "Camille Admin", role: "admin" };
const passwords: Record<string, { user: User; password: string }> = {
  [lea.email]: { user: lea, password: "lea" },
  [admin.email]: { user: admin, password: "admin" },
};

const SEED: Book[] = [
  { id: "1", isbn: "9782070612758", title: "Le Petit Prince", author: "Antoine de Saint-Exupéry", genre: "jeunesse", year: 1943, borrowedBy: null, dueDate: null },
  { id: "2", isbn: "9782266320481", title: "Dune", author: "Frank Herbert", genre: "sf", year: 1965, borrowedBy: "u2", dueDate: "2026-12-10" },
  { id: "3", isbn: "9782070360536", title: "Fondation", author: "Isaac Asimov", genre: "sf", year: 1951, borrowedBy: null, dueDate: null },
  { id: "4", isbn: "9782253004226", title: "Les Misérables", author: "Victor Hugo", genre: "roman", year: 1862, borrowedBy: "u2", dueDate: "2026-12-15" },
];

let books: Book[] = structuredClone(SEED);
let nextId = 100;

/** Remet les 4 livres de départ (appelé après chaque test). */
export function resetBooks() {
  books = structuredClone(SEED);
  nextId = 100;
}

// ISBN-13 valide (clé de contrôle comprise) à partir de 12 chiffres.
function isbn13(prefix: string): string {
  const sum = [...prefix].reduce((total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 1 : 3), 0);
  return prefix + String((10 - (sum % 10)) % 10);
}

/** Ajoute `count` livres récents (« Nouveauté 1 »…) pour tester la pagination. */
export function addBooks(count: number) {
  for (let i = 1; i <= count; i++) {
    books.push({
      id: String(nextId++),
      isbn: isbn13(`978000000${String(i).padStart(3, "0")}`),
      title: `Nouveauté ${i}`,
      author: "Auteur",
      genre: "roman",
      year: 2000 + i,
      borrowedBy: null,
      dueDate: null,
    });
  }
}

const LOAN_LIMIT = 3;

export const handlers = [
  http.get("*/api/books", ({ request }) => {
    const params = new URL(request.url).searchParams;
    let result = books;
    const title = params.get("title:contains");
    if (title) result = result.filter((b) => b.title.toLowerCase().includes(title.toLowerCase()));
    const genre = params.get("genre");
    if (genre) result = result.filter((b) => b.genre === genre);
    const borrowedBy = params.get("borrowedBy");
    if (borrowedBy) result = result.filter((b) => b.borrowedBy === borrowedBy);
    const sort = params.get("_sort");
    if (sort) {
      const key = sort.replace(/^-/, "") as keyof Book;
      const dir = sort.startsWith("-") ? -1 : 1;
      result = [...result].sort((a, b) => String(a[key]).localeCompare(String(b[key]), "fr", { numeric: true }) * dir);
    }
    const page = params.get("_page");
    if (!page) return HttpResponse.json(result); // sans _page : un simple tableau, comme json-server
    const perPage = Number(params.get("_per_page") ?? 10);
    const start = (Number(page) - 1) * perPage;
    return HttpResponse.json({
      data: result.slice(start, start + perPage),
      items: result.length,
      pages: Math.max(1, Math.ceil(result.length / perPage)),
    });
  }),

  http.get("*/api/books/:id", ({ params }) => {
    const book = books.find((b) => b.id === params.id);
    return book ? HttpResponse.json(book) : HttpResponse.json({ error: "not_found" }, { status: 404 });
  }),

  http.post("*/api/books", async ({ request }) => {
    const input = (await request.json()) as Omit<Book, "id" | "borrowedBy" | "dueDate">;
    if (books.some((b) => b.isbn === input.isbn)) {
      return HttpResponse.json({ error: "isbn_taken" }, { status: 409 });
    }
    const book: Book = { ...input, id: String(nextId++), borrowedBy: null, dueDate: null };
    books.push(book);
    return HttpResponse.json(book, { status: 201 });
  }),

  http.patch("*/api/books/:id", async ({ params, request }) => {
    const book = books.find((b) => b.id === params.id);
    if (!book) return HttpResponse.json({ error: "not_found" }, { status: 404 });
    const changes = (await request.json()) as Partial<Book>;
    if (changes.borrowedBy) {
      if (book.borrowedBy) return HttpResponse.json({ error: "already_borrowed" }, { status: 409 });
      const loans = books.filter((b) => b.borrowedBy === changes.borrowedBy);
      if (loans.length >= LOAN_LIMIT) return HttpResponse.json({ error: "loan_limit" }, { status: 409 });
    }
    Object.assign(book, changes);
    return HttpResponse.json(book);
  }),

  http.post("*/api/errors", () => HttpResponse.json({ ok: true }, { status: 201 })),

  http.post("*/api/login", async ({ request }) => {
    const { email, password } = (await request.json()) as { email: string; password: string };
    const account = passwords[email];
    await delay(); // un petit délai réaliste : laisse voir « Connexion… »
    return account && account.password === password
      ? HttpResponse.json(account.user)
      : HttpResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }),
];
