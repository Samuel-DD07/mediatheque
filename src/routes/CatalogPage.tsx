import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { bookQueries } from "@/api/queries";
import { BookGrid } from "@/components/BookGrid";
import { CatalogFilters } from "@/components/CatalogFilters";
import { ErrorView } from "@/components/ErrorView";
import { Panel } from "@/components/Panel";
import { Spinner } from "@/components/Spinner";
import { visibleBooks, type Filters } from "@/domain/filters";

export function CatalogPage() {
  const [filters, setFilters] = useState<Filters>({ q: "", genre: "tous", sort: "title" });
  // Le genre est filtré par le serveur ; la recherche et le tri restent locaux.
  const query = useQuery(bookQueries.byGenre(filters.genre));
  // Le serveur a déjà filtré par genre : on ne refiltre pas ici.
  const books =
    query.isSuccess ? visibleBooks(query.data, { ...filters, genre: "tous" }) : [];

  return (
    <Panel title="Catalogue">
      <CatalogFilters
        filters={filters}
        onChange={(changes) => setFilters((previous) => ({ ...previous, ...changes }))}
      />
      {query.isPending && <Spinner />}
      {query.isError && <ErrorView error={query.error} onRetry={() => query.refetch()} />}
      {query.isSuccess && (
        <>
          <p>{`${books.length} ${books.length > 1 ? "livres" : "livre"}`}</p>
          <BookGrid books={books} />
        </>
      )}
    </Panel>
  );
}
