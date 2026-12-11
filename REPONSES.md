# TP Médiathèque : réponses

Lien du repo : https://github.com/Samuel-DD07/mediatheque

observé = testé en vrai, à faire en cours = faut les DevTools, je décris ce qu'on devrait voir

## Étape 0 : Créer le projet

- E0.1 (observé) la page s'affiche quand même (« Médiathèque abc »), vite enlève les types sans vérifier. `npm run typecheck` plante avec `TS2322: Type 'string' is not assignable to type 'number'`, `npm run build` aussi (`tsc -b` d'abord) donc pas de dist
- E0.2 (observé) `import.meta.env.API_URL` vaut `undefined` avant et après redémarrage, vite n'expose que les variables en `VITE_`. Vite 8 redémarre seul quand `.env` change. Le préfixe évite de mettre une variable serveur ds le bundle
- E0.3 (observé) le 2e `npm run dev` refuse de démarrer (« Found another Vite dev process for this project », contournable avec `--bypass-lock`). Avec `strictPort: true` erreur de port déjà pris. Sans, vite passe au port suivant (« Port 5173 is in use, trying another one... », 5174), pas top si le proxy ou les favoris connaissent que 5173
- E0.4 (observé avec curl, onglet Réseau à faire en cours) `localhost:3001/users` et `localhost:5173/api/users` font tous les deux `403 {"error":"forbidden"}`, le proxy relaie. `POST /api/login` avec lea donne `200 {"id":"u2","email":"lea@mediatheque.fr","name":"Léa Martin","role":"member"}` sans mot de passe. Marche même sans `Content-Type` car server.mjs fait lui-même le `JSON.parse`
- E0.5 (observé avec curl, DevTools à faire en cours) avec `--delay 2000`, `GET /api/books/1` prend environ 2,02 s. Ds le navigateur c'est l'onglet Réseau colonne Temps, et ds « Timing » presque tout est en « Waiting for server response »
- Q0.1 localhost:5173 et localhost:3001 = 2 origines différentes donc CORS et URL du serveur en dur. Avec le proxy le front appelle `/api` sur sa propre origine et vite relaie vers 3001. En prod faut soit tout derrière le même domaine (nginx qui relaie `/api`), soit CORS sur l'API et la vraie URL ds `VITE_API_URL`
- Q0.2 deux outils séparés, vite résout les imports pr le bundle, TypeScript pr les types. Sans l'alias ds vite `tsc` passe mais la page plante (« Failed to resolve import "@/…" »). Sans `paths` ds le tsconfig vite marche mais `tsc` dit `Cannot find module '@/…'`
- Q0.3 critère : le code part-il dans l'appli livrée. `react` et `zod` finissent ds le bundle donc `dependencies`. `tailwindcss` sert qu'au build et `json-server` c'est une fausse API de dev donc `devDependencies`
- Q0.4 `vite build` seul ne vérifie pas les types, il aurait sorti un bundle avec une chaîne ds `n` comme en E0.1. `tsc -b` vérifie tout et le `&&` stoppe si ça échoue
- Q0.5 non, tout ce qui est `VITE_` est copié en clair ds le JS du navigateur, n'importe qui lit la clé. Faut passer par un petit backend (ou fonction serverless) qui ajoute la clé

## Étape 1 : Le domaine, typé et validé

Validation (observé) : `node scripts/check-db.ts` donne « db.json : 30 livres valides, 0 refusés. », sur `db-corrompu.json` 3 refusés (n°2 année, n°5 genre, n°10 auteur). `formatDueIn` renvoie « demain » pour demain (testé avec Node)

- E1.1 (observé) `npm run typecheck` signale le `satisfies Record<Genre, string>` de `GENRE_LABELS` : `TS2741: Property 'poesie' is missing`. `Genre` vient de `GENRES` donc ajouter un genre oblige à compléter
- E1.2 (observé) `TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled`. Un `enum` génère du JS, node et vite font juste effacer les types. Tableau `as const` + type dérivé fait pareil
- E1.3 (observé) sans `as const`, `GENRES` est un `string[]` et `Genre` devient `string`. `tsc` ne dit rien et c'est le problème, le `satisfies` ne vérifie plus rien et `"poesie"` passe
- E1.4 (observé) le livre n°2 a `"year": "1857"` (chaîne). `z.number("Année obligatoire")` refuse tout sauf un nombre donc le message s'affiche alors que l'année est là. Les 2 autres : n°5 genre `"poesie"` (« Genre inconnu »), n°10 plus de `author` (« Auteur obligatoire »)
- E1.5 (observé, `TZ=Europe/Paris`) `toISOString().slice(0, 10)` donne `"2025-12-31"` au lieu de `"2026-01-01"`, car conversion en UTC (0 h 30 à Paris = 23 h 30 UTC la veille). Avec `getFullYear`, `getMonth`, `getDate` on a bien `"2026-01-01"`
- E1.6 (observé avec Node) `BookSchema.parse({})` lève une `ZodError`, `safeParse({})` renvoie `{ success: false, error }` avec 8 problèmes. `parse` quand l'erreur doit remonter, `safeParse` quand on gère l'échec soi-même (formulaire, compter les refusés ds check-db)
- Q1.1 `Book` vient de `z.infer<typeof BookSchema>`. Au module 2 on écrivait le type `Card` et le prédicat `isCard` en double et ils pouvaient diverger. Là la règle est écrite une fois
- Q1.2 le formulaire décrit ce que l'utilisateur saisit, l'API ce qui est stocké. `id`, `borrowedBy` et `dueDate` sont gérés par le serveur (server.mjs), le formulaire doit pas les envoyer sinon un client choisit son id ou crée un livre déjà emprunté
- Q1.3 JSON a pas de type date, un `Date` devient une chaîne de toute façon. `"2026-12-09"` est standard, triable, sans fuseau caché. On fait un `Date` que pr calculer ou afficher
- Q1.4 créer un formateur `Intl` coûte cher, on le crée une fois au chargement du module plutôt qu'à chaque carte. `new Date("2026-12-09")` = minuit UTC, formaté en local ça donne le 8 à l'ouest de Greenwich. `timeZone: "UTC"` affiche la date écrite
- Q1.5 non, avec `Record<string, string>` plus besoin d'avoir chaque genre donc un oubli passe, et `GENRE_LABELS.sff` compile et vaut `undefined`. `satisfies` vérifie sans élargir le type

## Étape 2 : Composants et listes

Validation (Playwright) : 6 cartes, pastilles colorées, « Disponible » ou « Emprunté, retour prévu le 9 décembre 2026 », console vide

- E2.1 (observé) console : `Each child in a list should have a unique "key" prop`, lint : `react(jsx-key): Missing "key" prop for element in iterator`. Affichage ok, la key sert à React pr reconnaître les cartes d'un rendu à l'autre
- E2.2 (observé) avec `[]` la page affiche « 0 », `[].length && …` vaut `0` et React affiche les nombres. Faut `books.length > 0 && …`
- E2.3 (observé) chaque titre finit par « * * ». `StrictMode` appelle chaque composant 2 fois en dev et la mutation de la prop s'applique 2 fois. Lint : `react(immutability): This value cannot be modified`. Un composant doit être pur
- E2.4 (observé) `Property 'bookCard' does not exist on type 'JSX.IntrinsicElements'`, minuscule = balise HTML native. Au module 1 en JS le navigateur faisait un `<bookcard>` vide avec juste un warning
- E2.5 (observé) TS refuse : `Property 'children' is missing in type '{ title: string; }' but required in type 'PanelProps'`, à l'exécution seul le titre s'affiche. Voulu, `children: ReactNode` obligatoire. Pr le rendre facultatif `children?: ReactNode`
- Q2.1 (compté dans la page) 6 composants : `App`, `Panel`, `BookGrid`, `BookCard`, `GenreBadge`, `Availability`. 6 instances de `BookCard` donc aussi 6 `GenreBadge` et 6 `Availability`. 39 éléments DOM : `section`, `h1`, la `div` de la grille + 6 par carte (`article`, `h2`, `div`, `span`, 2 `p`)
- Q2.2 `Availability` lit que `borrowedBy` et `dueDate`, `Pick` dit juste ça. On peut l'appeler sans livre complet, ex `<Availability book={{ borrowedBy: "u2", dueDate: "2026-12-09" }} />` ds un test
- Q2.3 la key dit à React quelle instance = quel livre. L'index c'est une position, si on filtre ou trie React garde le state de l'ancienne carte à cette position (cf E3.3). `book.id` est stable et unique
- Q2.4 tailwind mobile first : `grid` = 1 colonne, `sm:grid-cols-2` dès 640 px, `lg:grid-cols-4` dès 1024 px. Vérifié : 1 colonne à 500 px, 2 à 800, 4 à 1100

## Étape 3 : State, événements, valeurs dérivées

Validation (Playwright) : « dun » ne garde que Dune (« 1 livre »), « sf » donne 2 livres et se combine avec le tri « Plus récents », « Plus d'infos » n'ouvre que sa carte avec `aria-expanded="true"`

- E3.1 (observé) le clic fait rien. Modifier une variable locale demande pas de rendu, et la fonction repart de `let showDetails = false` à chaque appel. Lint : `react(immutability): Cannot reassign variable after render completes`
- E3.2 (observé) on voit l'ancienne valeur, après « d » la console affiche `""` puis `"d"` après le « u ». La prop est une photo figée du rendu, la nouvelle valeur arrive au rendu suivant
- E3.3 (observé) j'ouvre la 1re carte (Astérix le Gaulois), je trie par « Plus récents » et c'est Dune, la nouvelle 1re carte, qui est ouverte. Avec `key={index}` React garde le state `showDetails = true` de l'instance 0. Avec `key={book.id}` il suit le livre. Le linter dit rien
- E3.4 (lint observé, DevTools à faire en cours) `react(set-state-in-effect): Calling setState synchronously within an effect can trigger cascading renders`. Dans les DevTools on devrait voir 2 rendus par frappe au lieu d'1, avec un écran faux entre les deux, et 2 sources de vérité
- E3.5 (observé) affichage identique avec un warning de key manquante. Sans le React Compiler, taper « du » vide la page : `Rendered fewer hooks than expected` (`BookCard` appelé comme fonction met son `useState` ds `BookGrid`, qui passe de 6 hooks à 3). Avec le Compiler pas de plantage mais le code reste faux
- E3.6 (à faire en cours, DevTools) attendu : avec le Compiler badge « Memo ✨ » ds l'onglet Components, si on commente le plugin il disparaît
- Q3.1 les filtres servent à 2 composants frères (`CatalogFilters` et la liste/compteur), le state vit ds leur parent commun `App`. Dans `CatalogFilters` la grille pourrait pas les lire
- Q3.2 ouvrir une carte concerne qu'elle, donc state local, pas de rendu de toute la page. Chaque `BookCard` a son `showDetails`
- Q3.3 la forme fonctionnelle reçoit l'état le plus récent. `{ ...filters, ...changes }` utilise la valeur figée du rendu, donc 2 changements ds le même événement (`onChange({ genre })` puis `onChange({ sort })`) et le 2e écrase le 1er
- Q3.4 `as Genre` vérifie rien, `"poesie"` entrerait ds le state, `GENRE_LABELS["poesie"]` vaudrait `undefined` sans erreur. `parseGenre` vérifie vraiment et retombe sur `"tous"`

## Étape 4 : Charger à la main

Validation (Playwright) : 30 livres, « Science-fiction » envoie `GET /api/books?_sort=title&genre=sf` et affiche 6. API arrêtée : « Le serveur ne répond pas (erreur 502). » (proxy) + bouton « Réessayer », qui recharge les 30 après redémarrage. `npm run lint` : 1 seul warning `set-state-in-effect`, attendu (Q4.2)

Choix : le genre est filtré par le serveur donc `App` appelle `visibleBooks` avec `genre: "tous"`, sinon le filtre local cacherait les bugs de E4.3 et E4.6

- E4.1 (observé) 2 requêtes `GET /api/books?_sort=title` au chargement, `StrictMode` monte/démonte/remonte en dev, en prod une seule. Le drapeau `ignore` passe à `true` au 1er démontage donc seule la 2e réponse met à jour le state
- E4.2 (observé) `TS2345: Argument of type '() => Promise<() => void>' is not assignable to parameter of type 'EffectCallback'`. Un effet renvoie rien ou une fonction de nettoyage, `async` renvoie une Promise. Faut une fonction async dedans ou `.then`
- E4.3 (observé, `--jitter 2000`, sf puis bd puis essai à 150 ms d'écart) sans `ignore` le menu dit « Essai » mais 3 essais sur 4 montrent les bandes dessinées, la réponse la plus lente arrive en dernier. Avec `ignore` 3 sur 3 corrects
- E4.4 (observé) avec `/bookz` : « Introuvable (erreur 404). » + « Réessayer ». Sans `!response.ok` le corps `{}` serait validé comme liste : « Réponse inattendue du serveur », console `Invalid input: expected array, received object`. On perd le 404
- E4.5 (observé) « Réponse inattendue du serveur » + « Réessayer », un seul livre invalide fait refuser toute la liste. Console : les 3 mêmes erreurs que check-db.ts (« Auteur obligatoire », « Genre inconnu », « Année obligatoire ») mais positions différentes (`[0].author`, `[19].genre`, `[23].year`) car la liste est triée par titre
- E4.6 (observé) lint : `react-hooks(exhaustive-deps): React Hook useEffect has a missing dependency: 'genre'`. Changer de genre lance aucune requête, le menu dit « Essai » mais les 30 livres restent
- Q4.1 avec 3 states séparés on peut avoir `isLoading: true` + `error` + `books` en même temps. L'union discriminée autorise un seul état, et `books` n'est accessible qu'après `status === "success"`
- Q4.2 `setState` synchrone ds le corps de l'effet = rendus en cascade. Ici c'est un compromis assumé (repasser en « loading » à chaque genre), TanStack Query le fera disparaître à l'étape 5
- Q4.3 oui, revenir sur un genre relance la requête et réaffiche « Chargement… ». Il manque : cache par genre, annulation (`AbortController`), retry auto, rafraîchissement des données périmées, partage d'une même requête entre composants
- Q4.4 pr que l'UI réagisse selon l'erreur : fiche (étape 6) « Ce livre n'existe pas. » sur 404, emprunt avec message précis pr `already_borrowed` ou `loan_limit` (409), formulaire d'ajout met `isbn_taken` sur le champ ISBN, connexion distingue 401 d'une panne

## Étape 5 : TanStack Query

Validation (Playwright) : pareil qu'à l'étape 4 (30 livres, 1 requête `?genre=…` par genre). `npm run lint` ne dit plus rien. Entrées des devtools à vérifier en cours

- E5.1 (observé) sans le genre ds la clé, sf puis bd lance aucune requête, le menu dit « bd » mais les 30 livres restent. Même clé = même entrée en cache donc pas de `queryFn`. Devtools : 1 seule entrée `["books","list"]` (à confirmer en cours). Le linter du projet dit rien (celui de TanStack le ferait)
- E5.2 (observé) l'erreur s'affiche après environ 7,5 s : 3 retries à 1 s, 2 s, 4 s. 5 requêtes en tout dont 2 au début (`StrictMode`). Se règle avec `retry` (`retry: false`) et `retryDelay`
- E5.3 (observé, devtools à faire en cours) retour sur « sf » : pas de « Chargement… », les 6 livres viennent du cache. L'onglet Réseau montre quand même une requête `genre=sf` car `staleTime` vaut 0. Devtools : sf passe de « stale » à « fetching » puis « stale »
- E5.4 (observé en simulant `visibilitychange`) au retour sur l'onglet une requête repart (`refetchOnWindowFocus`) sans « Chargement… ». Avec `staleTime: 10_000` rien ne part si on revient avant 10 s, la donnée est « fresh »
- E5.5 (observé) 1 seule requête `books?_sort=title` au chargement, `BookTotal` et le catalogue demandent la même clé `["books","list","tous"]` donc Query fusionne
- E5.6 (observé, `--jitter 2000`) le problème revient pas, 4 essais sur 4 corrects. Chaque réponse va ds sa clé (`sf`, `bd`, `essai`) et le composant lit la clé courante
- Q5.1 disparus du code, TanStack s'en charge. `ignore` remplacé par les clés, l'union par `status`, `isPending`, `isError`, `isSuccess`, `attempt` par `refetch()` (+ retries auto)
- Q5.2 `isPending` : aucune donnée pr cette clé encore. `isFetching` : une requête est en cours, avec ou sans données. Retour sur sf en E5.3 : `isFetching` vrai et `isPending` faux
- Q5.3 `staleTime` = durée où la donnée est fraîche, pas rechargée (0 par défaut). `gcTime` = durée où une entrée inutilisée reste en cache (5 min par défaut). Long `staleTime` dangereux pr la dispo d'un livre : « Disponible » alors qu'il vient d'être emprunté
- Q5.4 clé et fonction définies une fois, pas de faute de frappe entre 2 composants. `queryOptions` garde le type (`data` est un `Book[]`) et sert aussi pr `prefetchQuery`, `invalidateQueries` (via `all()`), `setQueryData`

## Étape 6 : React Router, une URL par écran

Validation (Playwright) : `/` redirige vers `/catalogue` (lien actif en gras et souligné), « Voir la fiche » de Fondation ouvre `/catalogue/12`, `/catalogue/999` affiche « Ce livre n'existe pas. », `/nimportequoi` affiche « Page introuvable »

Écart : `npm install react-router` installe la v8 (8.5.3), l'API (`createBrowserRouter`, `RouterProvider` de `react-router/dom`) est la même qu'en v7. Ajout : le `QueryClient` ne retente plus les 4xx (`retry` ds `defaultOptions`), sinon « Ce livre n'existe pas. » met environ 7 s. Réseau et 5xx toujours retentés 3 fois (E5.2 inchangée)

- E6.1 (observé) avec `<a href>` requête de type Document, le navigateur recharge tout et refait `GET /api/books?_sort=title`. Avec `Link` aucune. Le rechargement recrée le `QueryClient`, le cache repart de zéro (à confirmer ds les devtools en cours). Le linter signale juste l'import `Link` inutile
- E6.2 (observé) sur `/catalogue` on voit que l'en-tête (« Médiathèque », « Catalogue »), `<main>` vide. `<Outlet />` = l'endroit où s'affiche la route enfant
- E6.3 `bookId` est de type `string | undefined`. Le routeur relie pas le composant à sa route, et une URL reste une chaîne tapée par l'utilisateur (`/catalogue/abc` est valide)
- E6.4 (observé) après « sf », une fiche, puis « ← Retour au catalogue » le genre est revenu à « Tous les genres », pareil avec précédent. Le filtre est un state de `CatalogPage` démonté à l'ouverture d'une fiche, et l'URL le contient pas
- E6.5 (observé) non, « Chargement du livre… » réapparaît pas. La fiche est en cache sous `["books","detail","10"]`, Query la recharge en fond si périmée
- Q6.1 2 niveaux : la route racine `path: "/"` qui affiche `RootLayout`, puis l'enfant `catalogue/:bookId` qui affiche `BookPage` ds l'`<Outlet />` avec `bookId = "12"`. `catalogue` ne correspond pas (chemin plus long), `*` seulement si rien d'autre
- Q6.2 le routeur contient l'état de navigation, ds un composant chaque rendu en créerait un nouveau. Créé une fois au chargement du module comme le `queryClient`
- Q6.3 `NavLink` = `Link` qui sait s'il est actif (`className` et `style` reçoivent `isActive`). `Link` = vrai `<a>` cliquable. `useNavigate` pr naviguer depuis le code (après un formulaire, une connexion)
- Q6.4 `replace` remplace l'entrée `/` de l'historique par `/catalogue`. Sans lui précédent ramène sur `/` qui redirige aussitôt, on est bloqué

## Étape 7 : L'URL est un état, la pagination par le serveur

Validation (Playwright) : `/catalogue?genre=sf&sort=-year` affiche « 6 livres » de Neuromancien (1984) à La Machine à explorer le temps (1895), sans pagination. `/catalogue` : « 30 livres » et « Page 1 sur 4 », « Suivante » donne `?page=2`. « Science-fiction » donne `?genre=sf` (page revient à 1), tri par titre retire `sort`. Précédent rejoue chaque état

Choix : le champ « Titre » affiche la saisie brute (`params.get("q")`) et pas `search.q`, à cause du `trim()` du schéma qui mangerait l'espace tapé après « la ». La requête utilise la valeur validée

- E7.1 (observé) `/catalogue?genre=sf` rechargée à froid rouvre le catalogue filtré. E6.4 : précédent depuis une fiche ramène `?genre=sf`, défaut corrigé. Par contre « ← Retour au catalogue » pointe toujours vers `/catalogue` et perd le filtre
- E7.2 (observé) avec `genre=poesie&page=-3&sort=prix` chaque valeur invalide prend son défaut (tous les genres, tri titre, « Page 1 sur 4 »), l'URL n'est pas réécrite. Sans le `.catch` de `genre` page blanche : `DEFAULT_PARAMS = CatalogSearchSchema.parse({})` lève une `ZodError` au chargement du module. Avec `.default("tous")` l'erreur est au rendu de `CatalogPage` et `RouteError` (l'`errorElement`) liste les problèmes Zod
- E7.3 (observé) avec `replace: true`, après « fond » un seul précédent revient à `/catalogue`. Avec `replace: false` chaque lettre est une entrée (`q=fon`, `q=fo`…). Je garde `replace: true`
- E7.4 (observé, `--delay 800`) avec `keepPreviousData` après « Suivante » la grille garde les 8 livres de la page 1 à demi-transparents (opacité 0,5) puis la page 2 les remplace. Sans, la grille et la pagination disparaissent pour « Chargement… », la page saute et « Suivante » se dérobe sous la souris
- E7.5 (observé) avec la clé `[...all(), "list"]` « Science-fiction » met l'URL et le select à jour mais aucune requête ne part, grille toujours à 30 livres « Page 1 sur 4 ». Page, tri et recherche aussi ignorés. Pire qu'à l'étape 5 car le serveur fait tout donc l'écran contredit l'URL en silence
- E7.6 (observé) taper « fondation » lettre par lettre = 9 requêtes (`title:contains=f`, `fo`… `fondation`), seule la dernière sert
- Q7.1 l'URL peut être tapée, modifiée, venir d'un vieux lien ou favori, c'est une entrée externe comme une réponse d'API. Avec Zod le code reçoit un `CatalogSearch` sûr, avec `.catch` une URL fausse donne le catalogue par défaut
- Q7.2 la page 3 a plus de sens quand la liste change (6 livres de SF tiennent sur une page), page vide sinon. Et on veut voir le début des nouveaux résultats
- Q7.3 client : filtrer/trier instantané, hors ligne, 0 requête. Serveur : on transfère que la page. Client suffit tant que la liste se charge vite (quelques centaines, 1 ou 2 mille livres légers), au-delà le téléchargement et la mémoire posent problème
- Q7.4 chaque frappe change la clé donc nouvelle requête sans données. `useSuspenseQuery` suspendrait et le `Suspense` remplacerait tout le catalogue, champ compris, par son fallback : clignote et perd le focus. `placeholderData` ne s'applique pas à `useSuspenseQuery`

## Étape 8 : Ranger par feature

Validation (Playwright) : pareil qu'à l'étape 7 (`?genre=sf&sort=-year` « 6 livres » en commençant par Neuromancien, `/catalogue` « Page 1 sur 4 », fiche ok, adresse inconnue « Page introuvable »). `npm run lint`, `npm run typecheck`, `npm run build` passent

Rangement : `domain/book.ts` devient `features/books/api/schemas.ts`, `SORTS` (ex `domain/filters.ts`) va ds `features/books/search.ts`. `scripts/check-db.ts` importe `../src/features/books/api/schemas.ts`. `NotFound` reste ds `app/` jusqu'à l'étape 9

Écart `.oxlintrc.json` : avec oxlint 1.95 le motif `@/features/*/*` du sujet bloque pas `@/features/books/api/queries` (`*` traverse pas les `/`). Même trou côté `shared/` avec `@/features/*`. J'ai mis `@/features/*/**` (features) et `@/features/**`, `@/app/**` (shared), même message

- E8.1 (observé) `error eslint(no-restricted-imports): '@/features/books' import is restricted from being used by a pattern. help: shared/ ne dépend d'aucune feature`
- E8.2 (observé) avec la règle du sujet aucun message (le trou). Avec `@/features/*/**` : `'@/features/books/api/queries' import is restricted … help: Importer une autre feature par son index.ts`. Corrigé avec `import { bookQueries } from "@/features/books"`, plus rien, fichier supprimé ensuite
- E8.3 (observé) refusé, même message que E8.2, la règle voit un chemin profond par l'alias sans savoir que c'est la même feature. Voulu : en interne on met des chemins relatifs, un import profond par alias est toujours une erreur
- Q8.1 par feature tout ce qui change ensemble est ensemble (`features/loans/`). Supprimer une fonctionnalité = un dossier et le compilateur montre qui l'importait. Par type de fichier faut chercher partout et on oublie un hook ou un type
- Q8.2 `shared/` est la base, s'il dépendait d'une feature la flèche irait ds les 2 sens, plus de réutilisation ni de test seul. Sens unique : app → features → shared
- Q8.3 le linter : de l'extérieur la seule entrée est `features/books/index.ts`. Tant qu'il exporte les mêmes noms et types on peut réécrire `api/books.ts` sans toucher personne

## Étape 9 : Charger avec la navigation, Suspense et erreurs

Validation (Playwright) : une fiche s'ouvre sans « Chargement du livre… », `/catalogue/999` affiche « Page introuvable » et « Ce livre n'existe pas. » sous l'en-tête, `/xyz` affiche « Cette adresse ne mène nulle part. ». Console propre

Ajouts et écarts :
- `staleTime: 10_000` ds le `QueryClient` (cf E5.4). Sans, « Voir la fiche » donne aussi le focus au lien, `onFocus` relance `prefetchQuery` et une 2e requête part. E9.2 suppose ça
- barre de chargement en `bg-sky-700`, `bg-primary` existe qu'avec shadcn (étape 13)
- `hydrateFallbackElement` sur la route sans path et `element: null` sur `*` pr virer 2 warnings de React Router
- « ← Retour au catalogue » garde les filtres : le lien de la carte met `location.search` ds `state`, la fiche le relit avec Zod (`features/books/catalog-link.ts`). Depuis `?genre=sf` retour sur `/catalogue?genre=sf`, fiche ouverte direct retour sur `/catalogue`

- E9.1 (observé, `--delay 1500`, onglet Réseau à faire en cours) le catalogue reste affiché pendant l'attente avec la barre fine en haut (opacité 1), URL encore `/catalogue`, la fiche arrive d'un coup environ 1,6 s après. `GET /books/4` part 30 ms après le clic. À l'étape 6 l'URL changeait direct, « Chargement du livre… » et la requête partait qu'au montage de `BookPage`
- E9.2 (observé) le survol envoie `GET /books/10`, un clic ds la seconde d'après n'en envoie pas d'autre (cache frais). 20 s plus tard la fiche s'ouvre direct mais une requête `GET /books/10` repart en fond : `staleTime: 10_000`
- E9.3 (observé) avec `throw new Error("boom")` l'en-tête reste et « boom » remplace la page (`errorElement` de la route sans path, ds l'`<Outlet />`). Sans lui l'erreur remonte à la route racine, tout l'écran devient « boom », plus de menu
- E9.4 (observé, `--delay 1500`) oui ça marche, `useSuspenseQuery` lance la requête et suspend. Catalogue reste affiché sans signe de chargement (`useNavigation` déjà revenu à `idle`), en ouverture directe c'est le `<Suspense>` du layout (« Chargement… »). On perd : requête dès le clic, barre de progression, vraie 404 de route (`/catalogue/999` donne l'`ErrorView` générique « Introuvable (erreur 404). » et pas « Page introuvable »)
- Q9.1 `useEffect` : après le 1er rendu, une fois l'écran peint, cascade si le parent charge aussi. `useQuery` : pendant le rendu (montage de l'observateur), un peu plus tôt mais après la navigation. Loader : dès le clic avant de rendre la page, avec préchargement au survol avant le clic
- Q9.2 le cache de TanStack est partagé, la même entrée `["books","detail","12"]` est lue par la fiche et invalidée par les mutations. Après un emprunt (étape 11) `invalidateQueries` recharge fiche et carte. Avec `useLoaderData` donnée figée jusqu'à la prochaine navigation, pas de cache ni de `staleTime`, et 2 chargements du même livre
- Q9.3 `data` est de type `Book`, pas `Book | undefined`. `useSuspenseQuery` rend jamais sans donnée : il suspend, et en cas d'erreur la lève vers l'`errorElement`
- Q9.4 le catalogue change de clé à chaque frappe : avec `useSuspenseQuery` toute la page serait remplacée à chaque lettre (voir Q7.4), `useQuery` + `keepPreviousData` garde l'ancienne liste. La fiche a une seule donnée par URL chargée avant d'afficher, pas d'état intermédiaire

## Étape 10 : L'état global, la session et le thème

Validation (Playwright) : `/emprunts` déconnecté renvoie vers `/login?redirect=%2Femprunts`, après connexion de Léa retour sur `/emprunts`, en-tête « Mes emprunts », « Léa Martin », « Se déconnecter ». Après rechargement session et thème sombre toujours là (`mediatheque-auth` et `mediatheque-theme` ds le localStorage). Se déconnecter sur `/emprunts` renvoie vers la connexion

Choix :
- `safeRedirect` = petit schéma Zod (`refine` + `.catch("/catalogue")`) ds `features/auth/redirect.ts`, refuse aussi `/\exemple.com`
- le store du thème valide aussi son localStorage (même `merge`)
- échec autre que 401 : « La connexion a échoué, réessayez. »
- bouton de thème = icône SVG avec `aria-label` (« Passer au thème sombre »)
- avant shadcn le mode sombre = fond et texte seulement (`html.dark` ds `index.css`)

- E10.1 (observé) connecté, `/emprunts` affiche « Maximum update depth exceeded », console `The result of getSnapshot should be cached to avoid an infinite loop` puis « The above error occurred in the <RequireAuth> component ». Le sélecteur renvoie un nouvel objet à chaque appel, Zustand compare avec `Object.is` et reboucle. `useShallow((s) => ({ user: s.user }))` règle ça, le plus simple reste `s.user`
- E10.2 (contenu observé, manipulation à faire en cours) `mediatheque-auth` contient `{"state":{"user":{"id":"u2","email":"lea@mediatheque.fr","name":"Léa Martin","role":"member"}},"version":0}`. Avec `"admin"` et rechargement Léa reste connectée et le store la croit admin (la valeur passe la validation). Elle verrait « Administration » et `/admin` à l'étape 12. Faut que l'API vérifie les droits elle-même (cookie ou jeton signé), `POST /books` devrait faire 403 pr Léa. Le contrôle client c'est du confort
- E10.3 (observé) avec `"superadmin"` la session disparaît au rechargement, « Se connecter » ds l'en-tête. `merge` : `PersistedAuthSchema.safeParse(persisted)` échoue donc état initial (`user: null`). La valeur reste ds le localStorage jusqu'à la prochaine écriture mais entre jamais ds l'appli
- E10.4 (observé) le champ e-mail est vidé après l'échec. React 19 reset le formulaire à la fin de l'action (comme un `reset()` natif), les champs non contrôlés reviennent à `defaultValue`. `defaultValue={state.email}` ramène l'e-mail
- E10.5 (contrôle observé, version cassée à faire en cours) avec `useFormStatus` ds `SubmitButton` le bouton affiche « Connexion… » et est désactivé pendant les 2 s (`--delay 2000`). Déplacé ds `LoginPage` jamais : `useFormStatus` lit le `<form>` parent du composant qui l'appelle, `LoginPage` rend le form sans être dedans, `pending` reste `false`
- E10.6 (observé) avec `?redirect=https://example.com` (et `//example.com`) on arrive sur `/catalogue`. Ça évite la redirection ouverte : lien vrai de notre site qui renvoie après connexion vers un faux site
- Q10.1 état client global, pas de l'état serveur, sert partout (en-tête, routes protégées). Un Context re-rendrait tous les consommateurs, faut un Provider et la persistance à la main. Zustand : sélecteurs, pas de Provider, lisible hors React, `persist` pour le localStorage
- Q10.2 le localStorage est une donnée externe : modifiable ds les DevTools (E10.2, E10.3), par une extension ou un XSS, ou écrit par une vieille version. Sans validation un objet mal formé plante l'appli à chaque démarrage. Avec Zod valeur invalide ignorée
- Q10.3 ds un cookie `httpOnly` (avec `Secure` et `SameSite`), le JS peut pas le lire donc un XSS peut pas le voler. En localStorage n'importe quel script le lit. Prix : se protéger du CSRF (`SameSite`, jeton anti-CSRF)
- Q10.4 formulaire de connexion minuscule (2 champs, 1 erreur serveur), les Actions React 19 suffisent (`useFormStatus`, `useActionState`). React Hook Form vaut le coup avec beaucoup de champs, validation par champ avec un schéma, erreurs à placer (étape 12)
- Q10.5 oui, l'effet synchronise React avec un système extérieur (la classe `dark` de `<html>`, hors `#root`). En E3.4 l'effet recopiait une valeur calculable, un rendu en trop et 2 sources de vérité, fallait calculer pendant le rendu

## Étape 11 : Emprunter et rendre, les mutations

Validation (Playwright) : Tom emprunte « Fondation », la fiche dit « Vous avez emprunté ce livre : à rendre dans 21 jours. », compteur de 2 à 3, livre ds « Mes emprunts ». « Rendre » le retire direct et le compteur redescend. Léa au 4e emprunt : « Vous avez déjà 3 emprunts : rendez un livre d'abord. ». Retard en rouge : « En retard : il y a 6 jours (20 novembre 2026) »

Choix et écarts :
- `useBorrowBook` invalide ds `onSettled` et pas `onSuccess` (écart à la consigne 2, justifié par E11.2), après un 409 la fiche est fausse
- `onSettled` de `useReturnBook` lance l'invalidation sans renvoyer sa promesse. Sinon TanStack attend le rechargement, qui échoue et retente 3 fois API arrêtée (environ 7 s) avant d'afficher « Le retour a échoué ». Sans `return` moins de 70 ms (observé)
- compteur de l'en-tête et « Mes emprunts » lisent la même entrée du cache
- autres erreurs d'emprunt : « L'emprunt a échoué, réessayez. »

- E11.1 (observé) sans `onSuccess` la fiche dit encore « Disponible » avec « Emprunter » et l'en-tête 2 emprunts, rien n'a changé 11,5 s après. Ça se corrige que par un rechargement d'autre chose, ex retour sur l'onglet (focus, après les 10 s de `staleTime`) : « Vous avez emprunté ce livre » et compteur à 3
- E11.2 (observé) « Quelqu'un vient d'emprunter ce livre. » s'affiche mais avec `onSuccess` la fiche dit encore « Disponible » avec « Emprunter », elle contredit le message. Avec `onSettled` rechargée même après l'échec : « Emprunté, retour prévu le 31 décembre 2026 ». Un échec informe aussi sur le serveur
- E11.3 (observé) avec `--delay 2000` le livre disparaît en moins de 50 ms après le clic, c'est l'optimiste. API arrêtée : il disparaît puis revient presque aussitôt (proxy 502 direct) avec « Le retour a échoué : le livre est revenu dans la liste. »
- E11.4 (observé) sans `onError`, API arrêtée, le livre ne revient pas et le compteur passe à 1 alors que le serveur n'a rien changé. `onSettled` suffit pas, le rechargement échoue aussi et TanStack garde la liste optimiste fausse. Seule la photo prise ds `onMutate` permet de revenir en arrière
- E11.5 (observé) avec `splice` le retour arrière marche plus : le message dit « le livre est revenu dans la liste » mais la liste a toujours 1 livre et l'en-tête « 2 emprunts ». `splice` modifie le tableau d'origine qui est aussi la photo `previous`. Immuabilité du module 1 (`filter` renvoie un nouveau tableau), et React compare les références
- E11.6 (observé en partie) sans `disabled`, `--delay 1000`, un double-clic envoie 2 PATCH, le 1er passe et le 2e reçoit un 409 `already_borrowed` (console). Le message trompeur « Quelqu'un vient d'emprunter ce livre. » s'affiche pas chez nous (la fiche passe en « Vous avez emprunté ce livre »), mais le 2e PATCH part quand même donc `disabled` pendant la mutation
- Q11.1 le nb d'emprunts est une donnée serveur qui peut changer sans nous. En Zustand ce serait une copie à tenir à jour à la main. Le cache de TanStack est déjà cette copie avec invalidation. Zustand = état client (connecté, thème)
- Q11.2 toutes les entrées dont la clé commence par `["books"]` : pages du catalogue (`["books","list",…]`), fiches (`["books","detail",id]`), emprunts (`["books","borrowedBy",userId]`). Toutes périmées mais seules les actives sont rechargées direct
- Q11.3 rendre réussit presque toujours et revenir en arrière est simple. L'emprunt échoue pr des raisons normales (quelqu'un l'a pris, limite de 3), afficher « emprunté » puis retirer = fausse promesse. Optimiste que quand on est presque sûr
- Q11.4 `cancelQueries` arrête un chargement de liste en cours. Sans, il arriverait après notre mise à jour optimiste et l'écraserait : le livre réapparaît puis disparaît, écran qui clignote et ment
- Q11.5 le serveur dit ce qui s'est passé, le client choisit comment le dire (texte, traduction, sans toucher l'API) et réagit au code (désactiver pr `loan_limit`) sans comparer des phrases

## Étape 12 : Le formulaire d'administration

Validation (Playwright) : admin voit le lien « Administration ». Ajouter « Les Fourmis », Bernard Werber, 9782253063339, 1991 ouvre sa fiche (`/catalogue/qSUqHl3Nf9s`, « Disponible »). Formulaire vide : « Titre obligatoire », « Auteur obligatoire », « L'ISBN compte 13 chiffres », « Année obligatoire ». Léa ne voit pas le lien et `/admin` la renvoie sur `/catalogue`

Choix :
- bouton « Enregistrement… » pendant l'envoi (en plus de disabled)
- `<select>` « Genre » écrit à la main (avec `useId`), `Field` gère que des `<input>`
- `register(...)` passé à `Field` par décomposition, React 19 transmet `ref` comme prop donc pas de `forwardRef`

- E12.1 (observé) sans `valueAsNumber`, année 1991 : « Année obligatoire » et aucun POST. Un `<input>` donne toujours une chaîne (`"1991"`) même en `type="number"`, `z.number()` la refuse. Même piège que E1.4. `valueAsNumber` convertit avant validation (vide donne `NaN`, refusé aussi)
- E12.2 (observé) ISBN d'un livre existant (9782526018158) : « Cet ISBN est déjà au catalogue », un POST part, le serveur répond 409 `isbn_taken` et le client le place avec `setError`. Avec 9782253063338 : « Clé de contrôle invalide », aucun POST, c'est le `refine` du schéma Zod côté client
- E12.3 (observé) avec `mutate` et `--delay 2000`, 150 ms après le clic le bouton dit encore « Ajouter le livre » et n'est pas désactivé : `mutate` renvoie pas de promesse donc `isSubmitting` repasse à faux. 2e clic = 2e POST (2 POST observés, le 2e refusé en 409). Sans champ unique ce serait un doublon. L'erreur arrive plus au `catch`, plus de `setError`. Avec `mutateAsync` (code rendu) bouton désactivé, 1 seul POST
- E12.4 (à faire en cours, React DevTools) attendu : ds le formulaire une frappe dans « Titre » rend rien (ou presque), ds la recherche du catalogue chaque frappe rend la page, les filtres et la liste. RHF laisse les champs non contrôlés (valeur ds le DOM, lue à l'envoi), la recherche est contrôlée par l'URL (`?q=`)
- E12.5 (observé via les requêtes, onglet Réseau à faire en cours) admin : au 1er passage sur `/admin` un fichier à part pr `AdminPage` (dev `AdminPage.tsx`, build `dist/assets/AdminPage-….js`, 41 kB, avec React Hook Form). Léa : aucun fichier `AdminPage` demandé, `RequireAuth` redirige avant le rendu de `<AdminPage />` qui déclenche l'`import()`
- E12.6 (observé) clic sur le label « Titre » met le focus ds le champ (`htmlFor` relie à l'`id`). Après une erreur : `aria-invalid="true"` et `aria-describedby="_r_3_-error"`. Le 1er dit aux lecteurs d'écran que c'est refusé, le 2e fait lire le message. Sans, « Titre, zone de texte » et on sait pas pourquoi
- Q12.1 un seul : `schemas.ts`, `.min(1450, …)` devient `.min(1500, …)`. `BookInput` vient du schéma, le formulaire le reçoit par `zodResolver`, l'API est validée avec `BookSchema` qui l'étend. (Côté serveur faut changer sa règle aussi, `server.mjs` importe pas le schéma)
- Q12.2 le client est chez l'utilisateur, n'importe qui peut POST avec `fetch` ou `curl`. Validation client = confort, serveur = vraie protection. L'unicité dépend de toutes les données que seul le serveur a, 2 admins peuvent saisir le même ISBN en même temps
- Q12.3 connexion : 2 champs, 1 erreur possible, les Actions React 19 suffisent. Ajout de livre : 5 champs, règles par champ, conversion en nombre, erreurs serveur sur un champ (`isbn_taken`), RHF apporte Zod, erreurs par champ, `setError`, `isSubmitting`. Le coût (41 kB) est payé que par l'admin (chargement à la demande)

## Étape 13 : Style et composants, Tailwind et shadcn/ui

Validation (Playwright, captures) : « Nouveau livre » ouvre une modale « Nouveau livre », Échap la ferme, créer un livre ferme la modale et ouvre la fiche. En sombre la modale a un fond sombre (`oklch(0.205 0 0)`) et le bouton principal passe en clair sur foncé (shadcn suit `.dark`)

Choix et écarts :
- shadcn installe maintenant le paquet `cn` (d'où `import { cn } from "cn"`), `src/shared/lib/utils.ts` le réexporte et l'appli importe `cn` de `@/shared/lib/utils`
- « Nouveau livre » ds un `DialogTrigger asChild`, modale contrôlée (`open`, `onOpenChange`). Sans Trigger le focus partait sur la page à la fermeture (E13.2)
- « Close » traduit en « Fermer »
- couleurs fixes remplacées par les variables du thème : liens `text-primary`, erreurs `text-destructive`, compteur et barre `bg-primary`. « Disponible » garde son vert, éclairci en sombre (`dark:text-emerald-400`)
- variantes : `outline` pr Réessayer, pagination, « Rendre » ; `ghost` pr thème et déconnexion ; `link` pr « Plus d'infos »
- le build signale un fichier principal de 500,5 kB (seuil vite 500 kB), pas une erreur

- E13.1 (observé) le contenu de la modale est pas ds `#root` mais sous `<body>` (portail), pourtant `BookForm` trouve le `QueryClient` : un portail déplace le DOM, pas l'arbre React. Le contexte suit l'arbre des composants
- E13.2 (observé) à l'ouverture le focus est ds le 1er champ. Tab : Auteur, ISBN, Année, Genre, « Ajouter le livre », croix « Fermer », puis Titre : focus piégé ds la modale. Échap ramène le focus sur « Nouveau livre ». Avec un simple `onClick` le focus revenait sur `body`, Radix rend le focus au Trigger qu'il connaît
- E13.3 (observé en DOM pur, version JSX à faire en cours) un `position: fixed; inset: 0` ds un parent avec `transform` couvre que le parent : 1100 × 80 px au lieu de l'écran (le `transform` devient le repère des `fixed`, `overflow: hidden` coupe). Déplacé ds `body` (comme `createPortal`) : 1100 × 760 px
- E13.4 (observé) `cn("px-2 text-sm", "px-4")` donne `"text-sm px-4"`, `cn` garde la dernière classe qui règle la même propriété. La concaténation donne `"px-2 text-sm px-4"`, les 2 s'appliquent et c'est l'ordre ds le fichier CSS qui décide. Ici `px-4` gagne par hasard, avec `p-4` et `px-2` ça pourrait mal tourner
- E13.5 (à faire en cours, Lighthouse) j'ai pas lancé Lighthouse. Déjà corrigé par anticipation : le vert « Disponible » (`emerald-700`) peu lisible en sombre passe en `emerald-400`. À vérifier avec l'audit
- Q13.1 avantage : le code est à nous, on le modifie (traduction de « Close ») sans attendre la lib. Inconvénient : pas de correctifs auto, un fix d'accessibilité ou de sécurité de shadcn arrive pas avec `npm update`, faut le reporter à la main
- Q13.2 Radix (headless) = le comportement sans l'apparence (focus, Échap, ARIA, portail), le style est à nous. MUI = comportement et apparence (Material), plus rapide au début mais surcharger le look est pénible. shadcn = Radix + style Tailwind copié chez nous
- Q13.3 styled-components calcule le CSS à l'exécution ds le navigateur (coût, mal adapté au rendu serveur et composants serveur, une lib de plus). Tailwind sort un fichier CSS fixe au build, au runtime que des noms de classes

## Étape 14 : Tests, Vitest, Testing Library et MSW

Validation (observé) : `npm run test:run` passe 25 tests ds 7 fichiers en 1,5 s environ, typecheck, lint (0 warning) et build verts

Choix et écarts :
- mini-serveur MSW (`src/test/handlers.ts`) avec 4 livres en mémoire, 2 empruntés par u2 (Dune, Les Misérables), `resetBooks()` après chaque test. Imite 404, ISBN déjà pris (409), livre déjà emprunté et limite de prêts (409), mauvais mot de passe (401)
- `onUnhandledFrame: "error"` (nom MSW 3 de l'ancienne `onUnhandledRequest`), une requête sans handler fait échouer le test
- fuseau fixé à `Europe/Paris` ds `vite.config.ts` (`test.env.TZ`)
- `ErrorView` utilise `text-destructive`, dernière couleur fixe de l'étape 13
- tests en plus : redirection d'un lecteur hors de l'admin, fiche inexistante vers la 404

- E14.1 (observé) sans `retry: false` un seul test échoue : « affiche une erreur si le serveur répond 500 » (`Unable to find role="alert"` après environ 1 s). React Query refait 3 essais (1 s, 2 s, 4 s) et `findBy` abandonne à 1 s. Le test 404 passe, le loader (`ensureQueryData`/`fetchQuery`) retente pas
- E14.2 (observé) avec `getByRole` au lieu de `findByRole`, « affiche le catalogue » échoue direct (54 ms), `getBy` cherche une fois et la réponse MSW est pas arrivée. `findBy` réessaie jusqu'à 1 s
- E14.3 (observé) avec la clé sans les filtres seul « filtre par genre et écrit le filtre dans l'URL » échoue : « 2 livres » n'apparaît jamais (le cache renvoie l'ancienne liste). « Relit le filtre depuis l'URL » passe quand même. Un test protège que contre ce qu'il fait vraiment, celui-ci change le filtre pendant la session
- E14.4 (observé) les 2 tests de connexion échouent : « [MSW] Error: intercepted a request without a matching request handler: • POST /api/login … If you still wish to intercept this unhandled request, please create a request handler for it. » (option `onUnhandledFrame: "error"` de `server.listen()`)
- E14.5 (observé) avec `toISOString()` dans `toIsoDate` et Paris, 2 tests échouent : « toIsoDate garde le jour local… » (`2025-12-31` au lieu de `2026-01-01`) et « addDays… » (`2026-12-15` au lieu de `2026-12-16`). Sans `env: { TZ }` et avec `TZ=UTC` les 25 passent bug compris (heure locale = UTC). Un test de dates dépend du fuseau, vert chez un, rouge chez l'autre ou en CI
- E14.6 (observé) avec `server.resetHandlers()` en commentaire les 25 passent quand même (hasard d'ordre, le test d'après le 500 est la fiche 404). J'ai ajouté une copie de « affiche le catalogue » après le test 500 : elle échoue (`Unable to find role="heading" and name "Dune"`), le handler 500 de `server.use` est resté actif. Risque : un test dépend de l'ordre. (Chaque fichier a son serveur, la fuite reste ds le fichier)
- Q14.1 `vi.mock` remplace nos fonctions d'API, plus de `fetch`, d'URL construite (`?genre=sf&_page=…`), de lecture des 404/409/500 ni de validation Zod, alors que c'est là que les bugs sont. MSW intercepte au niveau réseau, tout notre code tourne pour de vrai
- Q14.2 rôle et label = ce que perçoit l'utilisateur et le lecteur d'écran, donc ça teste aussi l'accessibilité. Les classes CSS changent (l'étape 13 les a toutes changées sans casser un test). `data-testid` existe que pr le test
- Q14.3 le cache est un état partagé, avec 1 seul QueryClient un test trouverait les données du précédent et le résultat dépendrait de l'ordre. Un client neuf (avec `retry: false`) donne un départ vide
- Q14.4 unitaires : `format.test.ts`, `schemas.test.ts`, `search.test.ts`. Intégration (vrai routeur et vrai React Query, MSW et jsdom) : CatalogPage, LoginPage, AdminPage, LoansPage. Reste pr Playwright : vrai json-server et base, vrai navigateur (CSS, mode sombre, mise en page, portail de la modale), chargement différé de l'admin ds le build, rechargement au retour sur l'onglet, `localStorage` après rechargement complet, clavier de bout en bout

## Étape 15 : Bonus

Validation (Vitest) : 29 tests passent, typecheck, lint (0 warning) et build verts. Pas faits : B2, B3, B4, B6, B7 (B3 et B4 demandent d'installer des paquets)

### B1 : recherche fluide (debounce)

- `TitleSearch` garde la saisie ds un state local et écrit dans l'URL après 300 ms sans frappe. Minuteur ds un `useRef`, relancé à chaque lettre, annulé par un effet si on quitte la page
- quand l'URL change sans le champ (lien, Précédent) le champ suit, fait pendant le rendu en comparant avec la dernière valeur reçue
- mesure (observé) : le test compte les `GET /api/books` en tapant « fond », 5 sans debounce et 2 avec. Le test échoue si on remet l'écriture immédiate (« expected 5 to have a length of 2 »), et celui de synchro échoue si on retire la mise à jour du champ
- debounce plutôt que `useDeferredValue` : ce dernier lisse l'affichage mais réduit pas les requêtes, et c'est le réseau qu'on veut épargner

### B5 : pluriels avec `Intl.PluralRules`

- `shared/lib/plural.ts` choisit la forme selon le français, utilisé pr « N livre(s) » et « emprunt(s) »
- observé (Node) : `new Intl.PluralRules("fr").select(0)` vaut `"one"` donc « 0 livre », en anglais `"other"` donc « 0 books ». Le français a aussi `"many"` pr 1 000 000 (« 1 000 000 de livres »), `plural` prend la forme plurielle sauf si on lui en donne une autre. 1,5 est `"one"` en français, `"other"` en anglais

### B2 : liste infinie (« Nouveautés »)

- route `/nouveautes` + lien ds la nav. `NewBooksPage` utilise `useInfiniteQuery` avec `bookQueries.newBooks()` : paquets de 8, `_sort=-year`, pagination json-server (`_page`, `_per_page`), page suivante tant que `pageParam < pages`
- « Charger plus » désactivé pendant le chargement, disparaît à la dernière page
- fichiers : `features/books/routes/NewBooksPage.tsx` (+ test), `api/books.ts`, `api/queries.ts`, `app/router.tsx`, `app/RootLayout.tsx`, `test/handlers.ts` (`addBooks`)

### B3 : test de bout en bout (Playwright)

- `playwright.config.ts` (`testDir: "e2e"`, `baseURL` 5173, réutilise l'API et vite s'ils tournent) et `e2e/emprunt.spec.ts` : connexion de Tom, emprunt de « Fondation », vérif ds « Mes emprunts », retour. Base remise à la graine avant chaque test et à la fin. `npm run e2e`
- Vitest ignore `e2e/` (`test.exclude`), `tsconfig.node.json` couvre la config et e2e

### B4 : notifications (sonner)

- composant shadcn `shared/ui/sonner.tsx`, thème reçu en prop (`shared/` dépend pas de la feature `theme`, pas de `next-themes`). `<Toaster theme={theme} />` monté une fois ds `App`
- toasts succès et erreur ds les mutations (`useBorrowBook`, `useReturnBook`, `useCreateBook`). ISBN déjà pris : que l'erreur du champ

### B6 : monitoring des erreurs

- `server.mjs` : `POST /errors` log en console, garde les 100 derniers en mémoire, répond 201
- `app/RouteError.tsx` affiche l'erreur comme avant et l'envoie une fois ds un `useEffect` (`message`, `stack`, `url`, `date`). 404 pas signalées, échecs d'envoi ignorés

### B7 : MSW dans le navigateur

- `npx msw init public --save` (`public/mockServiceWorker.js`). `src/test/browser.ts` fait `setupWorker(...handlers)` avec les handlers des tests
- `main.tsx` le charge en import dynamique si `import.meta.env.DEV && VITE_MOCK === "true"` avant le rendu. `npm run dev:mock`. `VITE_MOCK` déclaré ds `env.d.ts`
