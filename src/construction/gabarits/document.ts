/* La page entière, la même pour les deux vues (commun/vues.ts) : l'en-tête
   HTML (titre, description, partage), le mur qui remplit l'écran, le nom
   du club et la prochaine nuit pour les lecteurs d'écran, puis le bouton
   NO NAME et les blocs d'infos posés sur le mur, et le bouton Son. Sur
   l'accueil, les blocs sont cachés (infos.css) ; le navigateur passe d'une vue à
   l'autre sans recharger la page. Tous les fichiers sont liés depuis la
   racine du site (« / », ou « /noname/ » sur GitHub Pages, outils.ts) : les
   adresses restent justes quand la vue change d'adresse. Un seul petit script est lu dans le <head>, avant le premier
   affichage (avant.ts). */

import { adresseDeLaVue, TITRE_DE_LA_VUE, type Vue } from "../../commun/vues.ts";
import { gabaritNom, TEINTE_DE_DEPART } from "./nom.ts";
import { echapper, racineDuSite } from "./outils.ts";

const FEUILLES = ["polices", "jetons", "base", "mur", "nom", "son", "infos", "bloc", "bloc-image", "signes", "arrivee"] as const;

/** Les feuilles de style, liées une par une depuis la racine du site. */
export function feuillesDeStyle(racine: string, feuilles: readonly string[] = FEUILLES): string {
  return feuilles.map((f) => `<link rel="stylesheet" href="${racine}css/${f}.css">`).join("\n");
}

export interface DonneesDocument {
  readonly vue: Vue;
  /** L'adresse du site, avec sa barre finale ; son chemin est la racine des fichiers liés. */
  readonly url: string;
  /** Une page à tenir hors des moteurs de recherche : l'exemple publié sur GitHub Pages. */
  readonly horsIndex?: boolean;
  readonly description: string;
  /** La prochaine nuit en une phrase, et l'instant où elle finit (fraicheur.ts la remplace alors). */
  readonly phrase: string;
  readonly valableJusquA?: Date;
  readonly blocs: string;
  /** La page d'arrivée (gabarits/arrivee.ts) : adresse, horaires, e-mail, Instagram, pastille clair / sombre. */
  readonly arrivee: string;
  /** Le bouton Son (gabarits/son.ts) : vide sans musique. */
  readonly son: string;
  readonly jsonLd: string;
}

function entete(d: DonneesDocument, titre: string, adresse: string): string {
  const racine = racineDuSite(d.url);
  const indexation = d.horsIndex === true ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${echapper(adresse)}">`;
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${echapper(titre)}</title>
<meta name="description" content="${echapper(d.description)}">
${indexation}
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_CH">
<meta property="og:site_name" content="No Name">
<meta property="og:title" content="${echapper(titre)}">
<meta property="og:description" content="${echapper(d.description)}">
<meta property="og:url" content="${echapper(adresse)}">
<meta property="og:image" content="${echapper(`${d.url}partage.jpg`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Le mur de boules du No Name, qui écrit NO NAME.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${racine}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${racine}apple-touch-icon.png">
<link rel="preload" href="${racine}polices/swissposters-vf.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${racine}polices/special-elite.woff2" as="font" type="font/woff2" crossorigin>
<script src="${racine}js/navigateur/avant.js"></script>
${feuillesDeStyle(racine)}
<script type="application/ld+json">${d.jsonLd}</script>`;
}

export function gabaritDocument(d: DonneesDocument): string {
  const titre = TITRE_DE_LA_VUE[d.vue];
  const racine = racineDuSite(d.url);
  const adresse = `${d.url}${adresseDeLaVue(d.vue).slice(1)}`;
  const validite = d.valableJusquA === undefined ? "" : ` data-valable-jusqu-a="${d.valableJusquA.toISOString()}"`;
  return `<!DOCTYPE html>
<html lang="fr-CH" data-vue="${d.vue}">
<head>
${entete(d, titre, adresse)}
</head>
<body>
<a class="evitement" href="${adresseDeLaVue("infos", racine)}#contenu">Aller aux infos</a>
<div class="grand-mur" aria-hidden="true"><div class="grand-mur__sonde"></div></div>
<header class="tete"${validite}>
<h1 class="visuellement-cache">No Name</h1>
<p class="tete__phrase visuellement-cache">${echapper(d.phrase)}</p>
</header>
${d.arrivee}
<main id="contenu" class="infos ${TEINTE_DE_DEPART}" tabindex="-1">
${gabaritNom(d.vue, racine)}
${d.blocs}
</main>
${d.son}
<p class="visuellement-cache" id="annonce-vue" aria-live="polite"></p>
<script type="module" src="${racine}js/navigateur/main.js"></script>
</body>
</html>
`;
}
