# TP final « Médiathèque » : réponses

Lien du repo : (à compléter)

Légende : « observé » = constaté en lançant le code ; « à faire en cours » = demande les DevTools ou une manipulation à la main, la réponse décrit ce qu'on doit s'attendre à voir.

## Étape 0 : Créer le projet

### Expérimentations

- **E0.1** (observé) La page s'affiche quand même (« Médiathèque abc ») : Vite retire les types sans les vérifier. `npm run typecheck` échoue avec `TS2322: Type 'string' is not assignable to type 'number'`, et `npm run build` échoue aussi, parce qu'il commence par `tsc -b` : aucun dossier dist n'est produit.
- **E0.2** (observé) `import.meta.env.API_URL` vaut `undefined`, avant comme après le redémarrage : Vite n'expose au code client que les variables préfixées par `VITE_`. Détail observé : Vite 8 surveille `.env` et redémarre tout seul (« .env changed, restarting server... »), donc après le renommage c'est `VITE_API_URL` qui devient `undefined` lui aussi. Le préfixe est un garde-fou : il empêche d'envoyer par erreur une variable serveur dans le bundle.
- **E0.3** (observé) Le second `npm run dev` refuse de démarrer. Vite 8 le bloque même avant le port (« Found another Vite dev process for this project », contournable avec `--bypass-lock`) ; avec ce contournement, `strictPort: true` donne une erreur de port déjà utilisé. Sans `strictPort`, Vite prend en silence le port suivant (« Port 5173 is in use, trying another one... », http://localhost:5174). `strictPort` évite d'ouvrir une seconde instance sur un port inattendu, que le proxy ou les favoris ne connaissent pas.
- **E0.4** (observé avec curl, onglet Réseau à faire en cours) `http://localhost:3001/users` et `http://localhost:5173/api/users` renvoient tous deux `403 {"error":"forbidden"}` : le proxy relaie la règle du serveur. Le `POST /api/login` avec lea renvoie `200 {"id":"u2","email":"lea@mediatheque.fr","name":"Léa Martin","role":"member"}` : le mot de passe n'est pas renvoyé. Le corps est accepté même sans en-tête `Content-Type`, parce que server.mjs fait lui-même le `JSON.parse` du texte reçu.
- **E0.5** (observé avec curl, DevTools à faire en cours) Avec `--delay 2000`, `GET /api/books/1` met environ 2,02 s. Dans le navigateur, on lit la durée dans l'onglet Réseau, colonne « Temps » (ou « Time »), et le détail dans l'onglet « Timing » de la requête, où presque tout est dans « Waiting for server response ».

### Questions

- **Q0.1** Le navigateur considère `localhost:5173` et `localhost:3001` comme deux origines différentes : un appel direct serait soumis à CORS, et l'URL du serveur serait écrite en dur dans le code. Avec le proxy, le front appelle `/api` sur sa propre origine, et c'est le serveur de Vite qui relaie vers 3001. En production, il faudra soit servir le front et l'API derrière le même domaine (un reverse proxy comme nginx qui relaie `/api`), soit configurer CORS sur l'API et mettre sa vraie URL dans `VITE_API_URL`.
- **Q0.2** Ce sont deux outils distincts qui lisent chacun leur configuration : Vite résout les imports pour construire le bundle, TypeScript les résout pour vérifier les types. Sans l'alias dans Vite, `tsc` passe mais la page plante (« Failed to resolve import "@/…" »). Sans le `paths` du tsconfig, Vite fonctionne mais `tsc` et l'éditeur signalent `Cannot find module '@/…'`, donc le typecheck et le build échouent.
- **Q0.3** Le critère : le code est-il exécuté ou embarqué dans l'application livrée ? `react` et `zod` partent dans le bundle et s'exécutent dans le navigateur : `dependencies`. `tailwindcss` ne sert qu'au moment du build (il génère du CSS) et `json-server` n'est qu'une fausse API de développement : `devDependencies`.
- **Q0.4** `vite build` seul transpile sans vérifier les types : il aurait produit un bundle avec `n` qui contient une chaîne, comme la page de E0.1. `tsc -b` vérifie tout le projet d'abord, et le `&&` arrête la commande s'il échoue : un build qui passe garantit un code sans erreur de type.
- **Q0.5** Non : tout ce qui commence par `VITE_` est recopié en clair dans le JavaScript envoyé au navigateur, donc n'importe qui pourrait lire la clé dans les DevTools et l'utiliser à nos frais. Une clé secrète doit rester côté serveur : on fait passer l'appel par un petit backend (ou une fonction serverless) qui ajoute la clé, et le front n'appelle que ce backend.
