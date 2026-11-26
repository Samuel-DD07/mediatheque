import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { HttpError } from "@/shared/api/http";
import { Field } from "@/shared/ui/Field";
import { useCreateBook } from "../api/mutations";
import { BookInputSchema, GENRE_LABELS, GENRES, type Book, type BookInput } from "../api/schemas";

type BookFormProps = { onCreated: (book: Book) => void };

export function BookForm({ onCreated }: BookFormProps) {
  const createBook = useCreateBook();
  const genreId = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookInput>({
    resolver: zodResolver(BookInputSchema),
    defaultValues: { genre: "roman" },
  });

  const onSubmit = async (input: BookInput) => {
    try {
      // On attend la réponse : isSubmitting reste vrai, le bouton reste désactivé.
      const book = await createBook.mutateAsync(input);
      onCreated(book);
    } catch (error) {
      if (error instanceof HttpError && error.code === "isbn_taken") {
        setError("isbn", { message: "Cet ISBN est déjà au catalogue" });
      } else {
        setError("root", { message: "L'enregistrement a échoué, réessayez." });
      }
    }
  };

  return (
    // noValidate : pas de bulles du navigateur, c'est le schéma Zod qui valide.
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid max-w-md gap-4">
      <Field label="Titre" {...register("title")} error={errors.title?.message} />
      <Field label="Auteur" {...register("author")} error={errors.author?.message} />
      <Field label="ISBN" inputMode="numeric" {...register("isbn")} error={errors.isbn?.message} />
      <Field
        label="Année"
        type="number"
        {...register("year", { valueAsNumber: true })}
        error={errors.year?.message}
      />
      <div className="grid gap-1">
        <label htmlFor={genreId}>Genre</label>
        <select id={genreId} className="rounded border px-2 py-1" {...register("genre")}>
          {GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {GENRE_LABELS[genre]}
            </option>
          ))}
        </select>
        {errors.genre && <p className="text-sm text-red-700">{errors.genre.message}</p>}
      </div>
      {errors.root && (
        <p role="alert" className="text-red-700">
          {errors.root.message}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="justify-self-start rounded border px-4 py-2 disabled:opacity-50"
      >
        {isSubmitting ? "Enregistrement…" : "Ajouter le livre"}
      </button>
    </form>
  );
}
