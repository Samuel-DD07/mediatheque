import { BookGrid } from "@/components/BookGrid";
import { Panel } from "@/components/Panel";
import { SAMPLE_BOOKS } from "@/data/sample";

export default function App() {
  return (
    <Panel title="Catalogue">
      <BookGrid books={SAMPLE_BOOKS} />
    </Panel>
  );
}
