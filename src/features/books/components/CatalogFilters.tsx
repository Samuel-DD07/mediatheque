import { GENRES, GENRE_LABELS } from "../api/schemas";
import type { CatalogSearch, SearchChanges, SearchOptions } from "../search";

type CatalogFiltersProps = {
  search: CatalogSearch;
  onChange: (changes: SearchChanges, options?: SearchOptions) => void;
};

// Tout changement de filtre revient à la page 1.
export function CatalogFilters({ search, onChange }: CatalogFiltersProps) {
  return (
    <form className="flex flex-wrap gap-4" onSubmit={(event) => event.preventDefault()}>
      <label className="grid gap-1">
        Titre
        <input
          type="search"
          className="rounded border px-2 py-1"
          value={search.q}
          onChange={(event) => onChange({ q: event.target.value, page: "1" }, { replace: true })}
        />
      </label>
      <label className="grid gap-1">
        Genre
        <select
          className="rounded border px-2 py-1"
          value={search.genre}
          onChange={(event) => onChange({ genre: event.target.value, page: "1" })}
        >
          <option value="tous">Tous les genres</option>
          {GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {GENRE_LABELS[genre]}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        Tri
        <select
          className="rounded border px-2 py-1"
          value={search.sort}
          onChange={(event) => onChange({ sort: event.target.value, page: "1" })}
        >
          <option value="title">Titre (A → Z)</option>
          <option value="-year">Plus récents</option>
        </select>
      </label>
    </form>
  );
}
