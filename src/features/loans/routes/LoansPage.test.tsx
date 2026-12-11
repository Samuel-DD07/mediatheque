import { screen, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { lea } from "@/test/handlers";
import { renderApp } from "@/test/render-app";
import { server } from "@/test/server";

const loanTitles = () =>
  within(within(screen.getByRole("main")).getByRole("list")).getAllByRole("link").map((link) => link.textContent);

test("le retour est optimiste : le livre part avant la réponse du serveur", async () => {
  server.use(http.patch("*/api/books/:id", () => delay("infinite"))); // le serveur ne répond jamais
  const { user } = renderApp("/emprunts", { user: lea });
  await screen.findByRole("link", { name: "Dune" });
  expect(loanTitles()).toEqual(["Dune", "Les Misérables"]);

  const dune = screen.getByRole("link", { name: "Dune" }).closest("li")!;
  await user.click(within(dune).getByRole("button", { name: "Rendre" }));

  expect(screen.queryByRole("link", { name: "Dune" })).not.toBeInTheDocument();
  expect(loanTitles()).toEqual(["Les Misérables"]);
});

test("si le retour échoue, le livre revient dans la liste", async () => {
  server.use(http.patch("*/api/books/:id", () => HttpResponse.json({ error: "boom" }, { status: 500 })));
  const { user } = renderApp("/emprunts", { user: lea });
  const dune = (await screen.findByRole("link", { name: "Dune" })).closest("li")!;
  await user.click(within(dune).getByRole("button", { name: "Rendre" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Le retour a échoué : le livre est revenu dans la liste.",
  );
  expect(loanTitles()).toEqual(["Dune", "Les Misérables"]);
});
