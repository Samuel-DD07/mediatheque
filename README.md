# Médiathèque

Application web de gestion d'une médiathèque : catalogue (recherche, filtres, pagination, nouveautés en liste infinie), fiche d'un livre, emprunts et retours, administration du catalogue. React, TypeScript, Vite, TanStack Query, React Router, Zustand et shadcn/ui ; l'API est un json-server (`server.mjs`).

## Prérequis

Node.js >= 22.22 (24 conseillé).

## Commandes

```bash
npm install
cp .env.example .env   # variables de Vite (URL de l'API, taille des pages)
npm run api        # API sur http://localhost:3001
npm run dev        # application sur http://localhost:5173
npm run dev:mock   # idem, mais l'API est simulée dans le navigateur (MSW)
npm run test:run   # tests unitaires et d'intégration (Vitest + MSW)
npm run e2e        # test de bout en bout (Playwright ; npx playwright install chromium la première fois)
npm run db:reset   # remet db.json dans son état de départ
npm run build      # typecheck puis build de production
```

Autres commandes : `npm run typecheck`, `npm run lint`.

## Organisation

`src/app` (routeur, layout), `src/features/{books,loans,auth,theme}` (chacune expose un `index.ts`) et `src/shared` (code commun). Les règles d'import sont vérifiées par `npm run lint`.
