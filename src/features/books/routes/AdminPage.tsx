import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Panel } from "@/shared/ui/Panel";
import { BookForm } from "../components/BookForm";

// Export par défaut : c'est ce que lazy() attend du module importé dynamiquement.
export default function AdminPage() {
  const navigate = useNavigate();
  // Modale contrôlée : c'est nous qui décidons quand elle se ferme (après la création).
  const [open, setOpen] = useState(false);

  return (
    <Panel title="Administration">
      <Dialog open={open} onOpenChange={setOpen}>
        {/* DialogTrigger, et pas un simple onClick : Radix sait ainsi où rendre le focus à la fermeture. */}
        <DialogTrigger asChild>
          <Button type="button" className="justify-self-start">
            Nouveau livre
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouveau livre</DialogTitle>
            <DialogDescription>Tous les champs sont obligatoires.</DialogDescription>
          </DialogHeader>
          <BookForm
            onCreated={(book) => {
              setOpen(false);
              void navigate(`/catalogue/${book.id}`);
            }}
          />
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
