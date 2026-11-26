import { describe, expect, test } from "vitest";
import { parseCatalogSearch } from "./search";

const parse = (query: string) => parseCatalogSearch(new URLSearchParams(query));

describe("parseCatalogSearch", () => {
  test("une URL vide donne les valeurs par défaut", () => {
    expect(parse("")).toEqual({ q: "", genre: "tous", sort: "title", page: 1 });
  });
  test("une valeur invalide est remplacée par sa valeur par défaut, sans toucher aux autres", () => {
    expect(parse("genre=poesie&sort=prix&page=-3&q=dune")).toEqual({
      q: "dune", genre: "tous", sort: "title", page: 1,
    });
    expect(parse("page=2.5").page).toBe(1);
    expect(parse("page=abc").page).toBe(1);
  });
  test("la page lue dans l'URL (une chaîne) devient un nombre", () => {
    expect(parse("page=3&genre=sf&sort=-year")).toEqual({ q: "", genre: "sf", sort: "-year", page: 3 });
  });
});
