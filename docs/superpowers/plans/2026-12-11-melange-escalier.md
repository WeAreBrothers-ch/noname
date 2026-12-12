# Mélange au clic, mur assombri, infos en escalier : plan d’implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** remplacer les cases de `/infos/` par des blocs de texte en escalier calés sur le mur, assombrir le mur sur les infos, et faire arriver les infos brouillées de signes de couleur au passage vers elles.

**Architecture:** le placement (pur) remplace le rangement ; le calage du mur est gardé et renommé ; le mélange est un calque `<canvas>` temporaire au-dessus de la page, nourri par un tirage pur et par la mesure des lettres ; l'assombrissement est du CSS.

**Tech Stack:** TypeScript 7 (strict), DOM et Canvas 2D sans dépendance, CSS, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-11-melange-escalier-design.md`

## Global Constraints

- TypeScript strict, zéro `any`, zéro `console.log`, zéro code mort, fichiers < 200 lignes, noms en français.
- Les commentaires d'en-tête de fichier disent ce que fait le fichier et la demande d'Eliott qui l'a motivé (convention du projet).
- Pas de commit sans demande d'Eliott (CLAUDE.md global) : les étapes « Commit » de la méthode sont remplacées par `npm run build` vert.
- Valeurs : mélange 900 ms, effacements entre 120 et 900 ms, décalage ± 6 % de la taille du texte, environ une lettre sur cinq sans frappe, signes `! ? # * / « » -`, six teintes vives ; mur à 0,15 en 600 ms ; zone de onze colonnes au plus ; retrait `f(i) = frac(0,5 + i × 0,618)`.
- Sous `prefers-reduced-motion: reduce` : aucun mélange, assombrissement instantané.

## Review Focus

1. Deux passages rapides accueil → infos → accueil → infos : un seul calque, aucun reste à l'écran (test : `calque` remplacé et retiré ; vérifié à la main dans le rendu).
2. Une soirée passée cachée par `fraicheur.ts` (`hidden`) ne prend pas de rangée dans l'escalier (test : `placerEnEscalier` ne reçoit que les blocs visibles, vérifié dans `escalier.ts`).
3. Un bloc plus large que la zone (téléphone, texte long) : retrait 0, jamais de débordement (test dans `placement.test.ts`).
4. Les liens restent cliquables pendant le mélange (calque `pointer-events: none` ; vérifié dans le rendu).
5. Chargement direct de `/infos/` : pas de mélange, mur déjà assombri, sans transition visible (vérifié dans le rendu).

---

### Task 1 : le placement en escalier

**Files:**
- Create: `src/navigateur/placement.ts`
- Create: `tests/placement.test.ts`
- Delete: `src/navigateur/rangement.ts`, `tests/rangement.test.ts`

**Interfaces:**
- Produces: `export function retraitsEnEscalier(largeurs: readonly number[], colonnes: number, telephone: boolean): number[]`, la colonne de départ de chaque bloc, comptée depuis 0 dans la zone.

- [ ] **Step 1: tests**, `describe("l'escalier des infos")` :
  - « reste dans la zone » : pour toutes largeurs de 1 à 11 et zones de 5 à 11, `retrait + largeur <= colonnes` et `retrait >= 0`.
  - « ne pose jamais deux blocs voisins sur la même colonne quand la place le permet » : `[5,5,5,5,5,5,5,5]` sur 11 → aucun `r[i] === r[i-1]`.
  - « ne bouge pas d'une fois à l'autre » : deux appels identiques → `deepEqual`.
  - « reste à une boule de retrait au plus sur un téléphone » : `[4,4,4,4,4]` sur 5, `telephone = true` → toutes valeurs dans `{0, 1}`, pas deux identiques d'affilée.
  - « colle au bord un bloc aussi large que la zone » : `[11]` sur 11 → `[0]` ; `[9, 9]` sur 9 → `[0, 0]`.
  - « suit le nombre d'or » : `[5, 5, 5]` sur 11 → `[3, 4, 1]` (place libre 6 ; `frac(0,5)=0,5→3`, `frac(1,118)=0,118→1` puis, collision non, … ), **valeurs exactes à fixer en écrivant l'implémentation, puis figées dans le test**.
- [ ] **Step 2:** `node --test tests/placement.test.ts` → échec (module absent).
- [ ] **Step 3:** implémenter. Retrait brut `Math.round(libre × frac(0.5 + i × 0.618))`, `libre = max(0, colonnes − largeur)` ; sur téléphone `libre = min(libre, 1)`. Si égal au précédent et `libre > 0` : `+1`, ou `−1` si cela dépasse `libre`.
- [ ] **Step 4:** test vert ; supprimer `rangement.ts` et `rangement.test.ts`.

### Task 2 : le calage gardé, renommé

**Files:**
- Modify: `src/navigateur/calage.ts` (renommages, jeu supprimé, largeur téléphone)
- Modify: `tests/calage.test.ts`, `tests/lumieres-coeur.test.ts` (imports)

**Interfaces:**
- Produces (dans `calage.ts`) : `calerSurLeMur(largeur, hauteurVisible): Calage` (sans champ `jeu`), `largeurDuNom`, `colonneDuNom`, `rangDuNom` (inchangés), `colonnesDesBlocs(calage): number`, `colonneDesBlocs(calage): number`, `rangDesBlocs(calage): number`, `largeurDuBloc(voulue: number, calage: Calage, image?: boolean): number`, `hauteurDuBloc(voulue: number, hauteurMesuree: number, calage: Calage): number`.

- [ ] **Step 1: tests**, renommer dans `calage.test.ts` ; « donne toute la largeur d'un téléphone moins une boule à un bloc de texte » : `largeurDuBloc(6, calerSurLeMur(390, 664))` → `4` (5 colonnes) ; « compte les rangées d'un bloc sur son texte » : `hauteurDuBloc(1, calage.haut * 2, calage) === 2`, `hauteurDuBloc(1, calage.haut * 2 + 12, calage) === 3`, `hauteurDuBloc(1, 10, calage) === 1`.
- [ ] **Step 2:** tests rouges.
- [ ] **Step 3:** implémenter ; `hauteurDuBloc = max(voulue, ceil((mesuree - 1) / haut))`.
- [ ] **Step 4:** `node --test tests/calage.test.ts tests/lumieres-coeur.test.ts` vert.

### Task 3 : les gabarits des blocs

**Files:**
- Create (par renommage `git mv`) : `src/construction/gabarits/bloc.ts`, `blocs-nuits.ts`, `blocs-club.ts`
- Modify: `archives.ts`, `construire.ts`, `document.ts`, `donnees-structurees.ts`, `nom.ts` (commentaires)
- Modify: `tests/construction.test.ts`

**Interfaces:**
- Produces : `interface Bloc { genre: "texte"; titre; corps; largeur: 3|4|5|6; lien?: never; classe?; id?; fin? }` (plus de `hauteur`, plus de `lien`), `interface BlocImage`, `type Morceau = Bloc | BlocImage`, `rendreLesBlocs(morceaux): string`, `blocNuit`, `blocsSoirees`, `blocsRendezVous`, `blocReserver`, `blocInstagram`, `blocOuvert`, `blocsVenir`, `blocAppeler`, `blocEcrire`, `blocsArchives`. `DonneesDocument.blocs` remplace `carres`.
- HTML : `<section class="bloc[ bloc--nuit]" [id] data-largeur="N" [data-fin]>` + `<h2 class="bloc__titre">` + `<div class="bloc__info">` ; images `<figure class="bloc bloc--image[ bloc--affiche]" data-largeur data-hauteur [data-fin]>` ; classes internes `bloc__gros`, `bloc__moyen`, `bloc__petit`, `bloc__texte`, `bloc__note`, `bloc__liste`, `bloc__precision`, `bloc__heures` ; liens sans classe `carre__lien`. `<main id="contenu" class="infos teinte-3" tabindex="-1">`. Feuilles : `["polices","jetons","base","mur","nom","son","infos","bloc","bloc-image"]`.

- [ ] **Step 1: tests**, adapter chaque assertion de `construction.test.ts` au nouveau HTML ; remplacer « fait mener tout entier… » par « met chaque lien sur son texte seulement » (les quatre `href` présents, aucun `carre`) ; remplacer « Réserver et Instagram en deux petites cases » et « varie la largeur des cases » par « garde l'ordre de lecture : prochaine nuit, Réserver, Instagram, soirées, rendez-vous, Ouvert, Venir, Appeler, Écrire » (ordre des `bloc__titre`) ; ajouter `assert.doesNotMatch(infos, /carre/)`.
- [ ] **Step 2:** rouge.
- [ ] **Step 3:** renommer et adapter les gabarits.
- [ ] **Step 4:** `node --test tests/construction.test.ts tests/construction-musique.test.ts` vert.

### Task 4 : l'escalier dans la page, la fraîcheur, la teinte

**Files:**
- Create (par renommage) : `src/navigateur/escalier.ts` (depuis `carres.ts`)
- Modify: `src/navigateur/main.ts`, `fraicheur.ts`, `lumieres/suiveurs.ts` (commentaires), `vues.ts` (commentaires)

**Interfaces:**
- Consumes : Task 1 `retraitsEnEscalier`, Task 2 calage.
- Produces : `export interface Escalier { recaler(): void }`, `export function initEscalier(): Escalier | null`.

- [ ] **Step 1:** `escalier.ts` : même cycle que `carres.ts` (variables CSS de la grille, `--colonne-nom`, `--rang-nom`), puis pour les blocs visibles : largeurs (`largeurDuBloc`), une lecture des hauteurs (`offsetHeight`), rangées (`hauteurDuBloc(1, …)`), retraits (`retraitsEnEscalier`), `grid-column: colonneDesBlocs + retrait / span largeur`, `grid-row: rang / span hauteur` avec une rangée vide entre deux blocs.
- [ ] **Step 2:** `main.ts` : `initEscalier`, suiveurs sur `.infos` ; `fraicheur.ts` : `.bloc[data-fin]`, `.bloc--nuit`.
- [ ] **Step 3:** `npm run verifier:types` vert.

### Task 5 : les styles

**Files:**
- Create : `statique/css/infos.css` (depuis `carres.css`), `bloc.css` (depuis `carre.css`), `bloc-image.css` (depuis `carre-image.css`)
- Modify : `statique/css/mur.css`, `jetons.css`, `paires.txt`, `.anti-slop-exceptions` (si le scan le demande)

- [ ] **Step 1:** `infos.css` : grille calée (`grid-auto-rows: var(--haut)`, plus de `dense`, plus de jeu), repli sans script (blocs pleine largeur de zone, retraits `nth-child` en %, un par ligne sur téléphone), vue accueil inchangée, transitions de vue inchangées.
- [ ] **Step 2:** `bloc.css` : sans fond, bord, rayon ni ombre ; titre `--taille-moyenne` couleur `--fond` ; info `--blanc` ; date `--taille-grosse` (conteneur = bloc) ; liens soulignés, `--fond` au survol (`hover: hover`), contour au focus ; sélection. `bloc-image.css` : image pleine, coins `--rayon-case`.
- [ ] **Step 3:** `jetons.css` : `--duree-mur: 600ms` (0 sous mouvement réduit), `--lumiere-sur-les-infos: 0.15`, retirer les jetons devenus inutiles (`--jeu`, `--marge-carre`, `--bord-carre`, `--taille-etiquette` s'ils ne servent plus). `mur.css` : transition d'opacité et opacité réduite sous `[data-vue="infos"]` sur `.grand-mur__toile` et `.grand-mur::before`.
- [ ] **Step 4:** `paires.txt` : paires titre (`--fond` des six teintes) et texte (`--blanc`) sur le mur à 15 % (panneau + boule la plus claire × 0,15), contraste ≥ 4,5:1.
- [ ] **Step 5:** `npm run build` vert ; scan anti-slop sans bloquante.

### Task 6 : le mélange

**Files:**
- Create : `src/navigateur/melange/tirage.ts`, `lettres.ts`, `calque.ts`, `melange.ts` (point d'entrée), `tests/melange-tirage.test.ts`
- Modify : `src/navigateur/vues.ts`, `src/navigateur/main.ts`, `statique/css/infos.css` (classe `.melange`)

**Interfaces:**
- Produces :
  - `tirage.ts` : `interface Frappe { readonly lettre: number; readonly signe: string; readonly teinte: number; readonly dx: number; readonly dy: number; readonly efface: number }` (dx, dy en part de la taille du texte ; `efface` en ms) ; `export const SIGNES: readonly string[]` ; `export const DUREE_DU_MELANGE = 900` ; `export function tirerLesFrappes(caracteres: readonly string[], hasard: () => number): Frappe[]`.
  - `lettres.ts` : `interface Lettre { readonly x: number; readonly y: number; readonly taille: number; readonly caractere: string }` (x, y : coin bas-gauche de la ligne de base en pixels CSS de l'écran) ; `export function mesurerLesLettres(racine: HTMLElement, hauteurEcran: number): Lettre[]`.
  - `calque.ts` : `export function jouerLeCalque(lettres: readonly Lettre[], frappes: readonly Frappe[], couleurs: readonly string[]): () => void` (rend la fonction qui l'arrête).
  - `melange.ts` : `export function melangerLesInfos(racine: HTMLElement): void` (arrête le précédent, lit les couleurs, mesure, tire, joue).

- [ ] **Step 1: tests** `describe("le tirage du mélange")` avec un hasard à graine (générateur linéaire congruentiel dans le test) :
  - « ne frappe jamais un espace » : `tirerLesFrappes([..."a b"], h)` → aucune frappe sur la lettre 1.
  - « frappe chaque lettre zéro, une ou deux fois, et en laisse environ une sur cinq » : sur 1000 lettres, nombre par lettre ∈ {0,1,2}, part sans frappe entre 0,12 et 0,28.
  - « prend ses signes dans la machine du club et ses teintes dans le mur » : `SIGNES` contient exactement `! ? # * / « » -` ; `teinte` entier 0–5.
  - « efface tout entre 120 et 900 ms » ; « décale de 6 % au plus » (|dx|, |dy| ≤ 0,06).
  - « donne le même mélange pour le même hasard » : deux tirages à même graine → `deepEqual`.
- [ ] **Step 2:** rouge ; **Step 3:** implémenter `tirage.ts`.
- [ ] **Step 4:** `lettres.ts` : `TreeWalker` sur les nœuds texte des `.bloc:not([hidden])` (hors `.visuellement-cache`), `Range` par caractère non blanc, `getClientRects()[0]`, ne garder que `bottom > -h/2` et `top < 1,5 h` ; taille = `parseFloat(getComputedStyle(parent).fontSize)` ; y = `rect.bottom - taille × 0,22` (ligne de base approchée de Special Elite).
- [ ] **Step 5:** `calque.ts` : canvas fixe `class="melange"`, `aria-hidden="true"`, finesse `min(devicePixelRatio, 2)`, `font = ${taille}px "Special Elite"`, `globalCompositeOperation = "lighter"`, première image dessinée tout de suite (synchrone), puis `requestAnimationFrame` jusqu'à 900 ms, puis retrait ; l'arrêt annule l'image en attente et retire le canvas.
- [ ] **Step 6:** `melange.ts` : couleurs lues sur des éléments `.teinte-N` (N = 0, 1, 3, 4, 5, 6) via `oklch(var(--clarte-vive) var(--chroma-vive) var(--teinte))` calculé par `getComputedStyle` sur un élément témoin caché, ou recopie de ces six valeurs dans un module commun utilisé aussi par les tests, **choisir la recopie si `getComputedStyle` ne résout pas les variables en couleur** ; erreurs → `reportError`, rien d'autre.
- [ ] **Step 7:** `vues.ts` : `initVues(apres, melanger)` ; dans `montrer`, quand la vue cible est `infos` et que le mouvement n'est pas réduit, appeler `melanger()` dans le rappel de `startViewTransition`, après `appliquer` ; en quittant les infos, arrêter le calque. `infos.css` : `.melange { position: fixed; inset: 0; z-index: 3; pointer-events: none; mix-blend-mode: screen; }`.
- [ ] **Step 8:** `npm run build` vert.

### Task 7 : textes, vérification et rendu

**Files:**
- Modify : `README.md`, `studio/schemas/champs.ts` (« case » → « bloc » / « à côté du texte »)

- [ ] **Step 1:** README et studio à jour (plus de cases, l'escalier, le mélange, le mur assombri) ; anti-slop textes sur ces phrases.
- [ ] **Step 2:** `npm run build` (types, tests, construction) vert.
- [ ] **Step 3:** scan anti-slop (0 bloquante), `npx impeccable detect` sur les trois pages.
- [ ] **Step 4:** rendu réel 1440 et 390 : accueil, infos au repos, infos pendant le mélange (capture à ~150 ms), puis tests de distance T1–T6 de la douzième lecture refaits sur le rendu.
