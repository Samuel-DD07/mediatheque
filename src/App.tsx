import { useState } from "react";
import { BookGrid } from "@/components/BookGrid";
import { CatalogFilters } from "@/components/CatalogFilters";
import { Panel } from "@/components/Panel";
import { SAMPLE_BOOKS } from "@/data/sample";
import { visibleBooks, type Filters } from "@/domain/filters";

export default function App() {
  const [filters, setFilters] = useState<Filters>({ q: "", genre: "tous", sort: "title" });

  // Valeurs dérivées : calculées pendant le rendu, jamais stockées dans un state.
  const books = visibleBooks(SAMPLE_BOOKS, filters);
  const count = `${books.length} ${books.length > 1 ? "livres" : "livre"}`;

  return (
    <Panel title="Catalogue">
      <CatalogFilters
        filters={filters}
        onChange={(changes) => setFilters((previous) => ({ ...previous, ...changes }))}
      />
      <p>{count}</p>
      <BookGrid books={books} />
    </Panel>
  );
}
