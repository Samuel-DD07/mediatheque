import { describe, expect, test } from "vitest";
import { plural } from "./plural";

const livre = { one: "livre", other: "livres" };

describe("plural", () => {
  test("0 et 1 au singulier, 2 et plus au pluriel", () => {
    expect([0, 1, 1.5, 2, 10].map((n) => plural(n, livre))).toEqual([
      "livre",
      "livre",
      "livre",
      "livres",
      "livres",
    ]);
  });

  test("le million a sa propre forme quand on la donne", () => {
    expect(plural(1_000_000, livre)).toBe("livres");
    expect(plural(1_000_000, { ...livre, many: "de livres" })).toBe("de livres");
  });
});
