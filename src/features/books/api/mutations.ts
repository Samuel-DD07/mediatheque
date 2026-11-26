import { useMutation, useQueryClient } from "@tanstack/react-query";
import { borrowBook, createBook, returnBook } from "./books";
import { bookQueries } from "./queries";
import type { Book, BookInput } from "./schemas";

export function useBorrowBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) => borrowBook(id, userId),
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
    onError: (_error, _id, context) => {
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() }),
  });
}
