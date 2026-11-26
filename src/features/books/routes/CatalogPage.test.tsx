import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp } from "@/test/render-app";
import { server } from "@/test/server";

test("affiche le catalogue", async () => {
  renderApp("/catalogue");
  expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Le Petit Prince" })).toBeInTheDocument();
  expect(screen.getByText("4 livres")).toBeInTheDocument();
});

test("filtre par genre et écrit le filtre dans l'URL", async () => {
  const { user, router } = renderApp("/catalogue");
  await screen.findByRole("heading", { name: "Dune" });
  await user.selectOptions(screen.getByLabelText("Genre"), "sf");
  expect(await screen.findByText("2 livres")).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Le Petit Prince" })).not.toBeInTheDocument();
  expect(router.state.location.search).toBe("?genre=sf");
});

test("relit le filtre depuis l'URL", async () => {
  renderApp("/catalogue?genre=sf");
  expect(await screen.findByText("2 livres")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Fondation" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Les Misérables" })).not.toBeInTheDocument();
  expect(screen.getByLabelText("Genre")).toHaveValue("sf");
});

test("affiche une erreur si le serveur répond 500", async () => {
  server.use(http.get("*/api/books", () => HttpResponse.json({ error: "boom" }, { status: 500 })));
  renderApp("/catalogue");
  expect(await screen.findByRole("alert")).toHaveTextContent("Le serveur ne répond pas (erreur 500).");
  expect(screen.getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
});

test("une fiche inexistante affiche la page 404", async () => {
  renderApp("/catalogue/999");
  expect(await screen.findByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
  expect(screen.getByText("Ce livre n'existe pas.")).toBeInTheDocument();
});
