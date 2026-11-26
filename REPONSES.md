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

## Étape 3 : State, événements, valeurs dérivées

Validation (observé avec Playwright) : « dun » ne garde que Dune (« 1 livre ») ; « sf » donne 2 livres, combinable avec le tri « Plus récents » ; « Plus d'infos » n'ouvre que sa carte (année et ISBN) avec `aria-expanded="true"`.

### Expérimentations

- **E3.1** (observé) Le clic ne fait rien : le bouton reste sur « Plus d'infos ». Deux raisons : modifier une variable locale ne demande pas à React de refaire le rendu, et même si un rendu avait lieu, la fonction repartirait de `let showDetails = false`, car une variable locale est recréée à chaque appel. Le linter le signale : `react(immutability): Cannot reassign variable after render completes`.
- **E3.2** (observé) On voit l'ancienne valeur : après avoir tapé « d », la console affiche `""`, puis `"d"` après le « u ». `onChange` demande un nouveau rendu mais ne change pas `filters` dans le rendu en cours : la prop est une photo figée de ce rendu, la nouvelle valeur n'existera qu'au rendu suivant.
- **E3.3** (observé) J'ouvre la première carte (Astérix le Gaulois), je trie par « Plus récents » : c'est maintenant Dune, la nouvelle première carte, qui est ouverte. Avec `key={index}`, React voit toujours « l'instance 0 » et lui garde son state `showDetails = true`, même si elle affiche un autre livre. Avec `key={book.id}`, l'instance suit son livre. (Le linter ne signale rien ici.)
- **E3.4** (lint observé, DevTools à faire en cours) Le linter signale `react(set-state-in-effect): Calling setState synchronously within an effect can trigger cascading renders`. Dans React DevTools, on devrait voir deux rendus par frappe au lieu d'un : un avec l'ancienne liste, puis un second après l'effet. Deux raisons de refuser : un rendu inutile, et un rendu où la liste et les filtres ne correspondent pas (un écran faux affiché un instant) ; en plus, il y a deux sources de vérité pour la même information.
- **E3.5** (observé) L'affichage initial est identique, avec un avertissement de key manquante. Sans le React Compiler, taper « du » vide la page avec `Rendered fewer hooks than expected` : appelé comme une fonction, `BookCard` met son `useState` dans le rendu de `BookGrid`, qui passe de 6 hooks à 3 quand la liste se réduit. Avec le Compiler activé (état nominal du projet), je n'ai pas eu de plantage, mais le code reste faux : on ne doit jamais appeler un composant comme une fonction.
- **E3.6** (à faire en cours, DevTools) Attendu : avec le Compiler, les composants compilés portent le badge « Memo ✨ » dans l'onglet Components ; si on commente le plugin et qu'on relance, le badge disparaît, parce que plus rien n'est mémoïsé automatiquement.

### Questions

- **Q3.1** Les filtres servent à deux composants frères : `CatalogFilters` les affiche, et la liste et le compteur s'en servent pour se calculer. Le state doit vivre dans leur plus proche parent commun, `App`. S'il était dans `CatalogFilters`, la grille ne pourrait pas les lire : on taperait dans le champ et la liste ne bougerait pas.
- **Q3.2** Ouvrir une carte ne concerne que cette carte : aucun autre composant n'a besoin de le savoir. Le garder local évite un objet `{ id: ouvert }` dans `App` et des rendus de toute la page à chaque clic. Chaque instance de `BookCard` a donc son propre `showDetails`, indépendant des autres.
- **Q3.3** La forme fonctionnelle reçoit l'état le plus récent, y compris les mises à jour déjà en file d'attente. `{ ...filters, ...changes }` utilise la valeur figée du rendu en cours : si deux changements partent dans le même événement (par exemple `onChange({ genre })` puis `onChange({ sort })`), le second repart de l'ancien `filters` et écrase le premier.
- **Q3.4** `as Genre` ne vérifie rien, il force TypeScript à nous croire : une valeur inconnue comme `"poesie"` entrerait dans le state avec le type `Genre`. Ensuite, `GENRE_LABELS["poesie"]` vaudrait `undefined` et le filtre ne correspondrait à aucun livre, sans aucune erreur. `parseGenre` vérifie vraiment la valeur et retombe sur `"tous"`.

## Étape 4 : Charger à la main

Validation (observé avec Playwright) : 30 livres affichés ; choisir « Science-fiction » envoie `GET /api/books?_sort=title&genre=sf` et affiche 6 livres ; API arrêtée, on voit « Le serveur ne répond pas (erreur 502). » (le proxy de Vite renvoie 502) et un bouton « Réessayer » ; après redémarrage de l'API, « Réessayer » recharge les 30 livres. `npm run lint` passe avec un seul avertissement, `set-state-in-effect`, attendu (voir Q4.2).

Choix : le genre étant filtré par le serveur, `App` appelle `visibleBooks` avec `genre: "tous"` pour ne garder que la recherche et le tri en local. Sinon, le filtre local masquerait les bugs de E4.3 et E4.6.

### Expérimentations

- **E4.1** (observé) Deux requêtes `GET /api/books?_sort=title` partent au chargement. En développement, `StrictMode` monte le composant, le démonte, puis le remonte, pour vérifier que l'effet sait se nettoyer : l'effet tourne donc deux fois. Ce n'est pas un bug, car en production il ne tourne qu'une fois. Le drapeau `ignore` y joue un rôle : le nettoyage du premier montage le passe à `true`, donc la première réponse est ignorée et seule la seconde met à jour le state.
- **E4.2** (observé) `TS2345: Argument of type '() => Promise<() => void>' is not assignable to parameter of type 'EffectCallback'`. Un effet doit renvoyer rien ou une fonction de nettoyage ; une fonction `async` renvoie toujours une Promise, et React ne pourrait plus récupérer le nettoyage. On écrit donc une fonction async à l'intérieur de l'effet, ou on utilise `.then`.
- **E4.3** (observé, `--jitter 2000`, sf puis bd puis essai à 150 ms d'écart) Sans `ignore`, le menu affiche « Essai », mais 3 essais sur 4 ont montré les bandes dessinées : la réponse la plus lente arrive en dernier et écrase les autres. Avec `ignore`, 3 essais sur 3 sont corrects : chaque changement de genre passe le drapeau de l'effet précédent à `true`, et seule la réponse du dernier genre est prise en compte.
- **E4.4** (observé) Avec `/bookz`, l'écran affiche « Introuvable (erreur 404). » et « Réessayer ». Sans le test `!response.ok`, le corps de l'erreur (`{}`) serait validé comme une liste de livres : l'écran afficherait « Réponse inattendue du serveur », et la console `Invalid input: expected array, received object`. On perdrait le statut 404 et on prendrait une erreur réseau pour un problème de données.
- **E4.5** (observé) L'écran affiche « Réponse inattendue du serveur » et « Réessayer » : un seul livre invalide fait refuser toute la liste. La console affiche les trois mêmes erreurs que check-db.ts (« Auteur obligatoire », « Genre inconnu », « Année obligatoire »), mais avec des positions différentes (`[0].author`, `[19].genre`, `[23].year`), parce que la liste est triée par titre et que check-db numérote dans l'ordre du fichier.
- **E4.6** (observé) Le linter signale `react-hooks(exhaustive-deps): React Hook useEffect has a missing dependency: 'genre'`. Dans l'application, changer de genre ne lance aucune requête : le menu affiche « Essai », mais les 30 livres de tous les genres restent à l'écran. L'effet ne se relance que si une valeur de son tableau de dépendances change.

### Questions

- **Q4.1** Avec trois states séparés, rien n'empêche des combinaisons absurdes, par exemple `isLoading: true` avec une `error` et des `books` en même temps, ou une erreur qui reste affichée à côté des livres d'une nouvelle réponse. L'union discriminée n'autorise qu'un état à la fois, et TypeScript ne donne accès à `books` qu'après avoir vérifié `status === "success"`.
- **Q4.2** La règle reproche de faire un `setState` synchrone directement dans le corps de l'effet : React vient de finir un rendu, et on lui en redemande un tout de suite, ce qui donne des rendus en cascade. C'est souvent le signe d'une valeur qu'on pourrait dériver pendant le rendu. Ici, c'est un compromis assumé de l'implémentation à la main (repasser en « loading » à chaque changement de genre), que TanStack Query fera disparaître à l'étape 5.
- **Q4.3** Oui : revenir sur un genre déjà vu relance la requête et réaffiche « Chargement… », car rien n'est gardé en mémoire. Pour la production, il manquerait : un cache par genre, l'annulation des requêtes (`AbortController`) plutôt que de simplement ignorer la réponse, des nouvelles tentatives automatiques en cas d'erreur réseau, le rafraîchissement des données périmées (retour sur l'onglet, reconnexion), et le partage d'une même requête entre plusieurs composants.
- **Q4.4** Parce que l'interface doit réagir différemment selon l'erreur, et pas seulement afficher un texte. La fiche d'un livre (étape 6) affiche « Ce livre n'existe pas. » quand le statut est 404 ; l'emprunt affiche un message précis pour `already_borrowed` ou `loan_limit` (409) ; le formulaire d'ajout place l'erreur `isbn_taken` sur le champ ISBN ; la connexion distingue un 401 (identifiants faux) d'une panne.

## Étape 5 : TanStack Query

Validation (observé avec Playwright) : même comportement qu'à l'étape 4 (30 livres, une requête `?genre=…` par genre). `npm run lint` ne signale plus rien. Les entrées des devtools (une par genre visité) sont à vérifier en cours.

### Expérimentations

- **E5.1** (observé) Sans le genre dans la clé, passer à « sf » puis « bd » ne lance aucune nouvelle requête : le menu affiche « bd », mais les 30 livres restent. La clé est l'identité de la donnée en cache : pour Query, c'est toujours la même entrée, déjà en cache, donc il ne rappelle pas `queryFn`. Les devtools ne montrent qu'une entrée, `["books","list"]` (à confirmer en cours). Le linter du projet ne le signale pas (le plugin ESLint de TanStack Query, lui, le ferait).
- **E5.2** (observé) L'erreur ne s'affiche qu'après environ 7,5 s : la requête est retentée 3 fois, à 1 s, 2 s puis 4 s d'intervalle (délai qui double). J'ai compté 5 requêtes en tout, dont deux tout au début, sans doute à cause du double montage de `StrictMode`. Ce comportement se règle avec l'option `retry` (nombre de tentatives, `retry: false` pour aucune) et `retryDelay`.
- **E5.3** (observé, devtools à faire en cours) Au retour sur « sf », « Chargement… » ne réapparaît pas : les 6 livres s'affichent tout de suite depuis le cache. L'onglet Réseau montre quand même une requête `genre=sf` : la donnée est périmée (`staleTime` vaut 0 par défaut), donc Query l'affiche et la recharge en arrière-plan. Dans les devtools, on devrait voir l'entrée sf passer de « stale » à « fetching », puis revenir à « stale ».
- **E5.4** (observé en simulant l'événement `visibilitychange`) Au retour sur l'onglet, une requête repart (`refetchOnWindowFocus`), sans « Chargement… » à l'écran. Avec `staleTime: 10_000`, aucune requête ne part si on revient dans les 10 secondes : la donnée est encore « fresh ».
- **E5.5** (observé) Une seule requête `books?_sort=title` part au chargement. `BookTotal` et le catalogue demandent la même clé `["books","list","tous"]` : Query fusionne les demandes simultanées en une seule requête, et les deux composants lisent la même entrée du cache.
- **E5.6** (observé, `--jitter 2000`) Le problème ne revient pas : 4 essais sur 4 affichent les essais. Chaque réponse est rangée sous sa propre clé (`sf`, `bd`, `essai`), et le composant lit toujours l'entrée de la clé courante. Une réponse en retard remplit le cache de son genre sans toucher à l'écran.

### Questions

- **Q5.1** Ils ont disparu du code : c'est TanStack Query qui s'en charge. Le drapeau `ignore` est remplacé par les clés (une réponse ne s'écrit que dans l'entrée de sa clé). L'union est fournie par `status`, `isPending`, `isError`, `isSuccess`. Le compteur `attempt` est remplacé par `refetch()`, en plus des nouvelles tentatives automatiques.
- **Q5.2** `isPending` : il n'y a encore aucune donnée pour cette clé (premier chargement). `isFetching` : une requête est en cours, qu'il y ait déjà des données ou non. Au retour sur « sf » en E5.3, `isFetching` est vrai et `isPending` est faux : on affiche le cache pendant le rechargement en arrière-plan.
- **Q5.3** `staleTime` est la durée pendant laquelle une donnée est considérée fraîche, donc non rechargée (0 par défaut). `gcTime` est la durée pendant laquelle une entrée qu'aucun composant n'utilise reste en cache avant d'être supprimée (5 minutes par défaut). Un long `staleTime` est dangereux pour la disponibilité d'un livre : on afficherait « Disponible » alors que quelqu'un vient de l'emprunter.
- **Q5.4** La clé et la fonction sont définies une seule fois, au même endroit : deux composants qui veulent la même donnée utilisent forcément la même clé, sans faute de frappe possible. `queryOptions` garde aussi le type des données (`useQuery` sait que `data` est un `Book[]`), et la même factory sert pour `prefetchQuery`, `invalidateQueries` (via `all()`) ou `setQueryData`.

## Étape 6 : React Router, une URL par écran

Validation (observé avec Playwright) : `/` redirige vers `/catalogue` (lien « Catalogue » actif, en gras et souligné) ; « Voir la fiche » de Fondation ouvre `/catalogue/12` ; `/catalogue/999` affiche « Ce livre n'existe pas. » ; `/nimportequoi` affiche « Page introuvable ».

Écart : `npm install react-router` installe aujourd'hui la v8 (8.5.3) ; l'API utilisée (`createBrowserRouter`, `RouterProvider` de `react-router/dom`) est la même qu'en v7. Ajout : le `QueryClient` ne retente plus les erreurs 4xx (`retry` dans `defaultOptions`), sinon « Ce livre n'existe pas. » n'apparaît qu'après environ 7 s de nouvelles tentatives inutiles. Les erreurs réseau et 5xx sont toujours retentées 3 fois (E5.2 inchangée).

### Expérimentations

- **E6.1** (observé) Avec `<a href>`, le clic déclenche une requête de type Document : le navigateur recharge toute la page (HTML, JS, CSS) et refait `GET /api/books?_sort=title`. Avec `Link`, aucune requête Document. Le rechargement recrée le `QueryClient` : toutes les entrées des devtools disparaissent, le cache repart de zéro (à confirmer visuellement dans les devtools en cours). Le linter signale juste l'import `Link` devenu inutile.
- **E6.2** (observé) Sur `/catalogue`, on ne voit que l'en-tête (« Médiathèque », « Catalogue »), et `<main>` est vide. `<Outlet />` est l'endroit où le layout affiche la route enfant qui correspond : sans lui, la route correspond bien, mais rien ne l'affiche.
- **E6.3** `bookId` est de type `string | undefined`. React Router ne relie pas le composant à la route qui l'affiche : rien ne garantit au typage que `BookPage` est rendu sous `catalogue/:bookId`. Et même avec ce lien, une URL reste une chaîne tapée par l'utilisateur : `/catalogue/abc` est valide pour le routeur.
- **E6.4** (observé) Après « sf », une fiche, puis « ← Retour au catalogue » : le genre est revenu à « Tous les genres ». Même chose avec le bouton précédent du navigateur. Le filtre est un state de `CatalogPage`, qui est démonté quand on ouvre une fiche : son state est perdu, et l'URL `/catalogue` ne contient pas le filtre.
- **E6.5** (observé) Non : en rouvrant la même fiche, « Chargement du livre… » ne réapparaît pas. La fiche est dans le cache de TanStack Query sous `["books","detail","10"]` ; elle s'affiche tout de suite, et Query la recharge en arrière-plan si elle est périmée.

### Questions

- **Q6.1** Deux niveaux correspondent : la route racine `path: "/"`, qui affiche `RootLayout` (en-tête, navigation et `<main>`), puis son enfant `catalogue/:bookId`, qui affiche `BookPage` à l'endroit de l'`<Outlet />`, avec `bookId = "12"`. `catalogue` ne correspond pas (le chemin est plus long), et `*` ne sert que si aucune autre route ne correspond.
- **Q6.2** Le routeur contient l'état de la navigation (emplacement, historique, données). S'il était créé dans un composant, chaque rendu en créerait un nouveau : on perdrait cet état et toute l'application serait remontée. Créé une fois au chargement du module, comme le `queryClient`, c'est un objet stable, qu'on peut aussi utiliser hors de React.
- **Q6.3** `NavLink` est un `Link` qui sait s'il correspond à l'URL courante : `className` et `style` reçoivent `isActive`, ce qui sert à mettre en valeur le lien actif d'un menu. `Link` est un lien que l'utilisateur clique (un vrai `<a>`, accessible, qu'on peut ouvrir dans un nouvel onglet) ; `useNavigate` renvoie une fonction pour naviguer depuis le code, par exemple après l'envoi d'un formulaire ou une connexion réussie.
- **Q6.4** `replace` remplace l'entrée `/` de l'historique par `/catalogue`, au lieu d'en ajouter une. Sans lui, l'historique contiendrait `/` puis `/catalogue` : le bouton précédent ramènerait sur `/`, qui redirigerait aussitôt vers `/catalogue`, et l'utilisateur resterait bloqué sans pouvoir revenir en arrière.

## Étape 7 : L'URL est un état, la pagination par le serveur

Validation (observé avec Playwright) : `/catalogue?genre=sf&sort=-year` affiche « 6 livres », de Neuromancien (1984) à La Machine à explorer le temps (1895), sans pagination. `/catalogue` affiche « 30 livres » et « Page 1 sur 4 » ; « Suivante » donne `?page=2`. Choisir « Science-fiction » donne `?genre=sf` (la page revient à 1, donc disparaît de l'URL), et remettre le tri par titre retire `sort`. Le bouton précédent rejoue chaque état, filtres compris.

Choix : le champ « Titre » affiche la saisie brute (`params.get("q")`), et non `search.q`. Le schéma fait un `trim()` : avec `search.q`, l'espace tapé après « la » disparaîtrait aussitôt et on ne pourrait pas chercher « la ma ». La requête, elle, utilise bien la valeur validée.

### Expérimentations

- **E7.1** (observé) L'URL `/catalogue?genre=sf`, rechargée à froid, rouvre le catalogue filtré. E6.4 : le bouton précédent depuis une fiche ramène `?genre=sf` avec le bon filtre, le défaut est corrigé. Mais le lien « ← Retour au catalogue » pointe toujours vers `/catalogue` et perd le filtre.
- **E7.2** (observé) Avec `genre=poesie&page=-3&sort=prix`, chaque valeur invalide prend sa valeur par défaut : tous les genres, tri par titre, « Page 1 sur 4 ». L'URL n'est pas réécrite. Sans le `.catch` de `genre`, la page reste blanche, sans aucun composant : c'est `DEFAULT_PARAMS = CatalogSearchSchema.parse({})` qui lève une `ZodError` au chargement du module, avant même le premier rendu. Avec `.default("tous")` à la place, l'erreur a lieu au rendu de `CatalogPage` et c'est `RouteError` (l'`errorElement`) qui affiche la liste des problèmes Zod.
- **E7.3** (observé) Avec `replace: true`, après avoir tapé « fond », un seul précédent revient à `/catalogue`, avant la recherche. Avec `replace: false`, chaque lettre est une entrée d'historique (`q=fon`, puis `q=fo`…). Je préfère `replace: true` : l'utilisateur pense « une recherche », pas « quatre lettres », et le bouton précédent doit annuler une action, pas une frappe.
- **E7.4** (observé, `--delay 800`) Avec `keepPreviousData`, après « Suivante », la grille garde les 8 livres de la page 1 à demi-transparents (opacité 0,5), puis la page 2 les remplace : pas de saut. Sans, la grille et la pagination disparaissent au profit de « Chargement… », puis reviennent : la page saute, et le bouton « Suivante » se dérobe sous la souris.
- **E7.5** (observé) Avec la clé `[...all(), "list"]`, choisir « Science-fiction » met l'URL et le select à jour, mais aucune requête ne part : la grille montre toujours les 30 livres, « Page 1 sur 4 ». La page, le tri et la recherche sont aussi ignorés. C'est plus grave qu'à l'étape 5 : là-bas, recherche et tri restaient appliqués côté client, seul le genre était faux. Ici le serveur fait tout, donc l'écran contredit l'URL, et en silence.
- **E7.6** (observé) Taper « fondation » lettre par lettre envoie 9 requêtes (`title:contains=f`, `fo`… `fondation`). Seule la dernière est utile ; les intermédiaires chargent le serveur et remplissent le cache pour rien.

### Questions

- **Q7.1** L'URL ne vient pas que de l'application : l'utilisateur peut la taper, la modifier, la recevoir dans un lien ancien ou abîmé, ou dans un favori d'une version précédente. Pour le code, c'est une entrée externe comme une réponse d'API. Avec Zod, le reste du code reçoit un `CatalogSearch` typé et sûr ; avec `.catch`, une URL fausse donne un catalogue par défaut au lieu d'un plantage.
- **Q7.2** La page 3 d'une liste n'a plus de sens quand la liste change : avec un filtre plus étroit, elle n'existe peut-être plus (6 livres de science-fiction tiennent sur une page), et on afficherait une page vide. Même quand elle existe, l'utilisateur veut voir le début des nouveaux résultats.
- **Q7.3** Côté client, une fois la liste chargée, filtrer et trier est instantané, marche hors ligne et ne coûte aucune requête. Côté serveur, on ne transfère que la page affichée, quel que soit le nombre de livres. Le client suffit tant que toute la liste se charge vite : quelques centaines, voire un ou deux milliers de livres légers. Au-delà (des milliers, ou des fiches lourdes), le téléchargement initial et la mémoire deviennent le problème.
- **Q7.4** Chaque frappe change la clé de la requête, donc crée une nouvelle requête sans données. `useSuspenseQuery` suspendrait alors le composant : le `Suspense` le plus proche remplacerait tout le catalogue, champ de saisie compris, par son fallback. L'écran clignoterait à chaque lettre, et le champ, démonté, perdrait le focus. `placeholderData` ne s'applique pas à `useSuspenseQuery` (une transition serait nécessaire).

## Étape 8 : Ranger par feature

Validation (observé avec Playwright) : même comportement qu'à l'étape 7 (`?genre=sf&sort=-year` donne « 6 livres » en commençant par Neuromancien, `/catalogue` donne « Page 1 sur 4 », une fiche s'ouvre, une adresse inconnue affiche « Page introuvable »). `npm run lint`, `npm run typecheck` et `npm run build` passent.

Rangement : `domain/book.ts` devient `features/books/api/schemas.ts`, et `SORTS` (l'ancien `domain/filters.ts`) rejoint `features/books/search.ts`, le seul fichier qui l'utilise. `scripts/check-db.ts` importe désormais `../src/features/books/api/schemas.ts`. `NotFound` reste provisoirement dans `app/` (il disparaît à l'étape 9).

Écart sur `.oxlintrc.json` : avec oxlint 1.95, le motif `@/features/*/*` du sujet ne bloque **pas** `@/features/books/api/queries` (trois segments après `@/features`) : `*` ne traverse pas les `/`, et oxlint ne fait pas comme ESLint, qui bloque aussi tout ce qui est « sous » un chemin bloqué. Même trou côté `shared/` avec `@/features/*`. J'ai donc écrit `@/features/*/**` (features) et `@/features/**`, `@/app/**` (shared) : le message et l'intention sont ceux du sujet, mais la règle mord vraiment.

### Expérimentations

- **E8.1** (observé) `error eslint(no-restricted-imports): '@/features/books' import is restricted from being used by a pattern. help: shared/ ne dépend d'aucune feature`. Le linter refuse que la boîte à outils commune dépende d'une fonctionnalité.
- **E8.2** (observé) Avec la règle du sujet telle quelle, aucun message : c'est le trou décrit plus haut. Avec `@/features/*/**`, le linter répond `'@/features/books/api/queries' import is restricted … help: Importer une autre feature par son index.ts`. Corrigé en `import { bookQueries } from "@/features/books"`, le linter ne dit plus rien ; fichier supprimé ensuite.
- **E8.3** (observé) Refusé, avec le même message que E8.2 : la règle ne sait pas que l'import vient de la même feature, elle voit un chemin profond par l'alias. C'est voulu : dans une feature, les chemins relatifs disent « c'est chez moi », et un import profond par l'alias n'est permis à personne. Résultat : toute la feature peut être déplacée ou renommée sans toucher ses imports internes: un import profond par l'alias est toujours une erreur, sans exception à gérer.

### Questions

- **Q8.1** Le découpage par feature range ensemble ce qui change ensemble : pour modifier les emprunts, tout est dans `features/loans/`, au lieu d'être éparpillé entre `components/`, `hooks/` et `api/`. Pour supprimer une fonctionnalité entière, on supprime un dossier, et le compilateur montre les quelques endroits qui l'importaient par son `index.ts`. Avec un rangement par type de fichier, il faudrait chercher dans chaque dossier ce qui appartient à la fonctionnalité, et on oublie toujours un hook ou un type.
- **Q8.2** `shared/` est la base sur laquelle tout repose : s'il dépendait d'une feature, la flèche irait dans les deux sens (books utilise shared, shared utilise books), et on ne pourrait plus réutiliser ni tester `shared/` seul. Il deviendrait un fourre-tout qui dépend de tout, et chaque changement d'une feature pourrait casser l'interface commune. Les dépendances doivent aller dans un seul sens : app → features → shared.
- **Q8.3** Le linter : depuis l'extérieur, la seule porte d'entrée est `features/books/index.ts` (les imports profonds `@/features/books/…` sont refusés). Tant que `index.ts` exporte les mêmes noms avec les mêmes types, on peut renommer, découper ou réécrire `api/books.ts` : personne d'autre ne l'importe, et TypeScript vérifie que l'API publique est toujours respectée.

## Étape 9 : Charger avec la navigation, Suspense et erreurs

Validation (observé avec Playwright) : une fiche s'ouvre sans « Chargement du livre… » ; `/catalogue/999` affiche, sous l'en-tête, « Page introuvable » et « Ce livre n'existe pas. » ; `/xyz` affiche « Cette adresse ne mène nulle part. ». Console propre.

Ajouts et écarts :
- `staleTime: 10_000` dans le `QueryClient` (le réglage essayé en E5.4). Sans lui, cliquer sur « Voir la fiche » donne aussi le focus au lien : `onFocus` relance `prefetchQuery`, la donnée du survol (300 ms plus tôt) est déjà périmée avec `staleTime: 0`, et une seconde requête part. E9.2 suppose ce réglage.
- La barre de chargement est en `bg-sky-700` : `bg-primary` n'existe qu'avec les variables de shadcn (étape 13), où elle passera en `bg-primary`.
- `hydrateFallbackElement` sur la route sans path et `element: null` sur la route `*` : ils suppriment deux avertissements de React Router (« No HydrateFallback element provided », « Matched leaf route … does not have an element »).
- Défaut corrigé : « ← Retour au catalogue » garde les filtres. Le lien de la carte emporte `location.search` dans l'état de navigation (`state`), et la fiche le relit avec Zod (`features/books/catalog-link.ts`) : l'historique est une donnée externe comme l'URL. Observé : depuis `?genre=sf`, le retour ramène `/catalogue?genre=sf` ; une fiche ouverte directement revient à `/catalogue`.

### Expérimentations

- **E9.1** (observé, `--delay 1500`, onglet Réseau à faire en cours) Le catalogue reste affiché pendant l'attente, avec la barre fine en haut (opacité 1) et l'URL encore sur `/catalogue` ; la fiche apparaît d'un coup environ 1,6 s plus tard. La requête `GET /books/4` part dès le clic (30 ms après). À l'étape 6, l'URL changeait tout de suite, la page affichait « Chargement du livre… », et la requête ne partait qu'au montage de `BookPage`, donc après le rendu.
- **E9.2** (observé) Le survol envoie `GET /books/10`. Un clic dans la seconde qui suit n'en envoie aucune autre : la donnée est en cache et encore fraîche. Revenu au catalogue, 20 s plus tard, la même fiche se rouvre tout de suite mais une nouvelle requête `GET /books/10` part en arrière-plan. C'est `staleTime: 10_000` : moins de 10 s, la donnée est fraîche ; au-delà, elle est périmée, affichée quand même et rechargée.
- **E9.3** (observé) Avec `throw new Error("boom")`, l'en-tête reste et « boom » s'affiche à la place de la page : l'erreur est attrapée par l'`errorElement` de la route sans path, qui s'affiche dans l'`<Outlet />` du layout. Sans cet `errorElement`, l'erreur remonte à celui de la route racine : tout l'écran est remplacé par « boom », l'en-tête et la navigation disparaissent, l'utilisateur n'a plus de menu pour repartir.
- **E9.4** (observé, `--delay 1500`) Oui, la page fonctionne : `useSuspenseQuery` lance lui-même la requête et suspend. Comme React Router navigue dans une transition, le catalogue reste affiché sans aucun signe de chargement (pas de barre : `useNavigation` est déjà revenu à `idle`) ; à l'ouverture directe d'une fiche, c'est le `<Suspense>` du layout qui affiche « Chargement… ». On a perdu : le départ de la requête dès le clic (elle attend le rendu), la barre de progression, et la vraie 404 de route (`/catalogue/999` affiche l'`ErrorView` générique « Introuvable (erreur 404). » au lieu de « Page introuvable »).

### Questions

- **Q9.1** Avec `useEffect` : après le premier rendu du composant, une fois l'écran peint ; et si un composant parent charge aussi ses données, c'est une cascade. Avec `useQuery` : pendant le rendu du composant (au montage de l'observateur), un peu plus tôt mais toujours après la navigation et le rendu. Avec un loader : dès le clic, avant même de rendre la nouvelle page ; avec le préchargement au survol, avant le clic.
- **Q9.2** Le cache de TanStack Query est partagé : la même entrée `["books","detail","12"]` est lue par la fiche et invalidée par les mutations. Quand on emprunte un livre (étape 11), `invalidateQueries` recharge la fiche et la carte du catalogue, et la page affiche la nouvelle disponibilité sans renavigation. Avec `useLoaderData`, la donnée serait figée jusqu'à la prochaine navigation (ou une `revalidate` manuelle), sans cache entre pages, sans `staleTime` ni rechargement au retour sur l'onglet, et on chargerait deux fois le même livre si la carte et la fiche le demandent.
- **Q9.3** `data` est de type `Book`, pas `Book | undefined`. `useSuspenseQuery` ne rend jamais le composant sans donnée : tant qu'elle manque, il suspend (le `<Suspense>` le plus proche affiche son fallback) ; en cas d'erreur, il la lève vers l'`errorElement`. Le composant n'est donc rendu que dans le cas « succès », et le type le dit.
- **Q9.4** Le catalogue change de clé à chaque frappe et à chaque filtre : avec `useSuspenseQuery`, toute la page (champ de saisie compris) serait remplacée par le fallback à chaque lettre (voir Q7.4). `useQuery` + `keepPreviousData` garde l'ancienne liste à demi-transparente. La fiche, elle, a une seule donnée par URL, chargée par le loader avant d'afficher la page : il n'y a pas d'état intermédiaire à montrer, et le type sans `undefined` simplifie le composant.
