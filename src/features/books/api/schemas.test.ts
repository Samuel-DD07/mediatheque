import { describe, expect, test } from "vitest";
import { z } from "zod";
import { BookInputSchema, isValidIsbn13 } from "./schemas";

describe("isValidIsbn13", () => {
  test("accepte un ISBN dont la clé est juste", () => {
    expect(isValidIsbn13("9782253063339")).toBe(true);
  });
  test("refuse une clé fausse, une mauvaise longueur ou des lettres", () => {
    expect(isValidIsbn13("9782253063338")).toBe(false);
    expect(isValidIsbn13("978225306333")).toBe(false);
    expect(isValidIsbn13("978225306333X")).toBe(false);
  });
});

describe("BookInputSchema", () => {
  test("donne des messages en français, champ par champ", () => {
    const result = BookInputSchema.safeParse({ title: "", isbn: "123", genre: "roman" });
    expect(result.success).toBe(false);
    const { fieldErrors } = z.flattenError(result.error!);
    expect(fieldErrors.title).toEqual(["Titre obligatoire"]);
    expect(fieldErrors.author).toEqual(["Auteur obligatoire"]);
    expect(fieldErrors.isbn).toEqual(["L'ISBN compte 13 chiffres"]);
    expect(fieldErrors.year).toEqual(["Année obligatoire"]);
  });
  test("signale une clé de contrôle invalide", () => {
    const result = BookInputSchema.safeParse({
      title: "Les Fourmis", author: "Bernard Werber", isbn: "9782253063338", genre: "roman", year: 1991,
    });
    expect(z.flattenError(result.error!).fieldErrors.isbn).toEqual(["Clé de contrôle invalide"]);
  });
});
