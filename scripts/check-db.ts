// Valide les livres d'un fichier json-server avec BookSchema.
//   node scripts/check-db.ts                     (db.json)
//   node scripts/check-db.ts db-corrompu.json
import { readFileSync } from "node:fs";
import { z } from "zod";
import { BookSchema } from "../src/features/books/api/schemas.ts";

const file = process.argv[2] ?? "db.json";
const DbSchema = z.object({ books: z.array(z.unknown()) });
const { books } = DbSchema.parse(JSON.parse(readFileSync(file, "utf8")));

let refused = 0;
books.forEach((book, index) => {
  const result = BookSchema.safeParse(book);
  if (!result.success) {
    refused++;
    console.log(`Livre n°${index + 1} refusé :`);
    console.log(z.prettifyError(result.error));
    console.log();
  }
});

console.log(`${file} : ${books.length - refused} livres valides, ${refused} refusés.`);
process.exitCode = refused === 0 ? 0 : 1;
