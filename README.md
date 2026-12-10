# No Name, Chauderon 18, Lausanne

Le site du club, et l'interface où le club annonce ses soirées.

L'idée tient en une phrase : le mur de boules du No Name devient le panneau d'affichage du club.
Sur l'accueil, il danse autour d'un gros bouton NO NAME ; un clic sur le bouton pose les infos du
club en carrés sur le mur, qui continue de danser derrière. Tout le raisonnement est dans
`DIRECTION-ARTISTIQUE.md` (dernières lectures : 08.12.2026 et 09.12.2026, d'après lebassis.com).

## Ce que fait le site, sans que personne n'y touche

- **Deux pages, un seul mur.** L'accueil (`/`) : le mur plein écran et, au milieu, le bouton
  NO NAME, une gélule noire longue de cinq boules, le nom sur une ligne. Les infos (`/infos/`) :
  le bouton en haut, et dessous un quadrillage de cases noires posées sur des boules entières
  du mur, séparées par un petit espace où l'on voit le mur. Les cases ont des tailles
  différentes et vont par deux, côte à côte (la prochaine nuit en grand, Réserver et Instagram
  l'une sur l'autre à côté) ; chaque bande se ferme d'une ligne droite. Toutes ont un trait fin
  et une pastille de titre dans la couleur du mur, qui change avec lui. Sur un téléphone, une
  case par ligne. Passer de l'un à l'autre ne recharge pas la page : la musique et le mur ne
  s'arrêtent pas, et le bouton Retour du navigateur marche.
- **À l'arrivée, le mur s'allume** : ses boules de verre s'allument en vague depuis le centre,
  puis il enchaîne six tableaux de lumière en rythme (bandes, anneaux, chenillard, damier,
  paillettes, projecteurs), à 120 battements par minute. Toucher le mur le repeint : un anneau
  part du doigt et décale toutes ses couleurs. Avec « réduire les animations » (réglage du
  téléphone ou de l'ordinateur), il reste allumé d'une seule couleur.
- **Un cœur bat autour du bouton avant la musique**, et explose quand elle part : voir « La
  musique », plus bas. Ensuite, la musique joue sur les deux pages et le mur danse dessus.
- **Le bouton NO NAME envoie ses couleurs dans le mur.** Sur la musique, ses lettres battent à
  chaque temps et un anneau de couleur, arrondi comme la gélule, part de lui dans les boules ;
  d'un temps à l'autre, chaque couleur avance d'un anneau. Au survol (ou au clavier), une vague part de lui. Ses
  lettres prennent la couleur du mur.
- **La prochaine nuit se met à jour seule** : le premier carré dit « Ce soir », « Demain » ou
  « Ce jeudi », la date en grand et les heures ; une soirée annoncée, sinon le prochain soir
  d'ouverture habituel. Le lendemain matin, il passe tout seul à la suivante.
- **Une soirée passée disparaît** dès l'heure de fermeture. Si elle avait une affiche, elle
  rejoint les archives.
- **Une case qui mène quelque part y mène tout entière** (appeler, Instagram, le plan, écrire) :
  elle se remplit de la couleur du mur au survol.
- **Sans JavaScript**, les deux pages restent lisibles : le mur est dessiné en CSS, immobile, et
  les cases se rangent seules sur ses boules.
- **La typographie se corrige seule** : guillemets « », apostrophes ’, espaces avant : ; ! ?.
  Le club tape ses textes normalement.

## Pour le club : annoncer une soirée

1. Ouvrir l'interface d'administration (adresse à venir : `https://noname-chauderon18.sanity.studio`).
2. **Soirées**, puis **+** : nom, date, heures, entrée, affiche ou photo, lien de billetterie.
   Sous l'image, choisir « Affiche » (une case en hauteur, à côté de celle de la soirée) ou
   « Photo » (une case en largeur, qu'elle remplit). Sur une photo, cliquer sur le crayon et
   poser le cercle sur ce qui doit rester visible, un visage par exemple.
3. **Publier**. Le site se met à jour tout seul en une à deux minutes.

Les autres rubriques de l'interface :

- **Rendez-vous réguliers** : la salsa du 2e jeudi, etc., avec une photo si on en a une.
  Décocher « Affiché sur le site » pour en retirer un sans l'effacer.
- **Affiches d'archives** : les affiches d'anciennes soirées qui n'ont pas été saisies comme
  soirées.
- **Réglages du club** : adresse, téléphones, e-mail, Instagram, horaires habituels, et une
  photo du lieu (la porte ou la salle), en carré à côté de l'adresse.

La case **« À confirmer »** affiche la mention « À confirmer avec le club. » sur le site. Elle
sert aux informations reprises de l'ancien site et pas encore vérifiées : il suffit de la
décocher une fois l'information confirmée.

Si une information est invalide (une date impossible, un lien qui n'est pas une adresse web),
l'interface l'indique en rouge et refuse de publier. Si malgré tout la construction échoue, le
site en ligne reste celui d'avant : il n'est jamais cassé, et l'agence reçoit l'alerte de Vercel.

## Pour l'agence : travailler sur le site

Il faut Node.js 24 ou plus récent.

```bash
npm install          # une fois
npm run apercu       # construit le site et l'ouvre sur http://localhost:8010
npm run build        # contrôle des types, tests, puis construction : ce que fait Vercel
```

Sans réglage, le site se construit à partir des fichiers du dossier `contenu/`, repris de
l'ancien site. Avec les variables `SANITY_PROJECT_ID` (et `SANITY_DATASET`, `production` par
défaut), il lit le contenu publié dans Sanity. `SITE_URL` fixe l'adresse du site
(`https://chauderon18.ch/` par défaut).

### L'interface d'administration (`studio/`)

```bash
cd studio
cp .env.exemple .env # puis y écrire l'identifiant du projet Sanity
npm install
npm run dev          # http://localhost:3333
npm run deploy       # met l'interface en ligne sur noname-chauderon18.sanity.studio
```

Après le premier `deploy`, ajouter l'`appId` affiché dans `studio/sanity.cli.ts`
(section `deployment`).

### La musique

Le site joue « Everybody Dance (12" Mix) » de Chic (demande d'Eliott du 07.12.2026).
- Elle s'annonce par un cœur rose qui bat au milieu du mur sombre (demande d'Eliott du
  07.12.2026). Quand elle part, il se gonfle, puis explose quand le son arrive, d'un coup : il
  blanchit, une onde rose semée d'étincelles court jusqu'aux bords, puis le mur repart sur un
  temps de la musique.
- La plupart des navigateurs refusent le son avant un geste du visiteur : elle part alors au
  premier clic ou toucher sur la page. Pas à la première touche du clavier : quelqu'un qui
  navigue avec un lecteur d'écran l'entendrait parler sous la musique ; il la lance avec le
  bouton Son. Ceux qui l'acceptent sans geste (Chrome, sur un site qu'on a déjà écouté ou
  après un rechargement) la lancent d'eux-mêmes, mais seulement après deux battements du cœur
  une fois le mur allumé : on le voit toujours. Musique coupée lors d'une visite précédente,
  ou économiseur de données : pas de cœur. Avec « réduire les animations », il reste immobile
  et disparaît d'un coup. Si le son part pendant que le mur est hors de l'écran, le cœur
  n'explose pas plus tard : on retrouve le mur qui danse.
- Elle continue pendant qu'on navigue, et reprend où elle en était si on recharge la page.
- Le bouton Son, en haut à droite, la coupe et la remet. Coupée, elle le reste, même en revenant plus
  tard. Avec l'économiseur de données du téléphone, elle attend le bouton.

Pendant qu'elle joue, le mur suit ses temps. Il reste presque noir et des boules s'allument d'un
coup sur chaque temps : plus fort quand la grosse caisse tape, en blanc sur les claps, plus
nombreuses dans les passages pleins. Six tableaux se partagent les phrases de seize temps
(étincelles, ondes, balayage dans les passages calmes ; coups de mesure, grappes, colonnes dans
les passages pleins). À la fin de chaque phrase, le mur retient son souffle un temps, puis
s'allume tout entier. Rien ne s'allume entre deux temps : jamais plus de trois éclats par
seconde sur une zone du mur (WCAG 2.3.1), vérifié par `tests/lumieres-eclats.test.ts` et sur
le morceau entier.

Préparer un morceau (il faut ffmpeg : `brew install ffmpeg`) :

```bash
npm run musique -- "/chemin/vers/le morceau.mp3"
```

L'outil écrit `musique/piste.m4a` (le son, compressé pour le web, sans le silence du début :
il part avec l'explosion du cœur) et `musique/piste.json` (ses temps, ses phrases, son énergie,
sa grosse caisse et ses claps). Il refuse un morceau sans
battement assez marqué. Sans dossier `musique/`, le site se construit sans musique ni bouton Son.

**Droits d'auteur** : le dossier `musique/` n'est pas dans Git. Un morceau du commerce ne se met
pas en ligne sans les droits : une licence SUISA pour l'œuvre, et l'accord de la maison de
disques pour l'enregistrement. Tant qu'ils ne sont pas obtenus, la musique reste sur l'aperçu
local.

### Où est quoi

| Dossier | Contenu |
|---|---|
| `src/commun/` | Ce qui sert à la construction et au navigateur : dates à l'heure de Lausanne, calendrier des nuits, phrase et titre de la prochaine nuit, les deux vues du site, typographie |
| `src/construction/` | La construction : lecture du contenu (Sanity ou `contenu/`), validation, gabarits HTML, aperçu local |
| `src/navigateur/` | Le JavaScript de la page : le mur de lumières (`lumieres/` : allumage, cœur qui attend la musique, tableaux sans musique et sur la musique, anneaux, rayons du bouton), la musique (`musique/` : lecteur, bouton Son, horloge, cadence que le mur suit), le calage des cases sur les boules et leur rangement (`calage.ts`, `carres.ts`, `rangement.ts`), le passage d'une vue à l'autre (`vues.ts`), le retrait des soirées passées (`fraicheur.ts`) |
| `src/outils/` | La préparation de la musique (`npm run musique`) : conversion pour le web avec ffmpeg, analyse du rythme (`rythme/`) |
| `musique/` | Le morceau préparé et son rythme, hors Git (voir « La musique ») |
| `statique/` | CSS (un fichier par partie, jetons dans `jetons.css`), police Special Elite (celle du site actuel du club) et sa licence, icônes, image de partage |
| `contenu/` | Le contenu de départ, repris de l'ancien site |
| `studio/` | L'interface d'administration Sanity |
| `tests/` | Les tests (`npm test`) |

### Mise en ligne (à faire une fois, avec l'accord d'Eliott)

1. Créer le projet Sanity, mettre l'interface en ligne, importer le contenu de `contenu/`.
2. Pousser ce dossier dans un dépôt GitHub privé et le relier à un projet Vercel
   (la configuration est dans `vercel.json`). Variables : `SANITY_PROJECT_ID`, `SITE_URL`.
3. Dans Vercel, créer un « Deploy Hook ». Le coller :
   - dans Sanity, en webhook sur la publication des types `soiree`, `rendezVous`, `archive`
     et `reglages` : le site se reconstruit à chaque publication ;
   - dans GitHub, en secret `VERCEL_DEPLOY_HOOK` : le site se reconstruit chaque matin
     (`.github/workflows/reconstruction-quotidienne.yml`).
4. Brancher le domaine `chauderon18.ch` sur Vercel.

## Contrôles avant livraison

```bash
npm run build
node ~/.claude/skills/principes/scripts/verifier.mjs tout . --paires paires.txt --css statique/css/jetons.css
node ~/.claude/skills/anti-slop/scripts/scan.mjs .
```

`paires.txt` liste chaque couple couleur du texte / couleur du fond utilisé sur le site.
`.anti-slop-exceptions` justifie le mur de boules et son dessin en CSS (choix écrits d'Eliott
des 29.11.2026, 04.12.2026 et 08.12.2026), la police Special Elite reprise du site actuel du
club (demande du 09.12.2026), la couleur des cases qui suit le mur (demandes des 01.12.2026,
08.12.2026 et 09.12.2026), la page en cases de tailles
différentes (demandes des 08.12.2026 et 09.12.2026, d'après lebassis.com et Holly+) et les
lumières du mur qui bougent seules, sur la musique, avec le cœur et les
rayons du bouton (demandes des 04.12.2026, 07.12.2026 et 08.12.2026).
