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
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() }),
  });
}

export function useReturnBook(userId: string) {
  const queryClient = useQueryClient();
  const loansKey = bookQueries.borrowedBy(userId).queryKey;

  return useMutation({
    mutationFn: (id: string) => returnBook(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: loansKey });
      const previous = queryClient.getQueryData(loansKey);
      queryClient.setQueryData(loansKey, (books: Book[] | undefined) =>
        books?.filter((book) => book.id !== id),
      );
      return { previous };
    },
    onSuccess: () => toast.success("Livre rendu, merci !"),
    onError: (_error, _id, context) => {
      toast.error("Le retour a échoué.");
      if (context?.previous) queryClient.setQueryData(loansKey, context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    },
  });
}

export function useCreateBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BookInput) => createBook(input),
    onSuccess: (book) => {
      toast.success(`« ${book.title} » a été ajouté au catalogue.`);
      return queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    },
    onError: (error) => {
      if (!(error instanceof HttpError && error.code === "isbn_taken")) toast.error("L'ajout du livre a échoué.");
    },
  });
}
