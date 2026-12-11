# TP final « Médiathèque » : réponses

Lien du repo : https://github.com/Samuel-DD07/mediatheque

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

## Étape 10 : L'état global, la session et le thème

Validation (observé avec Playwright) : `/emprunts` déconnecté renvoie vers `/login?redirect=%2Femprunts` ; après connexion de Léa, retour sur `/emprunts`, et l'en-tête affiche « Mes emprunts », « Léa Martin », « Se déconnecter ». Après rechargement, la session et le thème sombre sont toujours là (`mediatheque-auth` et `mediatheque-theme` dans le localStorage). Se déconnecter sur `/emprunts` renvoie aussitôt vers la connexion.

Choix :
- `safeRedirect` est un petit schéma Zod (`refine` + `.catch("/catalogue")`), dans `features/auth/redirect.ts`. Il refuse aussi `/\exemple.com`, que les navigateurs lisent comme `//exemple.com`.
- Le store du thème valide lui aussi son localStorage (même `merge` que la session) : même frontière, même règle.
- Un échec autre que 401 (serveur arrêté…) affiche « La connexion a échoué, réessayez. ».
- Le bouton de thème est une icône SVG (lune / soleil) avec un `aria-label` (« Passer au thème sombre »).
- Avant shadcn, le mode sombre se limite au fond et au texte de la page (`html.dark` dans `index.css`).

### Expérimentations

- **E10.1** (observé) Connecté, `/emprunts` affiche « Maximum update depth exceeded » à la place de la page, et la console dit `The result of getSnapshot should be cached to avoid an infinite loop`, puis « The above error occurred in the <RequireAuth> component ». Le sélecteur renvoie un **nouvel objet** à chaque appel : Zustand compare avec `Object.is`, croit que l'état a changé, redemande un rendu, qui recrée un objet… à l'infini. `useShallow((s) => ({ user: s.user }))` compare le contenu de l'objet, clé par clé : même `user`, donc même résultat, plus de boucle. Le plus simple reste de sélectionner directement `s.user`.
- **E10.2** (contenu observé, manipulation à faire en cours) `mediatheque-auth` contient `{"state":{"user":{"id":"u2","email":"lea@mediatheque.fr","name":"Léa Martin","role":"member"}},"version":0}`. Avec `"admin"` à la place de `"member"` et un rechargement, Léa reste connectée et le store la croit administratrice (vérifié : la valeur passe la validation, puisque `admin` est un rôle valide). À l'étape 12, elle verrait le lien « Administration » et la page `/admin`. Pour que ça ne serve à rien, l'API doit vérifier elle-même les droits à chaque requête, à partir d'une session qu'elle a émise (cookie ou jeton signé), et jamais d'un rôle envoyé par le client : `POST /books` devrait répondre 403 pour Léa. Le contrôle côté client n'est qu'un confort d'affichage.
- **E10.3** (observé) Avec `"superadmin"`, la session disparaît au rechargement : l'en-tête affiche « Se connecter ». C'est `merge` qui en est responsable : `PersistedAuthSchema.safeParse(persisted)` échoue (`role` n'est ni `member` ni `admin`), donc on garde l'état initial (`user: null`). La valeur invalide reste dans le localStorage jusqu'à la prochaine écriture, mais elle n'entre jamais dans l'application.
- **E10.4** (observé) Le champ e-mail est vidé après l'échec. Avec les Actions React 19, quand l'action d'un `<form action={…}>` se termine, React réinitialise le formulaire (comme un `reset()` natif) : les champs non contrôlés reviennent à leur `defaultValue`. `defaultValue={state.email}` fait revenir l'e-mail que l'action a renvoyé dans l'état.
- **E10.5** (contrôle observé, version cassée à faire en cours) Avec `useFormStatus` dans `SubmitButton`, le bouton affiche « Connexion… » et est désactivé pendant les 2 s (`--delay 2000`). Déplacé dans `LoginPage`, il ne l'affiche jamais : `useFormStatus` lit l'état du `<form>` **parent** du composant qui l'appelle ; `LoginPage` rend le formulaire mais n'est pas dedans, donc `pending` reste `false`.
- **E10.6** (observé) Avec `?redirect=https://example.com` (et aussi `//example.com`), on arrive sur `/catalogue`. Le test évite la redirection ouverte : un attaquant enverrait un vrai lien de notre site qui, après une vraie connexion, renvoie vers son faux site (« session expirée, retapez votre mot de passe »). La victime a vu notre adresse au départ et fait confiance à la suite.

### Questions

- **Q10.1** C'est de l'état client global : il ne vient pas d'une requête à mettre en cache (ce n'est pas de l'état serveur), et il sert dans tout l'arbre (en-tête, routes protégées, pages). Un Context ferait re-rendre tous ses consommateurs à chaque changement de valeur, il faudrait un Provider, et la persistance serait à écrire à la main. Zustand permet à chaque composant de ne s'abonner qu'à la partie qu'il lit (sélecteur), n'a pas besoin de Provider, se lit aussi hors de React (dans un loader ou un test), et `persist` gère le localStorage.
- **Q10.2** Le localStorage est une donnée externe : l'utilisateur peut le modifier dans les DevTools (E10.2, E10.3), une extension ou un script injecté (XSS) aussi, et surtout une ancienne version de l'application a pu y écrire une forme différente. Sans validation, un objet mal formé ferait planter l'application à chaque démarrage, et l'utilisateur ne pourrait même pas s'en sortir en se déconnectant. Avec Zod, une valeur invalide est simplement ignorée.
- **Q10.3** Dans un cookie `httpOnly` (avec `Secure` et `SameSite`). Le JavaScript de la page ne peut pas le lire : une faille XSS ne permet pas de voler le jeton et de l'utiliser ailleurs. En localStorage, n'importe quel script de la page peut le lire et l'envoyer à un attaquant. Le prix du cookie : se protéger du CSRF (`SameSite`, jeton anti-CSRF).
- **Q10.4** Le formulaire de connexion est minuscule : deux champs, aucune règle de validation propre, une seule erreur qui vient du serveur. Les Actions React 19 suffisent : l'état d'envoi (`useFormStatus`), le résultat (`useActionState`), et le formulaire marche avec de simples `name`, sans bibliothèque. React Hook Form vaut le coup quand il y a beaucoup de champs, une validation par champ avec un schéma, et des erreurs à placer sur chaque champ (étape 12).
- **Q10.5** Oui : ici l'effet synchronise React avec un système extérieur, la classe `dark` de `<html>`, que React ne gère pas (il ne rend que dans `#root`). C'est exactement le rôle d'un effet. En E3.4, l'effet recopiait une valeur calculable dans un autre state : rien d'extérieur, juste un rendu en trop et deux sources de vérité ; il fallait calculer pendant le rendu.

## Étape 11 : Emprunter et rendre, les mutations

Validation (observé avec Playwright) : Tom emprunte « Fondation » ; la fiche affiche « Vous avez emprunté ce livre : à rendre dans 21 jours. », le compteur de l'en-tête passe de 2 à 3 et le livre apparaît dans « Mes emprunts ». « Rendre » le retire tout de suite et le compteur redescend. Léa, au 4e emprunt, voit « Vous avez déjà 3 emprunts : rendez un livre d'abord. ». Un retard s'affiche en rouge : « En retard : il y a 6 jours (20 novembre 2026) ».

Choix et écarts :
- `useBorrowBook` invalide dans `onSettled` et non `onSuccess` (écart à la consigne 2, justifié par E11.2) : après un 409, la fiche est fausse et doit être rechargée elle aussi.
- `onSettled` de `useReturnBook` lance l'invalidation **sans renvoyer sa promesse**. Surprise trouvée en testant : si la promesse est renvoyée, TanStack attend la fin du rechargement avant de déclarer la mutation finie. API arrêtée, ce rechargement échoue et réessaie 3 fois (environ 7 s) ; le message « Le retour a échoué » n'arrivait qu'à ce moment-là. Sans `return`, il s'affiche en moins de 70 ms (observé).
- Le compteur de l'en-tête et « Mes emprunts » lisent la **même** entrée du cache : le retour optimiste met à jour les deux d'un coup.
- Autres erreurs d'emprunt : « L'emprunt a échoué, réessayez. ».

### Expérimentations

- **E11.1** (observé) Sans `onSuccess`, après le clic la fiche dit encore « Disponible » avec le bouton « Emprunter », et l'en-tête affiche toujours 2 emprunts. Rien n'a changé 11,5 s plus tard : le cache ne sait pas que le serveur a bougé. Ça reste faux jusqu'à un rechargement déclenché par autre chose : en revenant sur l'onglet (focus, une fois les 10 s de `staleTime` passées), la fiche passe à « Vous avez emprunté ce livre » et le compteur à 3. Sans ça, l'erreur dure tant que l'utilisateur reste sur la page.
- **E11.2** (observé) Le message « Quelqu'un vient d'emprunter ce livre. » apparaît, mais avec `onSuccess` la fiche dit encore « Disponible » avec le bouton « Emprunter » : elle contredit le message. Avec `onSettled`, la fiche est rechargée même après l'échec et affiche « Emprunté, retour prévu le 31 décembre 2026 ». Un échec est aussi une information sur le serveur : il faut se resynchroniser dans les deux cas.
- **E11.3** (observé) Avec `--delay 2000`, le livre disparaît en moins de 50 ms après le clic, sans attendre les 2 s du serveur : c'est la mise à jour optimiste. API arrêtée : le livre disparaît, puis revient presque aussitôt (le proxy répond 502 tout de suite), et « Le retour a échoué : le livre est revenu dans la liste. » s'affiche. Avec un vrai réseau lent, on verrait le livre partir puis revenir.
- **E11.4** (observé) Sans `onError`, API arrêtée, le livre ne revient pas : il reste absent de la liste et le compteur passe à 1, alors que le serveur n'a rien changé. `onSettled` ne suffit pas : il demande un rechargement, mais ce rechargement échoue lui aussi (serveur arrêté), et TanStack garde alors les dernières données du cache, c'est-à-dire la liste optimiste fausse. Seule la photo prise dans `onMutate` permet de revenir en arrière sans le serveur.
- **E11.5** (observé) Avec `splice`, le retour arrière ne marche plus : API arrêtée, le message dit « le livre est revenu dans la liste » mais la liste n'a toujours qu'un livre, et l'en-tête affiche encore « 2 emprunts » : l'écran se contredit. `splice` a modifié le tableau d'origine, qui est aussi la photo `previous` : remettre la photo, c'est remettre le tableau déjà amputé. C'est le principe d'immuabilité du module 1 : on ne modifie pas un état, on en crée une nouvelle version (`filter` renvoie un nouveau tableau). En plus, React (et le React Compiler) compare les références : un tableau modifié sur place peut ne pas déclencher de nouveau rendu, d'où le compteur resté à 2.
- **E11.6** (observé en partie) Sans `disabled`, avec `--delay 1000`, un double-clic envoie **2 PATCH**. Le premier réussit, le second reçoit un 409 `already_borrowed` (visible dans la console). Le sujet attend le message « Quelqu'un vient d'emprunter ce livre. » alors que c'est nous qui l'avons emprunté. Dans notre code, la fiche passe dans la branche « Vous avez emprunté ce livre », qui n'affiche pas l'erreur : le message trompeur n'apparaît pas à l'écran. Le second PATCH part quand même, et c'est ce qu'il faut empêcher : `disabled` pendant la mutation.

### Questions

- **Q11.1** Le nombre d'emprunts est une donnée du serveur : c'est lui qui fait foi, et elle peut changer sans nous (retour au guichet, autre onglet). La ranger dans Zustand en ferait une copie qu'il faudrait tenir à jour à la main après chaque mutation, avec le risque qu'elle diverge. Le cache de TanStack Query est déjà cette copie, avec l'invalidation et le rechargement en plus. Zustand garde l'état du client : qui est connecté, le thème.
- **Q11.2** Toutes les entrées dont la clé **commence par** `["books"]` : les pages du catalogue (`["books","list",…]`), chaque fiche (`["books","detail",id]`) et les emprunts (`["books","borrowedBy",userId]`). Elles sont toutes marquées périmées, mais seules les requêtes **actives** (utilisées par un composant affiché) sont rechargées tout de suite ; les autres le seront quand un composant en aura de nouveau besoin.
- **Q11.3** Rendre un livre réussit presque toujours : c'est mon livre, rien ne peut m'en empêcher, et si ça échoue, revenir en arrière est simple et compréhensible. L'emprunt, lui, échoue pour des raisons normales (quelqu'un l'a pris, limite de 3) : afficher « emprunté » puis le retirer serait une fausse promesse, et l'utilisateur pourrait partir en croyant avoir le livre. On n'est optimiste que quand on est presque sûr du résultat.
- **Q11.4** `cancelQueries` arrête un chargement de la liste déjà en cours, par exemple celui lancé par un emprunt précédent ou par le focus. Sans lui, ce chargement, parti **avant** le retour, arriverait **après** notre mise à jour optimiste et l'écraserait avec l'ancienne liste : le livre réapparaîtrait, puis disparaîtrait de nouveau au rechargement suivant. L'écran clignoterait et mentirait pendant ce temps.
- **Q11.5** Le serveur dit **ce qui** s'est passé, le client choisit **comment** le dire. On peut adapter le texte à l'écran (la fiche, la liste), le traduire, le changer sans toucher l'API, et réagir au code dans le programme (désactiver le bouton pour `loan_limit`) sans comparer des phrases. Le code est un contrat stable ; une phrase changerait et casserait le client.

## Étape 12 : Le formulaire d'administration

Validation (observé avec Playwright) : connecté en admin, le lien « Administration » apparaît dans l'en-tête. Ajouter « Les Fourmis », Bernard Werber, 9782253063339, 1991 ouvre sa fiche (`/catalogue/qSUqHl3Nf9s`, « Disponible »). Un formulaire vide affiche « Titre obligatoire », « Auteur obligatoire », « L'ISBN compte 13 chiffres », « Année obligatoire ». Léa ne voit pas le lien, et `/admin` la renvoie sur `/catalogue`.

Choix :
- Le bouton affiche « Enregistrement… » pendant l'envoi (en plus d'être désactivé), comme « Connexion… » et « Emprunt… ».
- Le `<select>` « Genre » est écrit à la main (avec `useId` pour relier le label) : `Field` ne gère que des `<input>`.
- `register(...)` se passe à `Field` par décomposition : React 19 transmet le `ref` comme une prop ordinaire, React Hook Form peut donc lire le champ sans `forwardRef`.

### Expérimentations

- **E12.1** (observé) Sans `valueAsNumber`, avec l'année 1991, on lit « Année obligatoire » et aucun POST ne part. Un `<input>` donne toujours une **chaîne** (`"1991"`), même en `type="number"`, et `z.number()` refuse une chaîne avec le message de type, « Année obligatoire ». C'est le même piège qu'en E1.4, où le livre n°2 avait `"year": "1857"` : une année présente mais du mauvais type. `valueAsNumber` convertit la saisie en nombre avant la validation (un champ vide donne `NaN`, refusé lui aussi).
- **E12.2** (observé) Avec l'ISBN d'un livre existant (9782526018158) : « Cet ISBN est déjà au catalogue ». Un POST est parti, le **serveur** a répondu 409 `isbn_taken`, et le client a placé le message sous le champ avec `setError`. Avec 9782253063338 : « Clé de contrôle invalide », et aucun POST ne part : c'est le **client** (le `refine` du schéma Zod) qui refuse avant tout envoi.
- **E12.3** (observé) Avec `mutate` et `--delay 2000`, 150 ms après le clic le bouton dit encore « Ajouter le livre » et n'est pas désactivé : `mutate` ne renvoie pas de promesse, donc `onSubmit` se termine tout de suite et `isSubmitting` repasse à faux. Un deuxième clic envoie un **deuxième POST** (2 POST observés). Ici le second est refusé (409, ISBN déjà pris par le premier), mais pour un formulaire sans champ unique on créerait un doublon. Autre perte : l'erreur n'arrive plus dans le `catch`, donc plus de `setError` ni de message. Avec `mutateAsync` (code rendu), le bouton est désactivé et un deuxième clic est impossible : 1 seul POST.
- **E12.4** (à faire en cours, avec React DevTools) Ce qu'on doit voir : dans le formulaire, une frappe dans « Titre » ne fait **rien** se rendre (ou presque) ; dans la recherche du catalogue, chaque frappe rend la page du catalogue, ses filtres et la liste. React Hook Form laisse les champs **non contrôlés** : la valeur vit dans le DOM et RHF la lit au moment de l'envoi, React n'a pas à refaire le rendu. La recherche, elle, est un champ **contrôlé** par l'URL : chaque frappe change `?q=`, donc l'état lu par `CatalogPage`, qui se rend de nouveau.
- **E12.5** (observé via les requêtes, onglet Réseau à faire en cours) Pour l'admin, au premier passage sur `/admin`, le navigateur télécharge un fichier à part pour `AdminPage` (en développement `AdminPage.tsx` ; dans le build, `dist/assets/AdminPage-….js`, 41 kB, qui contient aussi React Hook Form). Pour Léa, aucun fichier `AdminPage` n'est demandé : `RequireAuth` la redirige avant que `<AdminPage />` soit rendu, et c'est ce rendu qui déclenche l'`import()`.
- **E12.6** (observé) Un clic sur le label « Titre » met le focus dans le champ Titre (`htmlFor` relie le label à l'`id`). Après une erreur, le champ porte `aria-invalid="true"` et `aria-describedby="_r_3_-error"`, l'`id` du message. Le premier dit aux lecteurs d'écran que la saisie est refusée, le second leur fait lire le message d'erreur avec le champ. Sans eux, une personne aveugle entend « Titre, zone de texte » et ne sait pas pourquoi le formulaire ne part pas.

### Questions

- **Q12.1** Un seul : `schemas.ts`, en changeant `.min(1450, …)` en `.min(1500, …)`. Le type `BookInput` est déduit du schéma, le formulaire le reçoit par `zodResolver`, et les réponses de l'API sont validées avec `BookSchema`, qui l'étend. (Côté serveur, il faudrait aussi changer sa propre règle : `server.mjs` n'importe pas ce schéma.)
- **Q12.2** Le client est chez l'utilisateur : n'importe qui peut envoyer un POST avec `fetch` ou `curl` sans passer par le formulaire, ou modifier le code dans le navigateur. La validation client est un confort (réponse immédiate, pas d'aller-retour), la validation serveur est la vraie protection. L'unicité dépend de **toutes** les données, que seul le serveur a : le client ne connaît que les livres qu'il a chargés, et deux admins peuvent saisir le même ISBN au même moment ; seul le serveur voit les deux demandes et peut refuser la seconde.
- **Q12.3** La connexion a deux champs, aucune règle à afficher champ par champ et une seule erreur possible (« identifiants incorrects ») : les Actions React 19 (`useActionState`, `useFormStatus`) suffisent, sans bibliothèque. L'ajout de livre a cinq champs, des règles par champ (longueur, clé ISBN, bornes de l'année), une conversion en nombre et des erreurs du serveur à placer sur un champ précis (`isbn_taken`) : React Hook Form apporte justement le branchement au schéma Zod, les erreurs par champ, `setError` et `isSubmitting`. Le coût (41 kB) n'est payé que par l'admin, grâce au chargement à la demande.

## Étape 13 : Style et composants, Tailwind et shadcn/ui

Validation (observé avec Playwright et captures d'écran) : « Nouveau livre » ouvre une modale titrée « Nouveau livre », Échap la ferme, et la création d'un livre ferme la modale puis ouvre la fiche. En thème sombre, la modale a un fond sombre (`oklch(0.205 0 0)`) et le bouton principal passe en clair sur foncé : les composants shadcn suivent la classe `.dark`.

Choix et écarts :
- La version actuelle de shadcn n'installe plus `clsx` + `tailwind-merge` mais le paquet `cn` (d'où le `import { cn } from "cn"` du sujet) ; `src/shared/lib/utils.ts` le réexporte, et le code de l'application importe `cn` depuis `@/shared/lib/utils`.
- Le bouton « Nouveau livre » est enveloppé dans `DialogTrigger asChild`, la modale restant contrôlée (`open`, `onOpenChange`). Sans le Trigger, le focus partait sur la page à la fermeture au lieu de revenir sur le bouton (observé, voir E13.2).
- Les textes anglais du composant copié (« Close ») sont traduits en « Fermer » : c'est notre code.
- Couleurs fixes remplacées par les variables du thème pour que le mode sombre suive : liens en `text-primary`, erreurs en `text-destructive`, compteur et barre de chargement en `bg-primary`. « Disponible » garde son vert, éclairci en sombre (`dark:text-emerald-400`).
- Variantes : `outline` pour Réessayer, la pagination et « Rendre » ; `ghost` pour le thème et la déconnexion ; `link` pour « Plus d'infos ».
- Le build signale maintenant un fichier principal de 500,5 kB (seuil d'alerte de Vite : 500 kB). Ce n'est pas une erreur ; voir « points faibles ».

### Expérimentations

- **E13.1** (observé) Le contenu de la modale n'est pas dans `#root` : il est rendu directement sous `<body>`, par un portail. Pourtant `BookForm` y trouve le `QueryClient` : un portail déplace le DOM, pas l'arbre React. Pour React, la modale reste un enfant d'`AdminPage`, donc sous `QueryClientProvider` ; le contexte suit l'arbre des composants, pas le placement dans la page.
- **E13.2** (observé) À l'ouverture, le focus est dans le premier champ. Tab parcourt Auteur, ISBN, Année, Genre, « Ajouter le livre », la croix « Fermer », puis revient à Titre : le focus est **piégé** dans la modale et ne va jamais dans la page derrière. Avec Échap, le focus revient sur le bouton « Nouveau livre ». Surprise : avec un simple `onClick` qui ouvrait la modale, le focus revenait sur la page entière (`body`). Radix rend le focus au **Trigger** qu'il connaît ; sans `DialogTrigger`, il n'en connaît pas.
- **E13.3** (observé en DOM pur, la version JSX est à faire en cours) Un `position: fixed; inset: 0` placé dans un parent qui a un `transform` ne couvre que ce parent : 1100 × 80 px au lieu de l'écran. Le `transform` fait du parent le nouveau repère des éléments `fixed`, et `overflow: hidden` coupe le reste. Déplacé dans `body` (ce que fait `createPortal`), le même élément couvre tout l'écran : 1100 × 760 px. C'est la raison d'être des portails : une modale ne doit pas dépendre des styles de ses ancêtres.
- **E13.4** (observé) `cn("px-2 text-sm", "px-4")` donne `"text-sm px-4"` : `cn` sait que `px-2` et `px-4` règlent la même propriété et ne garde que la dernière. La concaténation donne `"px-2 text-sm px-4"` : les **deux** classes s'appliquent, et c'est l'ordre des règles **dans le fichier CSS** qui décide, pas l'ordre dans l'attribut. Avec Tailwind, `px-4` vient après `px-2`, donc on obtient `px-4` ici, mais par hasard : avec `p-4` et `px-2`, la classe écrite en dernier pourrait perdre. `cn` rend le résultat prévisible : « la dernière classe écrite gagne ».
- **E13.5** (à faire en cours, avec Lighthouse) Je n'ai pas lancé Lighthouse. Correction déjà faite par anticipation : le vert « Disponible » (`emerald-700`) était peu lisible sur le fond sombre, il passe en `emerald-400` en thème sombre. À vérifier avec l'audit, et à remplacer par le problème qu'il relèvera réellement.

### Questions

- **Q13.1** Avantage : le code est à nous. On le lit, on le modifie (traduction de « Close », par exemple) sans attendre une version de la librairie ni la contourner. Inconvénient : on ne reçoit plus les corrections automatiquement. Un correctif d'accessibilité ou de sécurité publié par shadcn ne nous arrive pas avec un `npm update` : il faut le reporter à la main, et nos modifications compliquent ce report.
- **Q13.2** Radix (headless) fournit le **comportement** sans l'apparence : piège du focus, Échap, rôles ARIA, portail. Le style est à nous (ici Tailwind). MUI fournit tout, comportement **et** apparence (Material Design) : on va plus vite au début, mais changer le look veut dire surcharger ses styles, et on hérite de son poids et de ses choix. shadcn = Radix + un style Tailwind copié chez nous.
- **Q13.3** Styled-components calcule le CSS **pendant l'exécution**, dans le navigateur : à chaque rendu, il génère des styles et les injecte dans la page. Ça coûte du temps à l'écran, ça s'accorde mal avec le rendu serveur et les composants serveur (qui n'exécutent pas ce code côté client), et ça ajoute une librairie au bundle. Tailwind produit un **fichier CSS fixe au build** : au runtime il n'y a que des noms de classes, rien à calculer.

## Étape 14 : Tests, Vitest, Testing Library et MSW

Validation (observé) : `npm run test:run` passe 25 tests dans 7 fichiers, en 1,5 s environ ; typecheck, lint (0 avertissement) et build sont verts.

Choix et écarts :
- Le mini-serveur MSW (`src/test/handlers.ts`) garde 4 livres en mémoire. Deux sont empruntés par u2 (Dune, Les Misérables). `resetBooks()` les remet à zéro après chaque test. Il imite aussi les refus du vrai serveur : 404, ISBN déjà pris (409), livre déjà emprunté et limite de prêts (409), et mauvais mot de passe (401).
- `onUnhandledFrame: "error"` : avec MSW 3, c'est le nom de l'ancienne option `onUnhandledRequest`. Toute requête sans handler fait échouer le test.
- Le fuseau est fixé à `Europe/Paris` dans `vite.config.ts` (`test.env.TZ`) : les tests de dates donnent le même résultat sur toutes les machines.
- Au passage, `ErrorView` utilise maintenant les couleurs du thème (`text-destructive`). C'était la dernière couleur fixe oubliée à l'étape 13.
- Tests ajoutés en plus de la liste du sujet : la redirection d'un lecteur hors de l'administration, et le cas « fiche inexistante → page 404 ».

### Expérimentations

- **E14.1** (observé) Sans `retry: false`, un seul test échoue : « affiche une erreur si le serveur répond 500 » (`Unable to find role="alert"` après environ 1 s). React Query refait la requête 3 fois, avec une attente croissante entre les essais (1 s, puis 2 s, puis 4 s). Or `findBy` abandonne au bout de 1 s, avant que l'erreur ne s'affiche. Le test 404, lui, passe encore : la fiche est chargée par le loader avec `ensureQueryData`/`fetchQuery`, qui ne refait pas d'essai par défaut.
- **E14.2** (observé) Avec `getByRole` à la place de `findByRole`, « affiche le catalogue » échoue tout de suite (en 54 ms), car l'élément est introuvable. `getBy` cherche une seule fois, au moment de l'appel, et à ce moment la réponse de MSW n'est pas encore arrivée. `findBy` réessaie jusqu'à ce que l'élément apparaisse, pendant 1 s au plus.
- **E14.3** (observé) Avec la clé de requête sans les filtres, seul « filtre par genre et écrit le filtre dans l'URL » échoue : « 2 livres » n'apparaît jamais, parce que la clé ne change pas et que le cache renvoie l'ancienne liste. « Relit le filtre depuis l'URL » passe quand même, parce que le premier chargement se fait déjà avec le bon filtre. Conclusion : un test ne protège que contre ce qu'il fait vraiment. Celui-ci a de la valeur parce qu'il change le filtre **pendant** la session, comme un vrai utilisateur.
- **E14.4** (observé) Les 2 tests de connexion échouent. MSW affiche : « [MSW] Error: intercepted a request without a matching request handler: • POST /api/login … If you still wish to intercept this unhandled request, please create a request handler for it. » Ce message vient de l'option `onUnhandledFrame: "error"` de `server.listen()`.
- **E14.5** (observé) Avec `toISOString()` dans `toIsoDate` et le fuseau de Paris, 2 tests échouent :
  - « toIsoDate garde le jour local… » : `2025-12-31` au lieu de `2026-01-01` ;
  - « addDays… » : `2026-12-15` au lieu de `2026-12-16`.
  
  À 0 h 30 à Paris, il est encore 23 h 30 la veille en UTC. Ensuite, sans `env: { TZ }` et avec `TZ=UTC`, les 25 tests passent, **bug compris** : en UTC, l'heure locale et l'heure UTC sont les mêmes, donc le bug ne se voit pas. Un test de dates qui dépend du fuseau de la machine peut donc être vert chez quelqu'un et rouge chez un autre (ou sur le serveur d'intégration continue). D'où le fuseau fixé dans la configuration.
- **E14.6** (observé) Avec `server.resetHandlers()` en commentaire, les 25 tests passent quand même. C'est un hasard d'ordre : le test qui suit celui de l'erreur 500 (la fiche 404) n'appelle pas la liste. J'ai ajouté, juste pour l'essai, une copie de « affiche le catalogue » après le test 500 : elle échoue (`Unable to find role="heading" and name "Dune"`), parce que le handler 500 ajouté par `server.use` est toujours actif. Remise en place, la ligne la fait passer. Le risque, c'est donc qu'un test dépende de l'ordre : il échoue seulement quand on ajoute ou déplace un test, loin de la vraie cause. (Chaque fichier a son propre serveur, donc la fuite reste dans le même fichier.)

### Questions

- **Q14.1** `vi.mock` remplace nos fonctions d'API par des fausses : le test ne passerait plus par `fetch`, par l'URL construite (`?genre=sf&_page=…`), par les en-têtes, par la lecture des codes 404/409/500, ni par la validation Zod de la réponse. Or c'est là que les bugs se cachent. MSW n'intercepte qu'au niveau du réseau : tout notre code tourne pour de vrai, et on peut changer l'organisation des fichiers sans réécrire les tests.
- **Q14.2** Le rôle et le label sont ce que l'utilisateur perçoit, et ce qu'un lecteur d'écran annonce. Un test qui trouve un « bouton Emprunter » vérifie donc aussi l'accessibilité. Les classes CSS changent dès qu'on retouche le style (l'étape 13 les a toutes modifiées, sans casser un seul test). Un `data-testid` n'existe que pour le test : il reste vert même si le bouton n'a plus de nom lisible.
- **Q14.3** Le cache est un état partagé. Avec un seul QueryClient pour tous les tests, un test trouverait les données du précédent dans le cache : il passerait sans appeler le serveur, ou afficherait une liste d'avant un emprunt. Le résultat dépendrait alors de l'ordre des tests. Un client neuf (avec `retry: false`) donne à chaque test un point de départ vide et connu.
- **Q14.4**
  - Tests unitaires (une fonction, sans React ni réseau) : `format.test.ts`, `schemas.test.ts` et `search.test.ts`.
  - Tests d'intégration (vraies routes, vrai routeur et vrai React Query, avec un réseau simulé par MSW et un DOM simulé par jsdom) : CatalogPage, LoginPage, AdminPage et LoansPage.
  - Ce qui reste pour Playwright : le vrai json-server et la vraie base de données ; un vrai navigateur, donc le CSS, le mode sombre, la mise en page et le portail de la modale à l'écran ; le chargement différé de la page d'administration dans le build ; le rechargement au retour sur l'onglet ; le `localStorage` après un rechargement complet de la page ; le clavier de bout en bout.

## Étape 15 : Bonus

Validation (observé avec Vitest) : 29 tests passent ; typecheck, lint (0 avertissement) et build sont verts. Les pistes B2, B3, B4, B6 et B7 ne sont pas faites : B3 et B4 demandent d'installer de nouveaux paquets.

### B1 : recherche fluide (debounce)

- `TitleSearch` garde la saisie dans un state local. Il n'écrit dans l'URL qu'après 300 ms sans frappe. Le minuteur est dans un `useRef` et il est relancé à chaque lettre. Si la page est quittée avant la fin du délai, un effet l'annule.
- Quand l'URL change sans le champ (un lien, ou le bouton Précédent), le champ suit. C'est fait pendant le rendu, en comparant avec la dernière valeur reçue, plutôt qu'avec un effet qui ferait un rendu de plus.
- **Mesure (observé)** : le test compte les requêtes `GET /api/books` pendant qu'on tape « fond ». Il y en a 5 sans debounce (1 au chargement, plus 1 par lettre) et 2 avec (le chargement, plus la recherche finale). J'ai vérifié que le test échoue bien si on remet l'écriture immédiate (« expected 5 to have a length of 2 »), et que le test de synchronisation échoue si on retire la mise à jour du champ.
- Le choix entre debounce et `useDeferredValue` : `useDeferredValue` rend l'affichage plus fluide, mais il ne réduit pas le nombre de requêtes, car chaque valeur différée finit par changer la clé de requête. Ici, c'est le réseau qu'on veut épargner, donc j'ai choisi le debounce.

### B5 : pluriels avec `Intl.PluralRules`

- `shared/lib/plural.ts` choisit la forme du mot selon les règles du français. Elle sert pour « N livre(s) » dans le catalogue et pour « emprunt(s) » dans le compteur.
- **Observé** (Node) :
  - `new Intl.PluralRules("fr").select(0)` vaut `"one"` : en français, on écrit « 0 livre », au singulier ;
  - en anglais, `select(0)` vaut `"other"` : on écrit « 0 books » ;
  - le français a aussi la catégorie `"many"` pour 1 000 000 (« 1 000 000 de livres »). `plural` prend alors la forme plurielle, sauf si on lui en donne une autre. 1,5 est `"one"` en français, mais `"other"` en anglais.

### B2 : liste infinie (« Nouveautés »)

- Route `/nouveautes` et lien dans la barre de navigation. `NewBooksPage` utilise `useInfiniteQuery` avec `bookQueries.newBooks()` : paquets de 8 livres, triés par année décroissante (`_sort=-year`), avec la pagination de json-server (`_page`, `_per_page`). La page suivante existe tant que `pageParam < pages`.
- Le bouton « Charger plus » est désactivé pendant le chargement et disparaît à la dernière page.
- Fichiers : `features/books/routes/NewBooksPage.tsx` (+ test), `api/books.ts`, `api/queries.ts`, `app/router.tsx`, `app/RootLayout.tsx`, `test/handlers.ts` (`addBooks`).

### B3 : test de bout en bout (Playwright)

- `playwright.config.ts` (`testDir: "e2e"`, `baseURL` 5173, réutilise l'API et Vite s'ils tournent déjà) et `e2e/emprunt.spec.ts` : connexion de Tom, emprunt de « Fondation », vérification dans « Mes emprunts », retour. La base est remise à la graine avant chaque test et à la fin. Commande : `npm run e2e`.
- Vitest ignore `e2e/` (`test.exclude`) ; `tsconfig.node.json` couvre la config et le dossier e2e.

### B4 : notifications (sonner)

- Composant shadcn `shared/ui/sonner.tsx`, adapté : le thème est reçu en prop, car `shared/` ne dépend pas de la feature `theme` (et `next-themes` n'est pas utilisé). `<Toaster theme={theme} />` est monté une fois dans `App`, avec le thème du store.
- Les toasts de succès et d'erreur sont dans les mutations (`useBorrowBook`, `useReturnBook`, `useCreateBook`). Pour un ISBN déjà pris, seule l'erreur du champ s'affiche.

### B6 : monitoring des erreurs

- `server.mjs` : `POST /errors` journalise dans la console, garde les 100 derniers rapports en mémoire et répond 201.
- `app/RouteError.tsx` affiche l'erreur comme avant et l'envoie une seule fois dans un `useEffect` (`message`, `stack`, `url`, `date`). Les 404 ne sont pas signalées et les échecs d'envoi sont ignorés.

### B7 : MSW dans le navigateur

- `npx msw init public --save` (`public/mockServiceWorker.js`). `src/test/browser.ts` fait `setupWorker(...handlers)` avec les handlers des tests (catalogue, fiche, emprunt, login, erreurs).
- `main.tsx` le charge en import dynamique si `import.meta.env.DEV && VITE_MOCK === "true"`, avant le rendu. Commande : `npm run dev:mock`. `VITE_MOCK` est déclaré dans `env.d.ts`.
