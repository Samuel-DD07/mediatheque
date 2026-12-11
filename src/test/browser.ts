import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

// Même API simulée que dans les tests, mais dans le navigateur (npm run dev:mock).
export const worker = setupWorker(...handlers);
