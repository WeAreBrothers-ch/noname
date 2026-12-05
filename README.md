# No Name, Chauderon 18, Lausanne

Le site du club, et l'interface où le club annonce ses soirées.

L'idée tient en une phrase : le mur de boules du No Name devient le panneau d'affichage du club.
Il écrit la prochaine soirée avec ses propres boules, et le site entier prend ses couleurs, qui
changent avec lui quand on le touche. Tout le raisonnement est dans `DIRECTION-ARTISTIQUE.md`.

## Ce que fait le site, sans que personne n'y touche

- **À l'arrivée, le mur danse** : pendant quatre secondes, des silhouettes de danseurs en boules
  occupent tout le mur, puis il écrit le menu, NO NAME et la prochaine nuit. Une seule fois par
  visite ; un toucher ou une touche la coupe. Pour la rejouer (la montrer au club, par exemple),
  ajouter `?intro` à l'adresse : `https://chauderon18.ch/?intro`.
- **Le mur écrit la prochaine nuit d'ouverture** : une soirée annoncée, sinon le prochain soir
  d'ouverture habituel. Le lendemain matin, il passe tout seul à la suivante.
- **Une soirée passée disparaît du programme** dès l'heure de fermeture. Si elle avait une
  affiche, elle rejoint les archives.
- **La couleur du site change d'une soirée à l'autre**, dans l'ordre des couleurs du vrai mur.
  Sous le mur, chaque case du damier prend une autre couleur du mur que sa voisine. Quand un
  visiteur touche le mur, la couleur suivante y tombe en pluie, de haut en bas ; chaque case
  avance alors d'une couleur.
- **Une barre noire reste en haut de l'écran** dès qu'on a passé le mur : le nom du club, la
  date de la prochaine nuit (la même que sur le mur), les rubriques et le bouton Réserver.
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

### Où est quoi

| Dossier | Contenu |
|---|---|
| `src/commun/` | Ce qui sert à la construction et au navigateur : dates à l'heure de Lausanne, calendrier des nuits, police et dessin du mur, couleurs, typographie |
| `src/construction/` | La construction : lecture du contenu (Sanity ou `contenu/`), validation, gabarits HTML, aperçu local |
| `src/navigateur/` | Le JavaScript de la page : l'intro des danseurs (`intro/` : décision avant affichage, mannequin, poses, montage, trame, toile), couleur du mur et sa pluie (`pluie/` : calcul, profil, boules, toile), boules et mesure du mur partagées par les deux toiles, cadence des changements de couleur, retrait des soirées passées, menu de la barre du haut |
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
police Doto, la pluie du mur, les couleurs côte à côte du damier (demande du 01.12.2026) et
l'intro des danseurs (demande du 04.12.2026).
