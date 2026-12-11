# TP Médiathèque : réponses

Lien du repo : https://github.com/Samuel-DD07/mediatheque

observé = testé en vrai, à faire en cours = faut les DevTools

## Étape 0 : Créer le projet

- E0.1 (observé) la page s'affiche quand même, vite enlève les types sans vérifier. `typecheck` et `build` plantent avec `TS2322: Type 'string' is not assignable to type 'number'`
- E0.2 (observé) `import.meta.env.API_URL` vaut `undefined`, vite expose que les `VITE_`. Évite de mettre une variable serveur ds le bundle
- E0.3 (observé) le 2e `npm run dev` refuse (« Found another Vite dev process »). Avec `strictPort: true` erreur de port, sans vite passe au 5174
- E0.4 (observé avec curl) `localhost:3001/users` et `localhost:5173/api/users` font tous les deux `403 {"error":"forbidden"}`, le proxy relaie. `POST /api/login` avec lea donne 200 sans mot de passe
- E0.5 (observé avec curl, DevTools à faire en cours) `--delay 2000` donne environ 2,02 s, ds Timing c'est « Waiting for server response »
- Q0.1 2 origines donc CORS et URL en dur. Avec le proxy le front appelle `/api` sur sa propre origine. En prod même domaine (nginx) ou CORS + `VITE_API_URL`
- Q0.2 vite résout les imports pr le bundle, TypeScript pr les types. Sans l'alias vite la page plante, sans `paths` `tsc` dit `Cannot find module '@/…'`
- Q0.3 critère : le code part-il ds l'appli livrée. `react` et `zod` en `dependencies`, `tailwindcss` et `json-server` en `devDependencies`
- Q0.4 `vite build` seul vérifie pas les types, `tsc -b` oui et le `&&` stoppe si ça échoue
- Q0.5 non, tout `VITE_` est en clair ds le JS du navigateur. Faut un petit backend qui ajoute la clé

## Étape 1 : Le domaine, typé et validé

Validation (observé) : `check-db.ts` donne 30 livres valides, 0 refusés, sur `db-corrompu.json` 3 refusés (n°2, 5, 10)

- E1.1 (observé) `TS2741: Property 'poesie' is missing` sur `GENRE_LABELS`, ajouter un genre oblige à compléter
- E1.2 (observé) `TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled`, un `enum` génère du JS
- E1.3 (observé) sans `as const` `Genre` devient `string`, `tsc` dit rien et `satisfies` vérifie plus rien
- E1.4 (observé) n°2 a `"year": "1857"` en chaîne, `z.number()` la refuse. Les 2 autres : n°5 genre `"poesie"`, n°10 plus de `author`
- E1.5 (observé, `TZ=Europe/Paris`) `toISOString().slice(0, 10)` donne `"2025-12-31"` au lieu de `"2026-01-01"` (conversion UTC). `getFullYear`, `getMonth`, `getDate` ok
- E1.6 (observé) `parse({})` lève une `ZodError`, `safeParse({})` renvoie `{ success: false }` avec 8 problèmes. `safeParse` quand on gère l'échec soi-même
- Q1.1 `Book` vient de `z.infer`, la règle est écrite une fois au lieu de type et prédicat en double
- Q1.2 `id`, `borrowedBy` et `dueDate` sont gérés par le serveur, sinon un client choisit son id
- Q1.3 JSON a pas de type date, `"2026-12-09"` est standard et sans fuseau caché
- Q1.4 formateur `Intl` créé une fois au chargement, coûteux sinon. `new Date("2026-12-09")` = minuit UTC donc le 8 à l'ouest, d'où `timeZone: "UTC"`
- Q1.5 non, `Record<string, string>` laisse passer un oubli et `GENRE_LABELS.sff` vaut `undefined`. `satisfies` vérifie sans élargir

## Étape 2 : Composants et listes

Validation (Playwright) : 6 cartes, pastilles, console vide

- E2.1 (observé) warning `unique "key" prop` et lint `jsx-key`, la key sert à React pr reconnaître les cartes
- E2.2 (observé) avec `[]` la page affiche « 0 », faut `books.length > 0 && …`
- E2.3 (observé) chaque titre finit par « * * », `StrictMode` rend 2 fois et la mutation de prop s'applique 2 fois. Un composant doit être pur
- E2.4 (observé) `Property 'bookCard' does not exist on type 'JSX.IntrinsicElements'`, minuscule = balise HTML
- E2.5 (observé) TS refuse : `Property 'children' is missing`. Pr le rendre facultatif `children?: ReactNode`
- Q2.1 6 composants (`App`, `Panel`, `BookGrid`, `BookCard`, `GenreBadge`, `Availability`), 6 instances de `BookCard`, 39 éléments DOM
- Q2.2 `Availability` lit que `borrowedBy` et `dueDate`, `Pick` dit juste ça, testable sans livre complet
- Q2.3 la key relie instance et livre. L'index c'est une position, si on filtre React garde le state de l'ancienne carte (cf E3.3)
- Q2.4 mobile first : `grid` 1 colonne, `sm:grid-cols-2` dès 640 px, `lg:grid-cols-4` dès 1024 px. Vérifié 1, 2 et 4 colonnes

## Étape 3 : State, événements, valeurs dérivées

Validation (Playwright) : « dun » ne garde que Dune, « sf » donne 2 livres et se combine avec le tri

- E3.1 (observé) le clic fait rien, variable locale = pas de rendu. Lint `immutability: Cannot reassign variable after render completes`
- E3.2 (observé) on voit l'ancienne valeur, la console affiche `""` puis `"d"`. La prop est une photo figée du rendu
- E3.3 (observé) j'ouvre la 1re carte, je trie « Plus récents » et c'est Dune, nouvelle 1re, qui est ouverte. Avec `key={index}` React garde le state de l'instance 0
- E3.4 (lint observé, DevTools à faire en cours) `set-state-in-effect: Calling setState synchronously within an effect`. 2 rendus par frappe avec un écran faux entre les deux
- E3.5 (observé) sans Compiler taper « du » vide la page : `Rendered fewer hooks than expected` (`BookCard` appelé comme fonction). Avec le Compiler pas de plantage mais le code reste faux
- E3.6 (à faire en cours) attendu : badge « Memo ✨ » ds Components, disparaît si on commente le plugin
- Q3.1 les filtres servent à 2 composants frères, le state vit ds leur parent commun `App`
- Q3.2 ouvrir une carte concerne qu'elle, state local `showDetails`
- Q3.3 `{ ...filters, ...changes }` utilise la valeur figée, 2 changements ds le même événement et le 2e écrase le 1er. La forme fonctionnelle reçoit le dernier état
- Q3.4 `as Genre` vérifie rien, `"poesie"` entrerait ds le state. `parseGenre` vérifie et retombe sur `"tous"`

## Étape 4 : Charger à la main

Validation (Playwright) : 30 livres, « Science-fiction » envoie `?_sort=title&genre=sf` et affiche 6. API arrêtée : « Le serveur ne répond pas (erreur 502). » + « Réessayer ». Lint : 1 warning `set-state-in-effect` attendu

- E4.1 (observé) 2 requêtes au chargement, `StrictMode` monte/démonte/remonte en dev. `ignore` passe à `true` donc seule la 2e réponse compte
- E4.2 (observé) `TS2345: … '() => Promise<() => void>' is not assignable to … 'EffectCallback'`, un effet renvoie rien ou un nettoyage, pas une Promise
- E4.3 (observé, `--jitter 2000`) sans `ignore` 3 essais sur 4 montrent les bandes dessinées alors que le menu dit « Essai », la réponse lente arrive en dernier. Avec `ignore` 3 sur 3 corrects
- E4.4 (observé) avec `/bookz` : « Introuvable (erreur 404). ». Sans `!response.ok` le `{}` serait refusé par Zod et on perd le 404
- E4.5 (observé) « Réponse inattendue du serveur », un seul livre invalide fait refuser toute la liste. Mêmes 3 erreurs que check-db.ts mais positions différentes (`[0]`, `[19]`, `[23]`) car triée par titre
- E4.6 (observé) lint `exhaustive-deps: missing dependency: 'genre'`. Changer de genre lance aucune requête, les 30 livres restent
- Q4.1 3 states séparés permettent `isLoading` + `error` + `books` ensemble. L'union discriminée autorise un seul état
- Q4.2 `setState` synchrone ds l'effet = rendus en cascade, compromis assumé, TanStack Query le fera disparaître
- Q4.3 oui, revenir sur un genre relance la requête et réaffiche « Chargement… ». Manque : cache, annulation (`AbortController`), retry, rafraîchissement, partage entre composants
- Q4.4 pr réagir selon l'erreur : 404 « Ce livre n'existe pas. », 409 `already_borrowed` ou `loan_limit`, `isbn_taken` sur le champ ISBN, 401 vs panne

## Étape 5 : TanStack Query

Validation (Playwright) : comme l'étape 4, lint propre. Devtools à vérifier en cours

- E5.1 (observé) sans le genre ds la clé, sf puis bd lance aucune requête, même clé = même entrée en cache. Le linter du projet dit rien
- E5.2 (observé) erreur après environ 7,5 s : 3 retries à 1, 2, 4 s, 5 requêtes avec `StrictMode`. Réglable avec `retry` et `retryDelay`
- E5.3 (observé) retour sur « sf » : pas de « Chargement… », les 6 livres viennent du cache mais une requête part quand même, `staleTime` vaut 0
- E5.4 (observé) au retour sur l'onglet une requête repart (`refetchOnWindowFocus`). Avec `staleTime: 10_000` rien avant 10 s
- E5.5 (observé) 1 seule requête, `BookTotal` et le catalogue ont la même clé donc Query fusionne
- E5.6 (observé, `--jitter 2000`) le problème revient pas, 4 sur 4 corrects, chaque réponse va ds sa clé
- Q5.1 disparus : `ignore` (remplacé par les clés), l'union (par `status`, `isPending`…), `attempt` (par `refetch()`)
- Q5.2 `isPending` : aucune donnée pr cette clé. `isFetching` : requête en cours. Retour sur sf : `isFetching` vrai, `isPending` faux
- Q5.3 `staleTime` = durée fraîche (0 par défaut), `gcTime` = durée en cache sans usage (5 min). Long `staleTime` dangereux pr la dispo d'un livre
- Q5.4 clé et fonction définies une fois, pas de faute de frappe. `queryOptions` garde le type et sert pr `prefetchQuery`, `invalidateQueries`, `setQueryData`

## Étape 6 : React Router, une URL par écran

Validation (Playwright) : `/` redirige vers `/catalogue`, la fiche ouvre `/catalogue/12`, `/catalogue/999` « Ce livre n'existe pas. », `/nimportequoi` « Page introuvable »

Écart : react-router v8 (8.5.3), même API qu'en v7. Le `QueryClient` ne retente plus les 4xx, sinon la 404 met 7 s

- E6.1 (observé) avec `<a href>` requête Document, tout recharge et le `QueryClient` repart de zéro. Avec `Link` aucune
- E6.2 (observé) sur `/catalogue` que l'en-tête, `<main>` vide. `<Outlet />` = où s'affiche la route enfant
- E6.3 `bookId` est `string | undefined`, le routeur relie pas composant et route, et l'URL est une chaîne tapée
- E6.4 (observé) après « sf », fiche, retour : genre revenu à « Tous les genres ». Le filtre est un state de `CatalogPage` démonté, l'URL le contient pas
- E6.5 (observé) non, « Chargement du livre… » réapparaît pas, la fiche est en cache sous `["books","detail","10"]`
- Q6.1 2 niveaux : racine `/` avec `RootLayout`, puis `catalogue/:bookId` ds l'`<Outlet />` avec `bookId = "12"`. `*` seulement si rien d'autre
- Q6.2 le routeur contient l'état de navigation, ds un composant chaque rendu en créerait un. Créé une fois comme le `queryClient`
- Q6.3 `NavLink` = `Link` qui sait s'il est actif. `useNavigate` pr naviguer depuis le code
- Q6.4 `replace` remplace `/` ds l'historique, sinon précédent ramène sur `/` qui redirige et on est bloqué

## Étape 7 : L'URL est un état, la pagination par le serveur

Validation (Playwright) : `?genre=sf&sort=-year` affiche 6 livres de Neuromancien à La Machine à explorer le temps. `/catalogue` : 30 livres, « Page 1 sur 4 », « Suivante » donne `?page=2`

Choix : le champ « Titre » affiche la saisie brute, pas `search.q`, à cause du `trim()` qui mangerait l'espace tapé

- E7.1 (observé) `/catalogue?genre=sf` à froid rouvre le catalogue filtré, précédent depuis une fiche ramène `?genre=sf`. Mais « ← Retour au catalogue » perd le filtre
- E7.2 (observé) avec `genre=poesie&page=-3&sort=prix` chaque valeur invalide prend son défaut. Sans `.catch` page blanche (`ZodError` au chargement du module), avec `.default("tous")` `RouteError` liste les problèmes
- E7.3 (observé) avec `replace: true` un seul précédent revient à `/catalogue`, avec `false` chaque lettre est une entrée. Je garde `true`
- E7.4 (observé, `--delay 800`) avec `keepPreviousData` la grille garde la page 1 à demi-transparente puis page 2. Sans, tout disparaît pour « Chargement… » et « Suivante » se dérobe
- E7.5 (observé) avec la clé `[...all(), "list"]` l'URL change mais aucune requête part, grille à 30 livres. Pire qu'à l'étape 5, l'écran contredit l'URL en silence
- E7.6 (observé) taper « fondation » = 9 requêtes, seule la dernière sert
- Q7.1 l'URL est une entrée externe comme une réponse d'API. Avec Zod le code reçoit un `CatalogSearch` sûr, `.catch` donne le défaut
- Q7.2 la page 3 n'a plus de sens quand la liste change, page vide sinon, et on veut voir le début des résultats
- Q7.3 client : instantané, hors ligne, mais télécharge tout. Serveur : que la page. Client suffit jusqu'à quelques centaines ou 1 ou 2 mille livres légers
- Q7.4 chaque frappe change la clé, `useSuspenseQuery` suspendrait et le fallback remplacerait tout, champ compris (clignote, perd le focus). `placeholderData` ne s'y applique pas

## Étape 8 : Ranger par feature

Validation (Playwright) : comme l'étape 7, lint, typecheck et build passent

Rangement : `domain/book.ts` devient `features/books/api/schemas.ts`, `SORTS` va ds `features/books/search.ts`. `NotFound` reste ds `app/` jusqu'à l'étape 9

Écart `.oxlintrc.json` : le motif `@/features/*/*` du sujet bloque pas `@/features/books/api/queries` (`*` traverse pas les `/`). J'ai mis `@/features/*/**` et `@/features/**`, `@/app/**` pr shared

- E8.1 (observé) `'@/features/books' import is restricted … shared/ ne dépend d'aucune feature`
- E8.2 (observé) avec la règle du sujet aucun message (le trou). Avec `@/features/*/**` : `import is restricted … Importer une autre feature par son index.ts`. Corrigé avec `from "@/features/books"`
- E8.3 (observé) refusé, même message, la règle voit un chemin profond par l'alias. Voulu : en interne chemins relatifs
- Q8.1 par feature tout ce qui change ensemble est ensemble, supprimer = un dossier. Par type faut chercher partout et on oublie un truc
- Q8.2 `shared/` est la base, s'il dépendait d'une feature la flèche irait ds les 2 sens. Sens : app → features → shared
- Q8.3 le linter : l'entrée est `features/books/index.ts`, on peut réécrire `api/books.ts` sans toucher personne

## Étape 9 : Charger avec la navigation, Suspense et erreurs

Validation (Playwright) : fiche sans « Chargement du livre… », `/catalogue/999` « Page introuvable » + « Ce livre n'existe pas. », `/xyz` « Cette adresse ne mène nulle part. »

Ajouts : `staleTime: 10_000` ds le `QueryClient` (E9.2 le suppose). Barre en `bg-sky-700` (`bg-primary` vient avec shadcn). « Retour au catalogue » garde les filtres via `state` relu avec Zod

- E9.1 (observé, `--delay 1500`) le catalogue reste affiché avec la barre fine en haut, URL encore `/catalogue`, fiche d'un coup après 1,6 s. `GET /books/4` part 30 ms après le clic
- E9.2 (observé) le survol envoie `GET /books/10`, un clic ds la seconde d'après n'en envoie pas d'autre. 20 s plus tard une requête repart en fond (`staleTime: 10_000`)
- E9.3 (observé) avec `throw new Error("boom")` l'en-tête reste et « boom » remplace la page. Sans `errorElement` ds la route sans path tout l'écran devient « boom »
- E9.4 (observé, `--delay 1500`) oui ça marche mais on perd : requête dès le clic, barre de progression, vraie 404 (`ErrorView` générique « Introuvable (erreur 404). »)
- Q9.1 `useEffect` : après le 1er rendu, cascade possible. `useQuery` : pendant le rendu. Loader : dès le clic, avec préchargement au survol
- Q9.2 le cache est partagé et invalidé par les mutations. `useLoaderData` = donnée figée, pas de `staleTime`, 2 chargements du même livre
- Q9.3 `data` est `Book` et pas `Book | undefined` : `useSuspenseQuery` suspend, et lève l'erreur vers l'`errorElement`
- Q9.4 le catalogue change de clé à chaque frappe, `useSuspenseQuery` remplacerait la page (Q7.4). La fiche a une seule donnée par URL

## Étape 10 : L'état global, la session et le thème

Validation (Playwright) : `/emprunts` déconnecté renvoie vers `/login?redirect=%2Femprunts`, après connexion de Léa retour sur `/emprunts`. Session et thème sombre survivent au rechargement

Choix : `safeRedirect` en schéma Zod (`refine` + `.catch("/catalogue")`), refuse aussi `/\exemple.com`. Échec autre que 401 : « La connexion a échoué, réessayez. »

- E10.1 (observé) connecté, `/emprunts` affiche « Maximum update depth exceeded », `getSnapshot should be cached`. Le sélecteur renvoie un nouvel objet à chaque appel. `useShallow` ou plus simple `s.user`
- E10.2 (contenu observé, manipulation à faire en cours) `mediatheque-auth` contient `{"state":{"user":{…"role":"member"}},"version":0}`. Avec `"admin"` Léa reste connectée et le store la croit admin. Faut que l'API vérifie les droits elle-même, le contrôle client c'est du confort
- E10.3 (observé) avec `"superadmin"` la session disparaît au rechargement, `merge` fait `safeParse` qui échoue donc `user: null`
- E10.4 (observé) l'e-mail est vidé après l'échec, React 19 reset le formulaire. `defaultValue={state.email}` le ramène
- E10.5 (contrôle observé, version cassée à faire en cours) dans `SubmitButton` le bouton affiche « Connexion… » et est désactivé. Dans `LoginPage` jamais : `useFormStatus` lit le `<form>` parent
- E10.6 (observé) avec `?redirect=https://example.com` (et `//example.com`) on arrive sur `/catalogue`, évite la redirection ouverte
- Q10.1 état client global, pas serveur. Un Context re-rendrait tous les consommateurs. Zustand : sélecteurs, pas de Provider, `persist`
- Q10.2 le localStorage est modifiable (DevTools, extension, XSS, vieille version). Sans validation un objet mal formé plante l'appli au démarrage
- Q10.3 cookie `httpOnly` (+ `Secure`, `SameSite`) : le JS le lit pas, XSS peut pas le voler. Prix : CSRF
- Q10.4 2 champs et 1 erreur serveur, les Actions React 19 suffisent. React Hook Form vaut le coup avec beaucoup de champs (étape 12)
- Q10.5 oui, l'effet synchronise avec un système extérieur (classe `dark` de `<html>`). En E3.4 il recopiait une valeur calculable

## Étape 11 : Emprunter et rendre, les mutations

Validation (Playwright) : Tom emprunte « Fondation », compteur de 2 à 3, « Rendre » le retire direct. Léa au 4e emprunt : « Vous avez déjà 3 emprunts : rendez un livre d'abord. »

Choix : `useBorrowBook` invalide ds `onSettled` (justifié par E11.2). `onSettled` de `useReturnBook` renvoie pas la promesse, sinon environ 7 s de retries API arrêtée

- E11.1 (observé) sans `onSuccess` la fiche dit encore « Disponible », rien n'a changé 11,5 s après. Corrigé qu'au retour sur l'onglet (après le `staleTime`)
- E11.2 (observé) « Quelqu'un vient d'emprunter ce livre. » s'affiche mais avec `onSuccess` la fiche dit encore « Disponible ». Avec `onSettled` rechargée même après l'échec
- E11.3 (observé) avec `--delay 2000` le livre disparaît en moins de 50 ms (optimiste). API arrêtée : il revient avec « Le retour a échoué : le livre est revenu dans la liste. »
- E11.4 (observé) sans `onError`, API arrêtée, le livre ne revient pas et le compteur passe à 1. `onSettled` suffit pas, le rechargement échoue aussi. Seule la photo de `onMutate` permet de revenir
- E11.5 (observé) avec `splice` le retour arrière marche plus, il modifie le tableau d'origine qui est aussi la photo `previous`. Immuabilité du module 1 (`filter`)
- E11.6 (observé en partie) sans `disabled`, un double-clic envoie 2 PATCH, le 2e reçoit un 409 `already_borrowed`. Donc `disabled` pendant la mutation
- Q11.1 le nb d'emprunts est une donnée serveur, en Zustand ce serait une copie à tenir à jour. Zustand = état client
- Q11.2 toutes les entrées dont la clé commence par `["books"]` : pages, fiches, emprunts. Périmées, mais seules les actives sont rechargées direct
- Q11.3 rendre réussit presque toujours. L'emprunt échoue pr des raisons normales, afficher « emprunté » puis retirer = fausse promesse
- Q11.4 `cancelQueries` arrête un chargement en cours, sinon il écraserait la mise à jour optimiste (clignote et ment)
- Q11.5 le serveur dit ce qui s'est passé (code), le client choisit comment le dire et réagit au code sans comparer des phrases

## Étape 12 : Le formulaire d'administration

Validation (Playwright) : admin voit « Administration ». Ajouter « Les Fourmis » ouvre sa fiche. Formulaire vide : 4 erreurs. Léa ne voit pas le lien et `/admin` la renvoie sur `/catalogue`

Choix : `<select>` « Genre » écrit à la main, `Field` gère que des `<input>`. `register(...)` passé par décomposition, React 19 transmet `ref` donc pas de `forwardRef`

- E12.1 (observé) sans `valueAsNumber` : « Année obligatoire » et aucun POST. Un `<input>` donne toujours une chaîne, même piège que E1.4
- E12.2 (observé) ISBN existant : « Cet ISBN est déjà au catalogue », 409 `isbn_taken` placé avec `setError`. Mauvaise clé (…338) : « Clé de contrôle invalide », aucun POST (`refine` côté client)
- E12.3 (observé) avec `mutate` et `--delay 2000` le bouton n'est pas désactivé (`mutate` renvoie pas de promesse), 2 POST. Avec `mutateAsync` (code rendu) 1 seul POST
- E12.4 (à faire en cours, React DevTools) attendu : une frappe dans « Titre » rend rien, ds la recherche chaque frappe rend la page. RHF non contrôlé, la recherche est contrôlée par l'URL
- E12.5 (observé via les requêtes, Réseau à faire en cours) admin : fichier à part `AdminPage-….js` de 41 kB au 1er passage. Léa : aucun fichier, `RequireAuth` redirige avant le `import()`
- E12.6 (observé) clic sur « Titre » met le focus (`htmlFor`). Après erreur `aria-invalid="true"` et `aria-describedby`, sinon on sait pas pourquoi
- Q12.1 un seul endroit : `schemas.ts`, `.min(1450, …)` devient `.min(1500, …)`. Côté serveur faut changer sa règle aussi (`server.mjs` importe pas le schéma)
- Q12.2 le client est chez l'utilisateur, n'importe qui peut POST avec `curl`. Client = confort, serveur = vraie protection, l'unicité dépend de données que lui seul a
- Q12.3 connexion : 2 champs, Actions React 19 suffisent. Ajout de livre : 5 champs, conversion en nombre, erreurs serveur sur un champ, RHF. Coût (41 kB) payé que par l'admin

## Étape 13 : Style et composants, Tailwind et shadcn/ui

Validation (Playwright, captures) : « Nouveau livre » ouvre une modale, Échap la ferme, créer un livre ferme la modale et ouvre la fiche. En sombre fond `oklch(0.205 0 0)`

Choix : shadcn installe le paquet `cn`, `shared/lib/utils.ts` le réexporte. Modale en `DialogTrigger asChild` (sinon focus perdu, E13.2). « Close » traduit en « Fermer ». Couleurs fixes remplacées par les variables du thème. Build : fichier principal 500,5 kB, pas une erreur

- E13.1 (observé) le contenu de la modale est sous `<body>` (portail) mais `BookForm` trouve le `QueryClient` : un portail déplace le DOM, pas l'arbre React
- E13.2 (observé) focus ds le 1er champ, Tab reste piégé ds la modale, Échap ramène le focus sur « Nouveau livre ». Avec un simple `onClick` il revenait sur `body`
- E13.3 (observé en DOM pur, version JSX à faire en cours) un `fixed; inset: 0` ds un parent avec `transform` couvre que 1100 × 80 px. Déplacé ds `body` : 1100 × 760 px
- E13.4 (observé) `cn("px-2 text-sm", "px-4")` donne `"text-sm px-4"`. La concaténation garde les 2, c'est l'ordre du CSS qui décide
- E13.5 (à faire en cours, Lighthouse) pas lancé. Corrigé par anticipation : « Disponible » passe en `emerald-400` en sombre
- Q13.1 avantage : le code est à nous, on modifie sans attendre. Inconvénient : un fix de shadcn arrive pas avec `npm update`, faut le reporter à la main
- Q13.2 Radix (headless) = comportement sans apparence. MUI = comportement et apparence, surcharger est pénible. shadcn = Radix + style Tailwind copié chez nous
- Q13.3 styled-components calcule le CSS à l'exécution (coût, mal adapté au rendu serveur). Tailwind sort un CSS fixe au build

## Étape 14 : Tests, Vitest, Testing Library et MSW

Validation (observé) : 25 tests ds 7 fichiers en 1,5 s environ, typecheck, lint et build verts

Choix : mini-serveur MSW (`src/test/handlers.ts`) avec 4 livres, `resetBooks()` après chaque test. `onUnhandledFrame: "error"`. Fuseau fixé à `Europe/Paris` ds `vite.config.ts`

- E14.1 (observé) sans `retry: false` un test échoue : « affiche une erreur si le serveur répond 500 », React Query refait 3 essais et `findBy` abandonne à 1 s
- E14.2 (observé) avec `getByRole` « affiche le catalogue » échoue direct (54 ms), `getBy` cherche une fois. `findBy` réessaie jusqu'à 1 s
- E14.3 (observé) avec la clé sans les filtres seul « filtre par genre et écrit le filtre dans l'URL » échoue (cache ancien). Un test protège que contre ce qu'il fait vraiment
- E14.4 (observé) les 2 tests de connexion échouent : `[MSW] Error: intercepted a request without a matching request handler: POST /api/login`
- E14.5 (observé) avec `toISOString()` et Paris, 2 tests échouent (`2025-12-31` au lieu de `2026-01-01`, `addDays` `2026-12-15` au lieu de `2026-12-16`). Avec `TZ=UTC` les 25 passent bug compris
- E14.6 (observé) sans `server.resetHandlers()` les 25 passent (hasard d'ordre), mais une copie de « affiche le catalogue » après le test 500 échoue : le handler 500 est resté actif
- Q14.1 `vi.mock` remplace nos fonctions d'API, plus de `fetch`, d'URL, de 404/409/500 ni de Zod, là où sont les bugs. MSW intercepte au réseau
- Q14.2 rôle et label = ce que perçoit l'utilisateur (teste aussi l'accessibilité). Les classes CSS changent, `data-testid` existe que pr le test
- Q14.3 le cache est un état partagé, 1 seul `QueryClient` = résultat dépend de l'ordre. Un client neuf (`retry: false`) donne un départ vide
- Q14.4 unitaires : `format`, `schemas`, `search`. Intégration : CatalogPage, LoginPage, AdminPage, LoansPage. Playwright : vrai json-server, CSS, mode sombre, portail, chargement différé de l'admin, `localStorage`, clavier

## Étape 15 : Bonus

Validation (Vitest) : 29 tests, typecheck, lint et build verts. Pas faits : B2, B3, B4, B6, B7

### B1 : recherche fluide (debounce)

`TitleSearch` garde la saisie ds un state local et écrit dans l'URL après 300 ms sans frappe. Mesure (observé) : en tapant « fond » 5 requêtes sans debounce, 2 avec. `useDeferredValue` lisse l'affichage mais réduit pas les requêtes

### B2 : liste infinie (« Nouveautés »)

route `/nouveautes`, `NewBooksPage` avec `useInfiniteQuery`, paquets de 8, `_sort=-year`, bouton « Charger plus » qui disparaît à la dernière page

### B3 : test de bout en bout (Playwright)

`e2e/emprunt.spec.ts` : connexion de Tom, emprunt de « Fondation », vérif ds « Mes emprunts », retour. `npm run e2e`, Vitest ignore `e2e/`

### B4 : notifications (sonner)

composant shadcn `shared/ui/sonner.tsx`, `<Toaster theme={theme} />` ds `App`, toasts succès et erreur ds les 3 mutations

### B5 : pluriels avec `Intl.PluralRules`

`shared/lib/plural.ts` pr « N livre(s) » et « emprunt(s) ». (observé, Node) `select(0)` vaut `"one"` en français (« 0 livre »), `"other"` en anglais (« 0 books »)

### B6 : monitoring des erreurs

`server.mjs` : `POST /errors` log et garde les 100 derniers. `RouteError.tsx` envoie l'erreur une fois ds un `useEffect`, 404 ignorées

### B7 : MSW dans le navigateur

`npx msw init public --save`, `src/test/browser.ts` avec `setupWorker`, chargé par `main.tsx` si `VITE_MOCK === "true"`. `npm run dev:mock`
