import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { addBooks } from "@/test/handlers";
import { renderApp } from "@/test/render-app";

test("charge les nouveautés par paquets de 8 avec « Charger plus »", async () => {
  addBooks(8); // 4 livres de départ + 8 = 12 : deux paquets (8 puis 4)
  const { user } = renderApp("/nouveautes");

  // Les plus récents d'abord : les livres ajoutés ont une année plus grande que ceux de départ.
  expect(await screen.findByRole("heading", { name: "Nouveauté 1" })).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(8);
  expect(screen.queryByRole("heading", { name: "Les Misérables" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Charger plus" }));
  expect(await screen.findByRole("heading", { name: "Les Misérables" })).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(12);
  // Plus de page suivante : le bouton disparaît.
  expect(screen.queryByRole("button", { name: "Charger plus" })).not.toBeInTheDocument();
});
