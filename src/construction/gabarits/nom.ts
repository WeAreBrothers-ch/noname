/* Le gros bouton NO NAME, au milieu de la page d'arrivée (maquette d'Anaïs
   du 12.12.2026) : une gélule noire (blanche en mode sombre), le nom en
   Swissposters VAR Semi Condensed Semi Bold Tall Italic, entre deux
   étoiles, le tout dans un effet chromatique irisé (le filtre #chroma
   ci-dessous, nom.css). Il mène à la page des infos ; sur elle, il ramène
   à l'accueil. Le nom lisible par les lecteurs d'écran est dans le texte,
   le dessin est caché pour eux. */

import { ADRESSE_DE_LA_VUE, OU_MENE_LE_NOM, type Vue } from "../../commun/vues.ts";

/** Le mur s'allume en bleu : le bouton commence dans la même teinte (jetons.css). */
export const TEINTE_DE_DEPART = "teinte-3";

/* Une étoile à quatre branches, plus longue que large, centrée sur 0,0. */
const ETOILE = "M0 -40 C0.6 -9 1.8 -2.5 34 0 C1.8 2.5 0.6 9 0 40 C-0.6 9 -1.8 2.5 -34 0 C-1.8 -2.5 -0.6 -9 0 -40 Z";

/* L'effet chromatique : un bruit doux recoloré en arc-en-ciel, un grain fin
   par-dessus, un liseré clair à l'intérieur des lettres et un léger
   décalage gris-bleu derrière, découpés à la forme des lettres et des
   étoiles. Mesures de la maquette : une gélule de 698 × 213. */
const DESSIN = `<svg class="nom__dessin" viewBox="0 0 698 213" aria-hidden="true" focusable="false">
<defs>
<filter id="chroma" x="-5%" y="-10%" width="110%" height="120%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="2" seed="11" result="bruit"/>
<feColorMatrix in="bruit" type="matrix" values="3 0 0 0 -1  3 0 0 0 -1  3 0 0 0 -1  0 0 0 0 1" result="gris"/>
<feComponentTransfer in="gris" result="irise">
<feFuncR type="table" tableValues="0.15 1 1 0.15 0.2 0.95 0.15"/>
<feFuncG type="table" tableValues="0.2 0.15 0.95 1 0.6 0.25 0.2"/>
<feFuncB type="table" tableValues="0.95 0.3 0.15 0.45 1 0.9 0.95"/>
</feComponentTransfer>
<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" result="grain"/>
<feColorMatrix in="grain" type="saturate" values="0" result="grain-gris"/>
<feComposite in="irise" in2="grain-gris" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="-0.27" result="irise-grain"/>
<feComposite in="irise-grain" in2="SourceAlpha" operator="in" result="remplissage"/>
<feMorphology in="SourceAlpha" operator="erode" radius="1.6" result="interieur"/>
<feComposite in="SourceAlpha" in2="interieur" operator="out" result="bord"/>
<feFlood flood-color="#fff" flood-opacity="0.75"/>
<feComposite in2="bord" operator="in" result="lisere"/>
<feMorphology in="SourceAlpha" operator="dilate" radius="1.4" result="gras"/>
<feOffset in="gras" dx="-2.5" dy="2.5" result="decale"/>
<feFlood class="nom__ombre" flood-color="#8d95b4"/>
<feComposite in2="decale" operator="in" result="ombre"/>
<feMerge><feMergeNode in="ombre"/><feMergeNode in="remplissage"/><feMergeNode in="lisere"/></feMerge>
</filter>
</defs>
<g filter="url(#chroma)">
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
