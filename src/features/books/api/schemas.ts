import { z } from "zod";

export const GENRES = [
  "roman",
  "policier",
  "sf",
  "fantasy",
  "bd",
  "jeunesse",
  "essai",
] as const;

export type Genre = (typeof GENRES)[number];

export const GENRE_LABELS = {
  roman: "Roman",
  policier: "Policier",
  sf: "Science-fiction",
  fantasy: "Fantasy",
  bd: "Bande dessinée",
  jeunesse: "Jeunesse",
  essai: "Essai",
} satisfies Record<Genre, string>;

/** Vérifie la clé de contrôle d'un ISBN-13 (poids 1, 3, 1, 3… sur les 12 premiers chiffres). */
export function isValidIsbn13(isbn: string): boolean {
  if (!/^\d{13}$/.test(isbn)) return false;
  const digits = [...isbn].map(Number);
  const sum = digits
    .slice(0, 12)
    .reduce((total, digit, i) => total + digit * (i % 2 === 0 ? 1 : 3), 0);
  return digits[12] === (10 - (sum % 10)) % 10;
}

const currentYear = new Date().getFullYear();

/** Ce que saisit le formulaire d'ajout. */
export const BookInputSchema = z.object({
  isbn: z
    .string("L'ISBN compte 13 chiffres")
    .trim()
    // abort : inutile de vérifier la clé si la longueur est déjà fausse
    .regex(/^\d{13}$/, { error: "L'ISBN compte 13 chiffres", abort: true })
    .refine(isValidIsbn13, "Clé de contrôle invalide"),
  title: z.string("Titre obligatoire").trim().min(1, "Titre obligatoire"),
  author: z.string("Auteur obligatoire").trim().min(1, "Auteur obligatoire"),
  genre: z.enum(GENRES, "Genre inconnu"),
  year: z
    .number("Année obligatoire")
    .int("L'année est un nombre entier")
    .min(1450, "Année trop ancienne (1450 au plus tôt)")
    .max(currentYear, `Année dans le futur (${currentYear} au plus tard)`),
});

/** Ce que renvoie l'API : la saisie, plus les champs gérés par le serveur. */
export const BookSchema = BookInputSchema.extend({
  id: z.string(),
  borrowedBy: z.string().nullable(),
  dueDate: z.iso.date().nullable(),
});

export type BookInput = z.infer<typeof BookInputSchema>;
export type Book = z.infer<typeof BookSchema>;
