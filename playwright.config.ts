import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  workers: 1, // un seul navigateur à la fois : les tests partagent la même base db.json
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "npm run api", url: "http://localhost:3001/books", reuseExistingServer: true },
    { command: "npm run dev", url: "http://localhost:5173", reuseExistingServer: true },
  ],
});
