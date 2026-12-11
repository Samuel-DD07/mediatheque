import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "@/app/App";
import { queryClient } from "@/app/query-client";
import { createAppRouter } from "@/app/router";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Élément #root introuvable dans index.html");
}

// Mode « API simulée » (npm run dev:mock) : MSW répond à la place du serveur, en développement seulement.
async function enableMocking() {
  if (import.meta.env.DEV && import.meta.env.VITE_MOCK === "true") {
    const { worker } = await import("@/test/browser");
    await worker.start({ onUnhandledFrame: "bypass" });
  }
}

await enableMocking();

// Créés une seule fois, hors de tout composant.
const router = createAppRouter(queryClient);

createRoot(rootElement).render(
  <StrictMode>
    <App queryClient={queryClient} router={router} />
  </StrictMode>,
);
