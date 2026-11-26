import type { Book } from "@/domain/book";

// Six livres copiés depuis db.seed.json, en attendant l'API (étape 4).
export const SAMPLE_BOOKS: readonly Book[] = [
  { id: "1", isbn: "9782526018158", title: "Vingt mille lieues sous les mers", author: "Jules Verne", genre: "roman", year: 1870, borrowedBy: null, dueDate: null },
  { id: "7", isbn: "9782518190930", title: "Le Crime de l'Orient-Express", author: "Agatha Christie", genre: "policier", year: 1934, borrowedBy: "u3", dueDate: "2026-11-28" },
  { id: "11", isbn: "9782625276015", title: "Dune", author: "Frank Herbert", genre: "sf", year: 1965, borrowedBy: "u2", dueDate: "2026-12-09" },
  { id: "12", isbn: "9782895559795", title: "Fondation", author: "Isaac Asimov", genre: "sf", year: 1951, borrowedBy: null, dueDate: null },
  { id: "21", isbn: "9782907866668", title: "Astérix le Gaulois", author: "Goscinny et Uderzo", genre: "bd", year: 1961, borrowedBy: null, dueDate: null },
  { id: "25", isbn: "9782962459577", title: "Le Petit Prince", author: "Antoine de Saint-Exupéry", genre: "jeunesse", year: 1943, borrowedBy: null, dueDate: null },
];
