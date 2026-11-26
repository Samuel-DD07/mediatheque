import { useNavigate } from "react-router";
import { Panel } from "@/shared/ui/Panel";
import { BookForm } from "../components/BookForm";

// Export par défaut : c'est ce que lazy() attend du module importé dynamiquement.
export default function AdminPage() {
  const navigate = useNavigate();
  return (
    <Panel title="Administration">
      <BookForm onCreated={(book) => void navigate(`/catalogue/${book.id}`)} />
    </Panel>
  );
}
