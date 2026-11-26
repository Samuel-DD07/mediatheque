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

// Créés une seule fois, hors de tout composant.
const router = createAppRouter(queryClient);

createRoot(rootElement).render(
  <StrictMode>
    <App queryClient={queryClient} router={router} />
  </StrictMode>,
);
