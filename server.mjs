// API de la médiathèque : json-server, plus quelques règles métier.
//
//   node server.mjs                  port 3001, db.json
//   node server.mjs --delay 1500     chaque réponse attend 1,5 s
//   node server.mjs --jitter 2000    chaque réponse attend entre 0 et 2 s (ordre imprévisible)
//   node server.mjs --file db-corrompu.json
//
// Règles ajoutées à json-server :
//   POST  /login       { email, password } -> 200 { id, name, email, role } | 401
//   GET   /users       -> 403 : la liste des comptes n'est jamais exposée
//   POST  /books       -> 409 { error: "isbn_taken" } si l'ISBN existe déjà
//   PATCH /books/:id   -> 409 { error: "already_borrowed" } si le livre est déjà emprunté
//                      -> 409 { error: "loan_limit" } au-delà de 3 emprunts par lecteur
//   POST  /errors      { message, stack, url, date } -> 201 : rapport d'erreur du client (log + mémoire)
// Tout le reste (GET, filtres, pagination, DELETE…) est le comportement de json-server.

import { createServer } from "node:http";
import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import { createApp } from "json-server/lib/app.js";
import { randomId } from "json-server/lib/random-id.js";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const PORT = Number(option("port", 3001));
const DELAY = Number(option("delay", 0));
const JITTER = Number(option("jitter", 0));
const FILE = option("file", "db.json");
const LOAN_LIMIT = 3;

const db = new Low(new JSONFile(FILE), {});
await db.read();
const app = createApp(db, { logger: false });

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  try {
    const value = JSON.parse(text);
    return typeof value === "object" && value !== null ? value : null;
  } catch {
    return null;
  }
}

// Rapports d'erreurs envoyés par le client : gardés en mémoire seulement (les 100 derniers).
const errorReports = [];

const publicUser = ({ password: _password, ...user }) => user;

async function handle(req, res) {
  const url = new URL(req.url, "http://localhost");
  const path = url.pathname.replace(/\/$/, "");

  if (req.method === "POST" && path === "/login") {
    const body = await readBody(req);
    const user = db.data.users.find(
      (u) => u.email === body?.email && u.password === body?.password,
    );
    return user
      ? send(res, 200, publicUser(user))
      : send(res, 401, { error: "invalid_credentials" });
  }

  if (req.method === "POST" && path === "/errors") {
    const body = await readBody(req);
    if (!body) return send(res, 400, { error: "invalid_body" });
    const report = { ...body, receivedAt: new Date().toISOString() };
    errorReports.push(report);
    if (errorReports.length > 100) errorReports.shift();
    console.error(`[erreur client] ${report.message} (${report.url})`);
    return send(res, 201, { ok: true });
  }

  if (path === "/users" || path.startsWith("/users/")) {
    return send(res, 403, { error: "forbidden" });
  }

  if (req.method === "POST" && path === "/books") {
    const body = await readBody(req);
    if (!body) return send(res, 400, { error: "invalid_body" });
    await db.read();
    if (db.data.books.some((b) => b.isbn === body.isbn)) {
      return send(res, 409, { error: "isbn_taken" });
    }
    const book = { ...body, id: randomId(), borrowedBy: null, dueDate: null };
    db.data.books.push(book);
    await db.write();
    return send(res, 201, book);
  }

  const patch = req.method === "PATCH" && path.match(/^\/books\/([^/]+)$/);
  if (patch) {
    const body = await readBody(req);
    if (!body) return send(res, 400, { error: "invalid_body" });
    await db.read();
    const book = db.data.books.find((b) => b.id === patch[1]);
    if (!book) return send(res, 404, { error: "not_found" });
    if (body.borrowedBy) {
      if (book.borrowedBy) return send(res, 409, { error: "already_borrowed" });
      const loans = db.data.books.filter((b) => b.borrowedBy === body.borrowedBy);
      if (loans.length >= LOAN_LIMIT) return send(res, 409, { error: "loan_limit" });
    }
    Object.assign(book, body, { id: book.id });
    await db.write();
    return send(res, 200, book);
  }

  await db.read(); // relire db.json : un npm run db:reset est pris en compte
  return app.handler(req, res);
}

createServer((req, res) => {
  setTimeout(() => {
    handle(req, res).catch((error) => {
      console.error(error);
      send(res, 500, { error: "server_error" });
    });
  }, DELAY + Math.random() * JITTER);
}).listen(PORT, () => {
  console.log(`API de la médiathèque sur http://localhost:${PORT}`);
  if (DELAY) console.log(`Délai simulé : ${DELAY} ms par réponse`);
  if (JITTER) console.log(`Délai aléatoire : entre 0 et ${JITTER} ms en plus`);
});
