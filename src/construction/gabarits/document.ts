/* La page entière : l'en-tête HTML (titre, description, partage), puis le
   menu derrière la page, et la page elle-même posée dessus : le mur, la
   barre, les rubriques et le pied de page. Un seul petit script est lu dans
   le <head>, avant le premier affichage : il dit à la feuille de style que
   le navigateur dessinera le mur (avant.ts). */

import { rubriquesDuSite, type Presences } from "./navigation.ts";
import { echapper, lienTelephone, texteClub } from "./outils.ts";
import type { Reglages } from "../../commun/types.ts";

const FEUILLES = ["jetons", "base", "rubriques", "mur", "coulisse", "barre", "barre-petite", "sobre", "fiche", "archives"] as const;

/** Les feuilles de style, liées une par une. `racine` vaut "" ou "/". */
export function feuillesDeStyle(racine: string, feuilles: readonly string[] = FEUILLES): string {
  return feuilles.map((f) => `<link rel="stylesheet" href="${racine}css/${f}.css">`).join("\n");
}

export interface DonneesDocument {
  readonly url: string;
  readonly titre: string;
  readonly description: string;
  readonly reglages: Reglages;
  /** Les rubriques facultatives présentes : le pied de page y mène aussi. */
  readonly presences: Presences;
  /** Le menu derrière la page (gabarits/coulisse.ts). */
  readonly coulisse: string;
  /** La tête de page et la barre (gabarits/tete.ts, gabarits/barre.ts). */
  readonly entete: string;
  readonly corps: string;
  readonly jsonLd: string;
}

/* Le pied de page, à la même taille que tout le reste : les rubriques et
   les contacts, puis l'adresse. Sans script, le bouton Menu de la barre y
   mène. */
function pied(reglages: Reglages, presences: Presences): string {
  const { rue, npa, ville } = reglages.adresse;
  const liens = [
    ...rubriquesDuSite(presences),
    { href: lienTelephone(reglages.telephoneReservation), libelle: "Réserver" },
    { href: `https://www.instagram.com/${encodeURIComponent(reglages.instagram)}/`, libelle: "Instagram" },
    { href: `mailto:${reglages.email}`, libelle: "E-mail" },
  ];
  return `<footer id="pied" class="sobre sobre--pied">
  <p class="sobre__intitule">No Name</p>
  <nav class="pied__nav" aria-label="Pied de page"><ul class="pied__liens">${liens.map(({ href, libelle }) => `<li><a href="${echapper(href)}">${libelle}</a></li>`).join("")}</ul></nav>
  <p class="pied__adresse">${echapper(`${rue}, ${npa} ${ville}`)}. <a href="${lienTelephone(reglages.telephoneReservation)}">${texteClub(`Réservations : ${reglages.telephoneReservation}`)}</a></p>
</footer>`;
}

export function gabaritDocument(d: DonneesDocument): string {
  const image = `${d.url}partage.jpg`;
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${echapper(d.titre)}</title>
<meta name="description" content="${echapper(d.description)}">
<link rel="canonical" href="${echapper(d.url)}">
<meta name="theme-color" content="#040404">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_CH">
<meta property="og:site_name" content="No Name">
<meta property="og:title" content="${echapper(d.titre)}">
<meta property="og:description" content="${echapper(d.description)}">
<meta property="og:url" content="${echapper(d.url)}">
<meta property="og:image" content="${echapper(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Le mur de boules du No Name, qui écrit NO NAME.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preload" href="polices/anybody.woff2" as="font" type="font/woff2" crossorigin>
<script src="js/navigateur/avant.js"></script>
${feuillesDeStyle("")}
<script type="application/ld+json">${d.jsonLd}</script>
</head>
<body>
<a class="evitement" href="#programme">Aller au programme</a>
${d.coulisse}
<div class="feuille">
${d.entete}
<main id="contenu">
${d.corps}
</main>
${pied(d.reglages, d.presences)}
</div>
<script type="module" src="js/navigateur/main.js"></script>
</body>
</html>
`;
}
