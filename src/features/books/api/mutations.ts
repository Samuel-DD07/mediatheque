import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { borrowBook, createBook, returnBook } from "./books";
import { HttpError } from "@/shared/api/http";
import { bookQueries } from "./queries";
import type { Book, BookInput } from "./schemas";

export function useBorrowBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) => borrowBook(id, userId),
    onSuccess: (book) => toast.success(`Vous avez emprunté « ${book.title} ».`),
    onError: () => toast.error("L'emprunt a échoué."),
    // Un emprunt change la fiche, les listes du catalogue et les emprunts : tout ["books"] est périmé.
    // onSettled plutôt que onSuccess : un 409 veut dire que la fiche affichée est fausse, on la recharge aussi.
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() }),
  });
}

/** Rendre un livre : optimiste, le livre quitte la liste avant la réponse du serveur. */
export function useReturnBook(userId: string) {
  const queryClient = useQueryClient();
  const loansKey = bookQueries.borrowedBy(userId).queryKey;

  return useMutation({
    mutationFn: (id: string) => returnBook(id),
    onMutate: async (id) => {
      // Une requête en vol sur la liste écraserait la mise à jour optimiste en arrivant.
      await queryClient.cancelQueries({ queryKey: loansKey });
      const previous = queryClient.getQueryData(loansKey); // la photo, pour revenir en arrière
      queryClient.setQueryData(loansKey, (books: Book[] | undefined) =>
        books?.filter((book) => book.id !== id), // un nouveau tableau : on ne mute pas la photo
      );
      return { previous };
    },
    onSuccess: () => toast.success("Livre rendu, merci !"),
    onError: (_error, _id, context) => {
      toast.error("Le retour a échoué.");
      if (context?.previous) queryClient.setQueryData(loansKey, context.previous);
    },
    // Succès ou échec, on resynchronise avec le serveur. On ne renvoie pas la promesse :
    // sinon la mutation resterait « en cours » jusqu'à la fin du rechargement (retries compris)
    // et le message d'échec n'apparaîtrait qu'au bout de plusieurs secondes.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    },
  });
}

export function useCreateBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BookInput) => createBook(input),
    // Le nouveau livre doit apparaître dans le catalogue.
    onSuccess: (book) => {
      toast.success(`« ${book.title} » a été ajouté au catalogue.`);
      return queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    },
    onError: (error) => {
      // Un ISBN déjà pris est signalé dans le champ du formulaire, pas besoin d'un second message.
      if (!(error instanceof HttpError && error.code === "isbn_taken")) toast.error("L'ajout du livre a échoué.");
    },
  });
}
