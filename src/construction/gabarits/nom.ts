/* Le gros bouton NO NAME (demande d'Eliott du 08.12.2026 : « on garde la
   première page et on met un gros bouton noname au milieu ») : une gélule
   noire longue de cinq boules au milieu du mur, le nom sur une ligne
   (09.12.2026), les lettres dans la teinte du mur. Il mène à la page des
   infos ; sur elle, il ramène au mur. Le navigateur le fait battre sur la
   musique et en fait partir des rayons de couleur (lumieres/rayons.ts). */

import { ADRESSE_DE_LA_VUE, autreVue, OU_MENE_LE_NOM, type Vue } from "../../commun/vues.ts";

/** Le mur s'allume en bleu : le bouton commence dans la même teinte (jetons.css). */
export const TEINTE_DE_DEPART = "teinte-3";

export function gabaritNom(vue: Vue): string {
  return `<a class="nom ${TEINTE_DE_DEPART}" href="${ADRESSE_DE_LA_VUE[autreVue(vue)]}">
  <span class="nom__mots">No Name</span><span class="visuellement-cache"> : <span class="nom__destination">${OU_MENE_LE_NOM[vue]}</span></span>
</a>`;
}
