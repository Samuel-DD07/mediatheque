import { screen, waitFor, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { admin, lea } from "@/test/handlers";
import { renderApp } from "@/test/render-app";

async function openForm() {
  const app = renderApp("/admin", { user: admin });
  await app.user.click(await screen.findByRole("button", { name: "Nouveau livre" }));
  const dialog = await screen.findByRole("dialog", { name: "Nouveau livre" });
  return { ...app, form: within(dialog) };
}

test("un lecteur est redirigé vers le catalogue", async () => {
  const { router } = renderApp("/admin", { user: lea });
  await waitFor(() => expect(router.state.location.pathname).toBe("/catalogue"));
  expect(screen.queryByRole("link", { name: "Administration" })).not.toBeInTheDocument();
});

test("des champs invalides affichent leurs messages, sans envoi", async () => {
  const { user, form } = await openForm();
  await user.click(form.getByRole("button", { name: "Ajouter le livre" }));
  expect(await form.findByText("Titre obligatoire")).toBeInTheDocument();
  expect(form.getByText("Auteur obligatoire")).toBeInTheDocument();
  expect(form.getByText("L'ISBN compte 13 chiffres")).toBeInTheDocument();
  expect(form.getByText("Année obligatoire")).toBeInTheDocument();
  expect(form.getByLabelText("Titre")).toHaveAttribute("aria-invalid", "true");
});

test("un ISBN déjà au catalogue est signalé sous le champ", async () => {
  const { user, form } = await openForm();
  await user.type(form.getByLabelText("Titre"), "Un doublon");
  await user.type(form.getByLabelText("Auteur"), "Quelqu'un");
  await user.type(form.getByLabelText("ISBN"), "9782266320481"); // celui de Dune
  await user.type(form.getByLabelText("Année"), "2000");
  await user.click(form.getByRole("button", { name: "Ajouter le livre" }));
  expect(await form.findByText("Cet ISBN est déjà au catalogue")).toBeInTheDocument();
});

test("une création réussie ferme la modale et ouvre la fiche", async () => {
  const { user, form, router } = await openForm();
  await user.type(form.getByLabelText("Titre"), "Les Fourmis");
  await user.type(form.getByLabelText("Auteur"), "Bernard Werber");
  await user.type(form.getByLabelText("ISBN"), "9782253063339");
  await user.type(form.getByLabelText("Année"), "1991");
  await user.click(form.getByRole("button", { name: "Ajouter le livre" }));

  expect(await screen.findByRole("heading", { level: 1, name: "Les Fourmis" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/catalogue/100");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
