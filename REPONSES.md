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

## Étape 1 : Le domaine, typé et validé

Validation (observé) : `node scripts/check-db.ts` affiche « db.json : 30 livres valides, 0 refusés. » ; sur `db-corrompu.json` : 3 livres refusés (n°2 année, n°5 genre, n°10 auteur). `formatDueIn` renvoie « demain » pour la date de demain (testé avec Node plutôt que dans la console du navigateur).

### Expérimentations

- **E1.1** (observé) `npm run typecheck` signale la ligne du `satisfies Record<Genre, string>` de `GENRE_LABELS` : `TS2741: Property 'poesie' is missing`. Le type `Genre` est dérivé de `GENRES`, donc ajouter un genre oblige à compléter tous les objets vérifiés par `satisfies`.
- **E1.2** (observé) `TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled`. C'est l'option `erasableSyntaxOnly` du tsconfig : un `enum` génère du JavaScript, on ne peut pas juste effacer ses types, alors que Node et Vite se contentent d'effacer les types. Un tableau `as const` plus un type dérivé fait le même travail.
- **E1.3** (observé) Sans `as const`, `GENRES` est un `string[]` et `Genre` devient `string`. À ce stade, `tsc` ne signale aucune erreur, et c'est justement le problème : le `satisfies` ne vérifie plus rien (n'importe quelle clé est un `string`), et `"poesie"` devient un `Genre` valide pour TypeScript. Le filet de sécurité disparaît en silence.
- **E1.4** (observé) Le livre n°2 a `"year": "1857"`, une chaîne et non un nombre. `z.number("Année obligatoire")` refuse tout ce qui n'est pas un nombre avec ce message-là, donc on lit « Année obligatoire » alors qu'une année est présente. Les deux autres livres refusés : le n°5 a le genre `"poesie"` (« Genre inconnu »), le n°10 n'a plus de champ `author` (« Auteur obligatoire »).
- **E1.5** (observé, avec `TZ=Europe/Paris`) `toISOString().slice(0, 10)` renvoie `"2025-12-31"` au lieu de `"2026-01-01"`. `toISOString` convertit en UTC : le 1er janvier à 0 h 30 à Paris (UTC+1) correspond au 31 décembre à 23 h 30 UTC. La version avec `getFullYear`, `getMonth` et `getDate` lit les composantes locales et renvoie bien `"2026-01-01"`.
- **E1.6** (observé avec Node) `BookSchema.parse({})` lève une `ZodError`, alors que `safeParse({})` renvoie `{ success: false, error }` avec 8 problèmes, sans exception. `parse` sert quand une donnée invalide est une vraie erreur qui doit remonter (comme dans `http`, ou l'URL à l'étape 7) ; `safeParse` sert quand on veut traiter l'échec soi-même : afficher les erreurs d'un formulaire, compter les livres refusés dans check-db.

### Questions

- **Q1.1** `Book` est calculé par `z.infer<typeof BookSchema>` : TypeScript le déduit du schéma. Au module 2, on écrivait deux fois la même chose, le type `Card` et le prédicat `isCard` qui le vérifie à l'exécution, et ils pouvaient diverger. Ici la règle n'est écrite qu'une fois, dans le schéma, qui sert à la fois au type statique et à la validation à l'exécution.
- **Q1.2** Le formulaire et l'API ne parlent pas de la même chose : le formulaire décrit ce que l'utilisateur saisit, l'API ce qui est stocké. `id`, `borrowedBy` et `dueDate` sont gérés par le serveur (server.mjs les impose à la création) : le formulaire ne doit jamais les envoyer, sinon un client pourrait choisir son id ou créer un livre déjà emprunté.
- **Q1.3** JSON n'a pas de type date : un `Date` passé dans `JSON.stringify` devient de toute façon une chaîne. La chaîne ISO `"2026-12-09"` est un format standard, lisible, triable alphabétiquement, et sans fuseau horaire caché. On ne la transforme en `Date` qu'au moment d'un calcul ou d'un affichage.
- **Q1.4** Créer un formateur `Intl` est coûteux (chargement des données de langue) ; le créer une fois au chargement du module évite de le refaire à chaque appel, donc à chaque rendu de chaque carte. `new Date("2026-12-09")` est lu comme minuit UTC : formaté dans le fuseau local, il donnerait le 8 décembre dans un fuseau à l'ouest de Greenwich. `timeZone: "UTC"` garantit d'afficher la date écrite dans la chaîne.
- **Q1.5** Non : avec `Record<string, string>`, l'objet n'a plus besoin de contenir chaque genre, l'oubli passe. On perd aussi le type précis de l'objet : `GENRE_LABELS.sff` (faute de frappe) compile et vaut `undefined`, et les clés ne sont plus connues de l'autocomplétion. `satisfies` vérifie la forme sans élargir le type.

## Étape 2 : Composants et listes

Validation (observé avec Playwright) : six cartes, pastilles colorées, « Disponible » ou « Emprunté, retour prévu le 9 décembre 2026 », aucun message dans la console.

### Expérimentations

- **E2.1** (observé) La console affiche `Each child in a list should have a unique "key" prop`, et `npm run lint` donne un avertissement `react(jsx-key): Missing "key" prop for element in iterator`. L'affichage reste correct : la key ne se voit pas, elle sert à React pour reconnaître chaque carte d'un rendu à l'autre.
- **E2.2** (observé) Avec `[]`, la page affiche « 0 » sous le titre. `[].length && …` vaut `0`, et React affiche les nombres (il n'ignore que `false`, `null` et `undefined`). Il faut écrire une vraie condition booléenne : `books.length > 0 && …`.
- **E2.3** (observé) Chaque titre se termine par « * * » : deux astérisques. En développement, `StrictMode` appelle chaque composant deux fois pour révéler les rendus impurs, et la mutation de la prop s'applique donc deux fois sur le même objet. Le linter le signale aussi : `react(immutability): This value cannot be modified`. Un composant doit être une fonction pure de ses props.
- **E2.4** (observé) TypeScript : `Property 'bookCard' does not exist on type 'JSX.IntrinsicElements'`. Une balise en minuscule est lue comme un élément HTML natif, pas comme un composant. Au module 1, en JavaScript, le navigateur créait un élément inconnu `<bookcard>` vide : rien ne s'affichait, avec seulement un avertissement dans la console.
- **E2.5** (observé) TypeScript refuse : `Property 'children' is missing in type '{ title: string; }' but required in type 'PanelProps'` ; à l'exécution, seul le titre s'affiche. C'est voulu : un panneau vide n'a pas de sens, `children: ReactNode` est donc obligatoire. Pour le rendre facultatif, il faudrait écrire `children?: ReactNode`.

### Questions

- **Q2.1** (compté dans la page) Six composants : `App`, `Panel`, `BookGrid`, `BookCard`, `GenreBadge`, `Availability`. Six instances de `BookCard` (une par livre), donc aussi six `GenreBadge` et six `Availability`. Dans le DOM, 39 éléments : `section`, `h1` et la `div` de la grille, plus 6 éléments par carte (`article`, `h2`, `div`, `span`, deux `p`). Un composant est la fonction, une instance est un usage de cette fonction à l'écran, un élément est un nœud décrit par le JSX.
- **Q2.2** `Availability` ne lit que `borrowedBy` et `dueDate` : `Pick` dit exactement de quoi il a besoin et rien de plus. On peut donc l'appeler sans livre complet, par exemple `<Availability book={{ borrowedBy: "u2", dueDate: "2026-12-09" }} />` dans un test ou un aperçu, ou avec un objet de prêt qui n'a pas de titre ni d'ISBN.
- **Q2.3** La key dit à React quelle instance correspond à quel livre d'un rendu à l'autre. L'index désigne une position, pas un livre : si la liste est filtrée ou triée, l'index 0 désigne un autre livre, et React garde le state de l'ancienne carte à cette position (on le verra en E3.3). `book.id` est stable et unique, il suit le livre partout.
- **Q2.4** Tailwind est « mobile first » : `grid` seul donne une colonne, `sm:grid-cols-2` passe à 2 colonnes à partir de 640 px de large, `lg:grid-cols-4` à 4 colonnes à partir de 1024 px. Vérifié avec Playwright : 1 colonne à 500 px, 2 à 800 px, 4 à 1100 px.
