/* La grille du grand mur : des boules de 64 à 136 pixels, treize sur la
   largeur d'un écran moyen, avec une rangée et une colonne qui débordent de
   chaque côté pour que le mur continue au-delà du bord. Une boule est
   toujours au milieu de l'écran visible, comme dans le mur dessiné en CSS
   (mur.css) : la toile prend sa place sans que rien ne bouge. Sur un
   téléphone, le mur est aussi haut que l'écran barres repliées, mais sa
   boule du milieu est au milieu de l'écran barres dépliées, là où est le
   bouton NO NAME (infos.css). */

import type { BouleMur, GrilleMur } from "./types.ts";

/* Un peu plus grandes qu'avant (14 sur la largeur, 128 px au plus), demande d'Anaïs du 16.12.2026. */
const COTE_MIN = 64;
const COTE_MAX = 136;
const BOULES_SUR_LA_LARGEUR = 13;
/** Une boule est un peu plus large que haute, comme celles du vrai mur. */
export const RAPPORT_HAUTEUR = 0.94;

/** Un nombre impair de boules, pour qu'il y en ait une au milieu. */
function impair(n: number): number {
  return n % 2 === 0 ? n + 1 : n;
}

/** La largeur d'une boule, en pixels CSS, sur un mur de cette largeur. */
export function coteDesBoules(largeur: number): number {
  return Math.min(COTE_MAX, Math.max(COTE_MIN, largeur / BOULES_SUR_LA_LARGEUR));
}

/**
 * `finesse` : pixels de toile par pixel CSS ; `centreY` : la hauteur (pixels
 * CSS) du milieu de la boule centrale, au milieu du mur par défaut.
 */
export function construireGrille(largeur: number, hauteur: number, finesse: number, centreY = hauteur / 2): GrilleMur {
  const cote = coteDesBoules(largeur);
  const haut = cote * RAPPORT_HAUTEUR;
  const colonnes = impair(Math.ceil(largeur / cote) + 2);
  /* Autant de rangées au-dessus qu'au-dessous de la boule centrale, plus une qui déborde. */
  const demi = Math.ceil((Math.max(centreY, hauteur - centreY) - haut / 2) / haut) + 1;
  const rangees = demi * 2 + 1;
  const origineX = (largeur - colonnes * cote) / 2;
  const origineY = centreY - haut / 2 - demi * haut;
  const boules: BouleMur[] = [];
  let distanceMax = 0;
  let etendue = 0;
  for (let rang = 0; rang < rangees; rang += 1) {
    for (let col = 0; col < colonnes; col += 1) {
      const x = col - (colonnes - 1) / 2;
      const y = rang - (rangees - 1) / 2;
      const d = Math.hypot(x, y);
      distanceMax = Math.max(distanceMax, d);
      etendue = Math.max(etendue, Math.abs((x + y) * 0.7));
      boules.push({
        index: boules.length,
        col,
        rang,
        x,
        y,
        d,
        dIntro: d + ((col * 7 + rang * 13) % 5) * 0.35,
        angle: Math.atan2(y, x),
        px: (origineX + col * cote) * finesse,
        py: (origineY + rang * haut) * finesse,
      });
    }
  }
  return { colonnes, rangees, cote, haut, origineX, origineY, distanceMax, etendue, boules };
}

/** La boule sous un point de la toile (pixels CSS depuis son coin), en boules depuis le centre. */
export function bouleSousLePoint(grille: GrilleMur, x: number, y: number): { readonly x: number; readonly y: number } {
  const col = Math.floor((x - grille.origineX) / grille.cote);
  const rang = Math.floor((y - grille.origineY) / grille.haut);
  return { x: col - (grille.colonnes - 1) / 2, y: rang - (grille.rangees - 1) / 2 };
}
