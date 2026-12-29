/* Le gros bouton NO NAME, au milieu de la page d'arrivée (maquette d'Anaïs
   du 12.12.2026) : une gélule de verre, comme une boule du mur allumée tout bas
   (demande d'Eliott du 16.12.2026, nom.css), le nom en rose, dans Special
   Elite, la police du site actuel du club, et sans étoiles (demandes d'Eliott
   du 17.12.2026). Il mène aux infos. Le nom lisible par les lecteurs d'écran est dans le texte,
   le dessin est caché pour eux.
   Pour essayer le nom seul, sans la gélule (Anaïs, 21.12.2026) : passer
   AVEC_VERRE à false ; le verre est à part dans nom.css (.nom--verre). */

import { adresseDeLaVue, OU_MENE_LE_NOM } from "../../commun/vues.ts";

/** Le mur s'allume en rose (plus de violet, 21.12.2026) : le bouton commence dans la même teinte (jetons.css). */
export const TEINTE_DE_DEPART = "teinte-5";

/** true : la gélule de verre ; false : le nom seul sur le mur. */
const AVEC_VERRE: boolean = true;

/* Le verre, aux proportions d'une boule du mur (navigateur/lumieres/boules.ts) :
   le rebord clair sur les deux épaules du haut, et le reflet doux en haut à droite,
   penché de 36°. La gélule finit à droite par une demi-boule de 213 : le reflet y
   tombe au même endroit que sur une boule. */
const VERRE = `<defs>
<radialGradient id="nom-epaule"><stop offset="0" stop-color="#f1e9dc" stop-opacity="0.9"/><stop offset="1" stop-color="#f1e9dc" stop-opacity="0"/></radialGradient>
<radialGradient id="nom-reflet"><stop offset="0" stop-color="#fcfcfc" stop-opacity="0.42"/><stop offset="0.5" stop-color="#fcfcfc" stop-opacity="0.18"/><stop offset="1" stop-color="#fcfcfc" stop-opacity="0"/></radialGradient>
<clipPath id="nom-filet"><path clip-rule="evenodd" d="M106.5 0H591.5A106.5 106.5 0 0 1 591.5 213H106.5A106.5 106.5 0 0 1 106.5 0ZM106.5 3.5A103 103 0 0 0 106.5 209.5H591.5A103 103 0 0 0 591.5 3.5Z"/></clipPath>
</defs>
<g class="nom__rebord" clip-path="url(#nom-filet)"><ellipse cx="58" cy="22" rx="92" ry="60"/><ellipse cx="640" cy="22" rx="80" ry="52" opacity="0.65"/></g>
<ellipse class="nom__reflet" rx="34" ry="18.7" transform="translate(626 58) rotate(36)"/>`;

const DESSIN = `<svg class="nom__dessin" viewBox="0 0 698 213" aria-hidden="true" focusable="false">
${AVEC_VERRE ? VERRE : ""}
<text class="nom__texte" x="349" y="149.3" text-anchor="middle">NO NAME</text>
</svg>`;

/* Une seule page (navigateur/vues.ts) : depuis l'accueil comme depuis /infos/, il mène aux infos.
   `racine` : le chemin du site (outils.ts, racineDuSite). */
export function gabaritNom(racine: string): string {
  return `<a class="nom${AVEC_VERRE ? " nom--verre" : ""} ${TEINTE_DE_DEPART}" href="${adresseDeLaVue("infos", racine)}">
  <span class="nom__mots">No Name</span><span class="visuellement-cache"> : <span class="nom__destination">${OU_MENE_LE_NOM.accueil}</span></span>
${DESSIN}
</a>`;
}
