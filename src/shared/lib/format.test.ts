import { describe, expect, test } from "vitest";
import { addDays, daysUntil, formatDate, formatDueIn, toIsoDate } from "./format";

// Les tests tournent avec TZ=Europe/Paris (vite.config.ts) : mêmes résultats sur tous les postes.
const today = new Date(2026, 10, 25, 15, 0); // 25 novembre 2026, 15 h

describe("format", () => {
  test("formatDate écrit la date en toutes lettres", () => {
    expect(formatDate("2026-11-30")).toBe("30 novembre 2026");
  });

  test("daysUntil compte les jours, dans le futur comme dans le passé", () => {
    expect(daysUntil("2026-11-30", today)).toBe(5);
    expect(daysUntil("2026-11-25", today)).toBe(0);
    expect(daysUntil("2026-11-20", today)).toBe(-5);
  });

  test("formatDueIn dit « dans 5 jours » ou « il y a 5 jours »", () => {
    expect(formatDueIn("2026-11-30", today)).toBe("dans 5 jours");
    expect(formatDueIn("2026-11-20", today)).toBe("il y a 5 jours");
  });

  test("addDays renvoie une nouvelle date et ne modifie pas celle reçue", () => {
    const start = new Date(2026, 10, 25);
    const result = addDays(start, 21);
    expect(toIsoDate(result)).toBe("2026-12-16");
    expect(toIsoDate(start)).toBe("2026-11-25");
  });

  test("toIsoDate garde le jour local, même à 0 h 30 le 1er janvier", () => {
    expect(toIsoDate(new Date(2026, 0, 1, 0, 30))).toBe("2026-01-01");
  });
});
