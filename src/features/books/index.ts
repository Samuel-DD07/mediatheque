// API publique de la feature books : le reste de l'application n'importe que d'ici.
export { bookQueries } from "./api/queries";
export type { Book } from "./api/schemas";
export { GenreBadge } from "./components/GenreBadge";
export { BookPage } from "./routes/BookPage";
export { NewBooksPage } from "./routes/NewBooksPage";
export { CatalogPage } from "./routes/CatalogPage";
export { bookLoader } from "./routes/book-loader";
export { useReturnBook } from "./api/mutations";

// Chargée à la demande : le code de l'administration n'est téléchargé que si on ouvre /admin.
export const loadAdminPage = () => import("./routes/AdminPage");
