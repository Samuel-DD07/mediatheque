import { copyFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Le serveur relit db.json à chaque requête : copier la graine suffit à remettre la base à zéro.
const resetDb = () => copyFileSync("db.seed.json", "db.json");

test.beforeEach(resetDb);
test.afterAll(resetDb);

test("Tom emprunte « Fondation », le retrouve dans ses emprunts, puis le rend", async ({ page }) => {
  // Connexion
  await page.goto("/login");
  await page.getByLabel("E-mail").fill("tom@mediatheque.fr");
  await page.getByLabel("Mot de passe").fill("tom");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("link", { name: "Mes emprunts" })).toBeVisible();

  // Emprunt depuis la fiche
  await page.goto("/catalogue?q=Fondation");
  await page.getByRole("link", { name: "Voir la fiche" }).click();
  await expect(page.getByRole("heading", { name: "Fondation" })).toBeVisible();
  await page.getByRole("button", { name: "Emprunter" }).click();
  await expect(page.getByText("Vous avez emprunté ce livre")).toBeVisible();

  // Présent dans « Mes emprunts »
  await page.getByRole("link", { name: "Mes emprunts" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Fondation" });
  await expect(row).toBeVisible();

  // Retour
  await row.getByRole("button", { name: "Rendre" }).click();
  await expect(row).toHaveCount(0);
});
