import { useInfiniteQuery } from "@tanstack/react-query";
import { bookQueries } from "../api/queries";
import { BookGrid } from "../components/BookGrid";
import { Button } from "@/shared/ui/button";
import { ErrorView } from "@/shared/ui/ErrorView";
import { Panel } from "@/shared/ui/Panel";
import { Spinner } from "@/shared/ui/Spinner";

export function NewBooksPage() {
  const query = useInfiniteQuery(bookQueries.newBooks());

  return (
    <Panel title="Nouveautés">
      {query.isPending && <Spinner />}
      {query.isError && !query.data && <ErrorView error={query.error} onRetry={() => query.refetch()} />}
      {query.isSuccess && (
        <div className="grid gap-4">
          <BookGrid books={query.data.pages.flatMap((page) => page.data)} />
          {query.hasNextPage && (
            <Button
              type="button"
              variant="outline"
              className="justify-self-center"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? "Chargement…" : "Charger plus"}
            </Button>
          )}
        </div>
      )}
    </Panel>
  );
}
