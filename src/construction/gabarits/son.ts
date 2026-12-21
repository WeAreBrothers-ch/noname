/* Le bouton Son, en haut à gauche, sur toute la page : il coupe et remet la
   musique (demande d'Eliott du 07.12.2026). Depuis le 17.12.2026, il est à la
   place de la pastille rose / vert, et visible dès l'arrivée. Son dessin :
   une boule du mur, et dedans trois colonnes de points, comme un égaliseur,
   allumées quand la musique joue (son.css). Il n'apparaît qu'avec le script,
   qui seul joue la musique (src/navigateur/musique/son.ts). */

import type { AdressesMusique } from "../musique.ts";
import { echapper } from "./outils.ts";
import { TEINTE_DE_DEPART } from "./nom.ts";

const HAUTEURS_DES_COLONNES = [2, 3, 1] as const;
/** L'écart entre deux points, et leur rayon, dans un dessin de 14 sur 14. */
const PAS = 5;
const RAYON = 2;

const POINTS = HAUTEURS_DES_COLONNES.flatMap((hauteur, colonne) =>
  Array.from({ length: hauteur }, (_, etage) =>
    `<circle${etage > 0 ? ` class="son__onde"` : ""} cx="${RAYON + colonne * PAS}" cy="${RAYON + (2 - etage) * PAS}" r="${RAYON}"/>`)).join("");

const BOULE = `<span class="son__boule"><svg class="son__icone" viewBox="0 0 14 14" aria-hidden="true" focusable="false">${POINTS}</svg></span>`;

/** Rien sans musique. Les adresses partent de la racine du site (`racine`, outils.ts) : elles restent justes sur les deux vues. */
export function gabaritSon(musique: AdressesMusique | undefined, racine: string): string {
  if (musique === undefined) return "";
  return `<button class="son ${TEINTE_DE_DEPART}" type="button" aria-pressed="false" data-son="${echapper(racine + musique.son)}" data-rythme="${echapper(racine + musique.rythme)}">${BOULE}<span class="son__mot">Son</span></button>`;
}
