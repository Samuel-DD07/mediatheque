import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { bookQueries } from "../api/queries";
import { BookGrid } from "../components/BookGrid";
import { CatalogFilters } from "../components/CatalogFilters";
import { ErrorView } from "@/shared/ui/ErrorView";
import { plural } from "@/shared/lib/plural";
import { Pagination } from "../components/Pagination";
import { Panel } from "@/shared/ui/Panel";
import { Spinner } from "@/shared/ui/Spinner";
import { DEFAULT_PARAMS, parseCatalogSearch, type SearchChanges, type SearchOptions } from "../search";

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const search = parseCatalogSearch(params);
  const query = useQuery(bookQueries.list(search));

  function changeSearch(changes: SearchChanges, { replace = false }: SearchOptions = {}) {
    setParams(
      (prev) => {
        for (const [key, value] of Object.entries(changes)) {
          if (!value || value === DEFAULT_PARAMS[key]) prev.delete(key);
          else prev.set(key, value);
        }
        return prev;
      },
      { replace },
    );
  }

  return (
    <Panel title="Catalogue">
      <CatalogFilters
        // Le champ affiche la saisie brute : le schéma la « trim », ce qui mangerait les espaces tapés.
        search={{ ...search, q: params.get("q") ?? "" }}
        onChange={changeSearch}
      />
      {query.isPending && <Spinner />}
      {query.isError && <ErrorView error={query.error} onRetry={() => query.refetch()} />}
      {query.isSuccess && (
        <div className={`grid gap-4 transition-opacity ${query.isPlaceholderData ? "opacity-50" : ""}`}>
          <p>{`${query.data.items} ${plural(query.data.items, { one: "livre", other: "livres" })}`}</p>
          <BookGrid books={query.data.data} />
          <Pagination
            page={search.page}
            pages={query.data.pages}
            onChange={(page) => changeSearch({ page: String(page) })}
          />
        </div>
      )}
    </Panel>
  );
}
