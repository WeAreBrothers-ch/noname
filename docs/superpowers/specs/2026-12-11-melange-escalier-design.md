# Le mélange au clic, le mur assombri, les infos en escalier

Date : 11.12.2026. Validé par Eliott (« oui vas-y »). Direction artistique :
`DIRECTION-ARTISTIQUE.md`, section 4, douzième lecture (R20, principes 23 à 25).

## Intention

Sur le site du No Name, le bouton NO NAME mène de l'accueil (le mur de boules qui danse) à la
page des infos (`/infos/`), sans recharger la page (`src/navigateur/vues.ts`). Eliott veut
que ce passage devienne un événement, inspiré de counterarchiving.xyz : les infos arrivent
« brouillées » de signes de couleur frappés par-dessus, puis deviennent nettes ; le mur baisse
la lumière derrière elles ; et les infos ne sont plus des cases mais du texte libre en escalier.

## Objectifs

1. **Mélange.** À chaque passage vers la vue infos (clic sur NO NAME, lien d'évitement,
   bouton Précédent / Suivant), chaque lettre visible des infos reçoit un ou deux signes de
   machine à écrire frappés par-dessus, dans les teintes vives du mur, puis ces signes
   s'effacent un par un, dans le désordre, en 900 ms. Le texte réel est net dessous dès la
   première image.
2. **Mur assombri.** Sur la vue infos, le mur descend à 15 % de sa lumière en 600 ms, et
   remonte à 100 % en revenant à l'accueil. Il continue de danser.
3. **Escalier.** Les cases disparaissent. Chaque info est un bloc de texte sans fond ni bord,
   seul sur sa rangée, calé sur la grille du mur (bord gauche sur une colonne de boules, haut
   sur une rangée), avec un retrait qui suit une suite fixe.

## Non-objectifs

- Pas de mélange au chargement direct de `/` ou `/infos/`, ni en revenant à l'accueil.
- Le code du bouton NO NAME, du bouton Son, du cœur, des rayons et de la musique ne change pas.
  Le cœur et les rayons étant des boules de la même toile, ils baissent avec le mur sur les
  infos (décision du 11.12.2026 : « réduire la présence des boules lumineuses » vaut pour toutes).
- Pas de changement du contenu (Sanity, `contenu/`), ni de la page 404.

## Anti-objectifs (échec même si ça marche)

- Un texte illisible ou inaccessible pendant le mélange : les liens doivent rester cliquables,
  le texte sélectionnable, les lecteurs d'écran ne doivent rien lire des signes.
- Une boucle, un effet qui se rejoue seul, des lettres qui apparaissent une à une (MV-06, MV-07).
- Un mélange sous `prefers-reduced-motion: reduce`.
- Des retraits qui changent d'une visite à l'autre.
- Plus d'une couleur au repos sur la page des infos (principe 21) : les signes multicolores
  ne vivent que pendant le mélange.

## Contraintes

- TypeScript strict, zéro `any`, zéro `console.log`, fichiers de moins de 200 lignes, noms en
  français comme le reste du projet, tests `node --test` (pas de navigateur dans les tests :
  la logique pure est séparée de ce qui touche la page).
- La page reste lisible sans script : les deux vues sont deux fichiers HTML. Sans script, une
  version CSS de l'escalier (retraits par `nth-child`) suffit, sans calage sur le mur.
- `fraicheur.ts` doit continuer de cacher les soirées passées (`[data-fin]`) et de réécrire la
  prochaine nuit (titre, date, heures, soirée) : ses sélecteurs suivent le renommage.
- Mobile d'abord ; un seul calque de dessin pendant le mélange, retiré à la fin.
- Contraste : texte blanc et titres dans la teinte claire du mur sur un mur à 15 % (voir
  `paires.txt`, à compléter).

## Approches considérées

**Mélange.**
- **Retenue : un calque de dessin (canvas) posé au-dessus de la page pendant le mélange.** On
  mesure la place de chaque lettre visible (Range + `getClientRects`), on y dessine les signes,
  on les efface au fil des images, puis on retire le calque. Le texte n'est jamais touché :
  liens, sélection et lecteurs d'écran marchent. Calque `aria-hidden`, `pointer-events: none`,
  `mix-blend-mode: screen` (les couleurs s'additionnent comme des lumières).
- Écartée : découper chaque lettre dans un `span` le temps de l'effet, signes en `::after`.
  Plus lourd (des centaines d'éléments), et deux clics rapprochés risquent de laisser du texte
  découpé.
- Écartée : des copies du texte aux lettres remplacées. Special Elite n'est pas à chasse fixe :
  les signes ne tomberaient pas sur les lettres.

**Mur assombri.**
- **Retenue : CSS.** L'opacité de la toile (`.grand-mur__toile`) et du mur en CSS
  (`.grand-mur::before`) passe à 0,15 sous `[data-vue="infos"]`, en transition. Le panneau
  sombre reste dessous, le grain (`.grand-mur::after`) aussi. Durée à 0 sous mouvement réduit.
- Écartée : dire au moteur du mur de dessiner moins fort. Plus de code pour le même rendu.

**Escalier.**
- **Retenue : calé sur la grille du mur**, en reprenant `calage.ts` (taille des boules,
  colonnes entières, place du bouton) et en remplaçant `rangement.ts` (le rangement côte à côte
  des cases) par une fonction pure `placerEnEscalier`.
- Écartée : retraits fixes en CSS seulement (perd le lien avec les boules ; gardée comme repli
  sans script).
- Écartée : retraits au hasard à chaque visite comme R20 (on ne retrouve plus le téléphone, et
  c'est leur signature).

## Ce qui est décidé

### Renommage
Les « carrés » et « cases » deviennent des **blocs** partout où le mot désigne une info de la
page des infos : `gabarits/carre.ts` → `bloc.ts`, `carres-nuits.ts` → `blocs-nuits.ts`,
`carres-club.ts` → `blocs-club.ts`, `navigateur/carres.ts` → `escalier.ts`,
`rangement.ts` → supprimé (remplacé par `navigateur/placement.ts`, fonction pure),
`carre.css` → `bloc.css`, `carre-image.css` → `bloc-image.css`, `carres.css` → `infos.css`.
Classes : `.carre` → `.bloc`, `.carre--nuit` → `.bloc--nuit`, `.carre__titre` → `.bloc__titre`,
etc. ; le `<main>` passe de `.carres` à `.infos`. Les tests suivent. Le studio Sanity et le
README disent « bloc » ou « à côté du texte » au lieu de « case ».

### Les blocs (HTML)
- Un bloc de texte : `<section class="bloc …" data-largeur="N">` avec `<h2 class="bloc__titre">`
  puis l'info. `data-largeur` est la largeur voulue en boules pour une zone de onze colonnes
  (comme aujourd'hui) ; plus de `data-hauteur` (la hauteur vient du texte). `data-fin` reste.
- Une image (affiche, photo du lieu) : `<figure class="bloc bloc--image …">`, deux boules sur
  trois (affiche) ou trois sur deux (photo), comme aujourd'hui.
- Les liens ne couvrent plus tout le bloc : seul le texte du lien est cliquable, souligné.
- Ordre de lecture inchangé : prochaine nuit, Réserver, Instagram, soirées (et leurs affiches),
  rendez-vous, Ouvert, Venir (et photo), Appeler, Écrire.

### Le placement (`navigateur/placement.ts`, pur, testé)
- Entrée : la liste des largeurs voulues (en boules, déjà réduites à la zone), le nombre de
  colonnes de la zone, et `telephone` (booléen du calage).
- Sortie : pour chaque bloc, sa colonne de départ (depuis 0 dans la zone).
- Le rang `i` d'un bloc est son rang dans la page construite (`data-rang`, écrit par les
  gabarits, images comprises) : un bloc caché par `fraicheur.ts` ne fait bouger aucun autre
  bloc. Le contrôle « jamais la même colonne que le voisin » se fait avec le bloc visible
  d'avant.
- Retrait du bloc `i` : `place libre × f(i)`, arrondi à la colonne, où `place libre =
  colonnes − largeur` et `f(i)` la part décimale de `0,5 + i × 0,618` (nombre d'or). Si deux
  blocs voisins tombent sur la même colonne, le second avance d'une colonne (ou recule s'il
  touche le bord). Sur téléphone : retrait de 0 ou 1 colonne au plus, même suite.
- Chaque bloc occupe ses propres rangées (`grid-row` : la rangée suivant le bloc d'avant) ; sa
  hauteur en rangées de boules vient de son texte mesuré (logique de `hauteurDuCarre`
  conservée, renommée), sans jeu autour. Une rangée de mur vide entre deux blocs.

### La zone et le bouton (`calage.ts`, renommé au besoin)
- La zone des blocs reste centrée sous le bouton, onze colonnes au plus sur ordinateur
  (`COLONNES_DES_BLOCS`), toutes les colonnes sur téléphone.
- Largeur d'un bloc : la voulue réduite à la zone (règle de `largeurDuCarre` conservée) ; sur
  téléphone, toutes les colonnes moins une, pour laisser la place au retrait.
- Le bouton NO NAME garde sa place (en haut sur les infos) et le premier bloc commence sous lui,
  après une rangée de mur, comme aujourd'hui.

### Le style des blocs (`bloc.css`)
- Pas de fond, pas de bord, pas d'arrondi, pas d'ombre. Lettres blanches (`--blanc`).
- Titre : taille moyenne (`--taille-moyenne`), casse normale, teinte claire du mur (`--fond`,
  suivie par `suiveurs.ts` comme aujourd'hui sur `.carres` → `.infos`).
- Info : tailles existantes (`--taille-grosse` pour la date de la prochaine nuit, mesurée sur
  la largeur du bloc ; `--taille-moyenne` ; `--taille-info`).
- Liens : soulignés, passent dans `--fond` au survol (`hover: hover`), contour au focus
  clavier.
- La sélection de texte garde ses couleurs (fond `--fond`, lettres `--nuit`).

### Le mélange (`navigateur/melange/`)
- `tirage.ts` (pur, testé) : pour `n` lettres et une source de hasard injectée (`() =>
  number`), rend pour chaque lettre une ou deux **frappes** : un signe pris dans
  `! ? # * / « » -`, un rang de teinte (0 à 5, teintes vives de `jetons.css`), un petit
  décalage (± 6 % de la taille du texte, en x et en y) et l'instant où la frappe s'efface,
  entre 120 et 900 ms. Une lettre sur cinq environ n'a pas de frappe (le mélange respire). Les
  espaces n'en ont jamais.
- `lettres.ts` (touche la page) : parcourt les nœuds de texte des blocs visibles, mesure chaque
  lettre non blanche avec un `Range` et ne garde que celles dans l'écran (± une demi-hauteur
  d'écran). Rend position, taille de police calculée.
- `calque.ts` (touche la page) : crée le `<canvas>` fixe plein écran (`aria-hidden`, classe
  `melange`), à la finesse de l'écran (`devicePixelRatio`, plafonnée à 2), dessine les
  frappes en `Special Elite` à la taille de chaque lettre, `globalCompositeOperation =
  "lighter"`, et redessine à chaque image en ne gardant que les frappes pas encore effacées.
  À 900 ms, ou si on quitte la vue infos, il se retire. Un seul calque à la fois : un nouveau
  mélange remplace l'ancien.
- Transition de vue : le fondu de 300 ms des infos est gardé ; le calque porte son propre
  `view-transition-name: melange`, sans animation : les signes sont pleins dès la première
  image, et le texte apparaît en fondu dessous (« brouillé puis net »).
- Lancement : dans `vues.ts`, `appliquer("infos")` appelle le mélange après le recalage (dans la
  même image, pour que la première image de la transition de vue montre déjà les signes), sauf
  au chargement et sous mouvement réduit. Les couleurs sont lues sur les classes `.teinte-N`
  (variables `--teinte`, `--clarte-vive`, `--chroma-vive`) ou recopiées des valeurs de
  `jetons.css` dans un module partagé ; une seule source de vérité.
- Les erreurs (pas de contexte 2D, police absente) sont signalées par `reportError` et le
  mélange est simplement sauté : la vue s'affiche quand même.

### Le mur assombri (`mur.css`, `jetons.css`)
- `--duree-mur: 600ms` (0 sous mouvement réduit), `--lumiere-du-mur-sur-les-infos: 0.15`.
- `[data-vue="infos"] .grand-mur__toile, [data-vue="infos"] .grand-mur::before { opacity: … }`
  avec transition d'opacité. La toile garde son `cursor: pointer` (toucher le mur le repeint).

### Sans script
- `infos.css` pose les blocs les uns sous les autres, retraits en `nth-child` (pourcentages
  fixes de la zone), un par ligne sur téléphone. Le mur CSS est assombri sur `/infos/`.

## Tests

- `placement.test.ts` : retraits dans la zone, jamais deux identiques d'affilée, mêmes entrées
  → mêmes sorties, téléphone ≤ 1 colonne, bloc aussi large que la zone → retrait 0.
- `melange-tirage.test.ts` : nombre de frappes par lettre (0 à 2, ~1/5 sans), signes dans
  l'ensemble, instants dans [120, 900] ms, décalages bornés, rien sur les espaces, hasard
  injecté → résultat reproductible.
- `calage.test.ts`, `construction.test.ts`, `lumieres-coeur.test.ts` : suivent le renommage
  et la nouvelle structure (plus de `data-hauteur`, classes `bloc`).
- `rangement.test.ts` supprimé avec `rangement.ts`.
- Contrôles finaux : `npm run build`, scan anti-slop, `impeccable detect`, rendu réel à
  1440 px et 390 px (accueil, infos, pendant le mélange).

## Laissé au constructeur

- Le découpage exact des fichiers CSS et TS tant que chaque fichier reste sous 200 lignes.
- La forme exacte de la suite de retraits si celle décrite donne un escalier trop régulier sur
  un cas réel (le principe : fixe, irrégulier, jamais deux fois le même d'affilée).
- La courbe d'effacement des frappes (répartition uniforme par défaut).

## Ajout du 11.12.2026, après essai : les traces

Eliott, en voyant les signes disparaître : « J'aimerais que certains caractères restent et qu'aussi quand on les survole, il y a tous les caractères qui apparaissent. Et puis aussi les caractères y changent tout seuls. »

- Le calque plein écran (une toile de 0,9 s) est remplacé par des signes posés dans chaque bloc
  (`melange/signes.ts`, `statique/css/signes.css`) : ils suivent le texte quand la page défile.
- Une lettre sur cinq environ garde une frappe (la trace), jamais dans un lien.
- Survol (souris) ou toucher (téléphone) d'un bloc : tous ses signes ; ils repartent d'un coup.
- À chaque temps du mur (`lumieres/suiveurs.ts`, `surLeTemps`), un tiers des traces change de
  signe et de teinte (`tirage.ts`, `refrapper`, `aChanger`). Rien sous mouvement réduit.
- Le mélange du clic reste ; seules les traces survivent à l'effacement.

