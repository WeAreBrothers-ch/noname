/* Le gros bouton NO NAME, au milieu de la page d'arrivée (maquette d'Anaïs
   du 12.12.2026) : une gélule noire (dans les deux modes), le nom en
   Archivo Extra Bold (depuis le 14.12.2026), entre deux
   étoiles, en blanc (l'effet chromatique irisé est retiré le 14.12.2026). Il mène à la page des infos ; sur elle, il ramène
   à l'accueil. Le nom lisible par les lecteurs d'écran est dans le texte,
   le dessin est caché pour eux. */

import { ADRESSE_DE_LA_VUE, OU_MENE_LE_NOM, type Vue } from "../../commun/vues.ts";

/** Le mur s'allume en bleu : le bouton commence dans la même teinte (jetons.css). */
export const TEINTE_DE_DEPART = "teinte-3";

/* Une étoile à quatre branches, plus longue que large, centrée sur 0,0. */
const ETOILE = "M0 -40 C0.6 -9 1.8 -2.5 34 0 C1.8 2.5 0.6 9 0 40 C-0.6 9 -1.8 2.5 -34 0 C-1.8 -2.5 -0.6 -9 0 -40 Z";

const DESSIN = `<svg class="nom__dessin" viewBox="0 0 698 213" aria-hidden="true" focusable="false">
<g>
<path d="${ETOILE}" transform="translate(126 106)"/>
<text class="nom__texte" x="349" y="146" text-anchor="middle">NO NAME</text>
<path d="${ETOILE}" transform="translate(587 104)"/>
</g>
</svg>`;

/* Une seule page (navigateur/vues.ts) : depuis l'accueil comme depuis /infos/, il mène aux infos. */
export function gabaritNom(_vue: Vue): string {
  return `<a class="nom ${TEINTE_DE_DEPART}" href="${ADRESSE_DE_LA_VUE.infos}">
  <span class="nom__mots">No Name</span><span class="visuellement-cache"> : <span class="nom__destination">${OU_MENE_LE_NOM.accueil}</span></span>
${DESSIN}
</a>`;
}
