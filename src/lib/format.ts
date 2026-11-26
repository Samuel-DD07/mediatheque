const DAY_MS = 24 * 60 * 60 * 1000;

// Créés une seule fois : construire un formateur Intl coûte cher.
const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const relativeFormatter = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

/** "2026-12-09" -> "9 décembre 2026" */
export function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate));
}

/** Nombre de jours entre aujourd'hui (date locale) et isoDate : négatif si la date est passée. */
export function daysUntil(isoDate: string, today: Date = new Date()): number {
  const target = new Date(isoDate).getTime(); // "2026-12-09" est lu à minuit UTC
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - start) / DAY_MS);
}

/** "demain", "dans 14 jours", "il y a 3 jours" */
export function formatDueIn(isoDate: string, today: Date = new Date()): string {
  return relativeFormatter.format(daysUntil(isoDate, today), "day");
}

/** Renvoie une nouvelle Date, sans modifier celle reçue. */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Date -> "2026-12-16", à partir des composantes locales (pas de passage par UTC). */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
