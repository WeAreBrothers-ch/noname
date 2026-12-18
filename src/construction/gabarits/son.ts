/* Le bouton Son, dans le coin de l'écran, sur l'accueil comme sur la page
   des infos : il coupe et remet la musique (demande d'Eliott du
   07.12.2026). Son dessin : des points ronds comme les boules du mur, en
   colonnes d'égaliseur quand la musique joue, retombés en une ligne quand
   elle est coupée (son.css). Il n'apparaît qu'avec le script, qui seul
   joue la musique (src/navigateur/musique/son.ts). */

import type { AdressesMusique } from "../musique.ts";
import { echapper } from "./outils.ts";

const HAUTEURS_DES_COLONNES = [2, 3, 1, 3, 2] as const;

const ICONE_SON = `<svg class="son__icone" viewBox="0 0 20 14" aria-hidden="true" focusable="false">${
  [2, 6, 10, 14, 18].flatMap((x, colonne) => [12, 7, 2]
    .slice(0, HAUTEURS_DES_COLONNES[colonne])
    .map((y, etage) => `<circle${etage > 0 ? ` class="son__onde"` : ""} cx="${x}" cy="${y}" r="1.6"/>`)).join("")
}</svg>`;

/** Rien sans musique. Les adresses partent de la racine du site (`racine`, outils.ts) : elles restent justes sur les deux vues. */
export function gabaritSon(musique: AdressesMusique | undefined, racine: string): string {
  if (musique === undefined) return "";
  return `<button class="son teinte-3" type="button" aria-pressed="false" data-son="${echapper(racine + musique.son)}" data-rythme="${echapper(racine + musique.rythme)}">${ICONE_SON}<span class="son__mot">Son</span></button>`;
}
