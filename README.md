# No Name, Chauderon 18, Lausanne

Le site du club, et l'interface où le club annonce ses soirées.

L'idée tient en une phrase : le mur de boules du No Name devient le panneau d'affichage du club.
Il écrit la prochaine soirée avec ses propres boules, et le site entier prend ses couleurs, qui
changent avec lui quand on le touche. Tout le raisonnement est dans `DIRECTION-ARTISTIQUE.md`.

## Ce que fait le site, sans que personne n'y touche

- **À l'arrivée, le mur s'allume** : ses boules de verre s'allument en vague depuis le centre,
  puis il enchaîne six tableaux de lumière en rythme (bandes, anneaux, chenillard, damier,
  paillettes, projecteurs), à 120 battements par minute. Toucher le mur le repeint : un anneau
  part du doigt et décale toutes ses couleurs. Avec « réduire les animations » (réglage du
  téléphone ou de l'ordinateur), il reste allumé d'une seule couleur.
- **Un cœur bat au milieu du mur tant que la musique attend**, et explose quand elle part :
  voir « La musique », plus bas. Ensuite, la musique joue sur tout le site et le mur danse dessus.
- **La barre noire reste en haut de l'écran** dès qu'on a passé le mur : le nom du club dans la
  couleur du mur (il la suit), la date de la prochaine nuit d'ouverture, les rubriques, les
  boutons Son, Réserver et Menu. Le menu pousse la page de côté et écrit les rubriques en
  boules dans le mur.
- **La prochaine nuit se met à jour seule** : une soirée annoncée, sinon le prochain soir
  d'ouverture habituel. Le lendemain matin, la barre passe toute seule à la suivante.
- **Une soirée passée disparaît du programme** dès l'heure de fermeture. Si elle avait une
  affiche, elle rejoint les archives.
- **Chaque ligne du programme a sa couleur**, prise dans celles du mur : elle s'allume dans
  cette couleur au survol et s'ouvre sur place au clic.
- **La typographie se corrige seule** : guillemets « », apostrophes ’, espaces avant : ; ! ?.
  Le club tape ses textes normalement.

## Pour le club : annoncer une soirée

1. Ouvrir l'interface d'administration (adresse à venir : `https://noname-chauderon18.sanity.studio`).
2. **Soirées**, puis **+** : nom, date, heures, entrée, affiche ou photo, lien de billetterie.
   Sous l'image, choisir « Affiche » (montrée entière, sur fond noir) ou « Photo » (elle remplit
   sa case, à côté de la soirée). Sur une photo, cliquer sur le crayon et poser le cercle sur ce
   qui doit rester visible, un visage par exemple. Sans image, la soirée prend toute la largeur.
3. **Publier**. Le site se met à jour tout seul en une à deux minutes.

Le nom de la prochaine soirée s'écrit en boules sur le mur, en capitales. Le mur garde les
accents français ; il retire les signes qu'il ne sait pas écrire (emoji, crochets, lettres
étrangères rares comme le ñ, qui devient n) et coupe un mot très long d'un tiret. Le nom exact,
tel qu'il a été tapé, reste écrit dans le programme juste en dessous.

Les autres rubriques de l'interface :

- **Rendez-vous réguliers** : la salsa du 2e jeudi, etc., avec une photo si on en a une.
  Décocher « Affiché sur le site » pour en retirer un sans l'effacer.
- **Affiches d'archives** : les affiches d'anciennes soirées qui n'ont pas été saisies comme
  soirées.
- **Réglages du club** : adresse, téléphones, e-mail, Instagram, horaires habituels, et une
  photo du lieu (la porte ou la salle), montrée à côté de l'adresse.

La case **« À confirmer »** affiche la mention « [À confirmer avec le club] » sur le site. Elle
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
- Elle part au premier clic ou toucher sur la page : les navigateurs refusent le son avant un
  geste du visiteur. Pas à la première touche du clavier : quelqu'un qui navigue avec un
  lecteur d'écran l'entendrait parler sous la musique ; il la lance avec le bouton Son.
- En attendant ce geste, un cœur rose bat au milieu du mur sombre (demande d'Eliott du
  07.12.2026). Au clic, il se gonfle ; quand le son part, d'un coup, il explose : il blanchit,
  une onde rose semée d'étincelles court jusqu'aux bords, puis le mur repart sur un temps de
  la musique. Sans geste possible (musique coupée lors d'une visite précédente, économiseur
  de données), pas de cœur. Avec « réduire les animations », il reste immobile et disparaît
  d'un coup.
- Elle continue pendant qu'on navigue, et reprend où elle en était si on recharge la page.
- Le bouton Son de la barre la coupe et la remet. Coupée, elle le reste, même en revenant plus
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
| `src/commun/` | Ce qui sert à la construction et au navigateur : dates à l'heure de Lausanne, calendrier des nuits, police et dessin du mur, couleurs, typographie |
| `src/construction/` | La construction : lecture du contenu (Sanity ou `contenu/`), validation, gabarits HTML, aperçu local |
| `src/navigateur/` | Le JavaScript de la page : le mur de lumières (`lumieres/` : allumage, cœur qui attend la musique, tableaux sans musique et sur la musique, anneaux, menu écrit dans le mur), la musique (`musique/` : lecteur, bouton Son, horloge, cadence que le mur suit), retrait des soirées passées, menu de la barre du haut |
| `src/outils/` | La préparation de la musique (`npm run musique`) : conversion pour le web avec ffmpeg, analyse du rythme (`rythme/`) |
| `musique/` | Le morceau préparé et son rythme, hors Git (voir « La musique ») |
| `statique/` | CSS (un fichier par partie, jetons dans `jetons.css`), polices Anybody et Doto et leurs licences, icônes, image de partage |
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
`.anti-slop-exceptions` justifie le mur de boules (choix écrit d'Eliott du 29.11.2026), la
police Doto, les couleurs côte à côte du damier (demande du 01.12.2026) et les lumières du mur
qui bougent seules, sur la musique et avec le cœur (demandes des 04.12.2026 et 07.12.2026).
