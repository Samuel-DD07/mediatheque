import { GENRE_LABELS, type Genre } from "../api/schemas";
import { cn } from "@/shared/lib/utils";

const GENRE_COLORS = {
  roman: "bg-amber-100 text-amber-900",
  policier: "bg-slate-200 text-slate-900",
  sf: "bg-sky-100 text-sky-900",
  fantasy: "bg-violet-100 text-violet-900",
  bd: "bg-rose-100 text-rose-900",
  jeunesse: "bg-lime-100 text-lime-900",
  essai: "bg-teal-100 text-teal-900",
} satisfies Record<Genre, string>;

export function GenreBadge({ genre }: { genre: Genre }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", GENRE_COLORS[genre])}>
      {GENRE_LABELS[genre]}
    </span>
  );
}
