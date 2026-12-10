/* Un cœur du mur prêt à tourner image par image, sur un écran de bureau,
   pour tests/lumieres-coeur.test.ts et tests/lumieres-coeur-depart.test.ts. */

import { finDeLAllumage } from "../../src/navigateur/lumieres/allumage.ts";
import { creerCoeur, type Coeur } from "../../src/navigateur/lumieres/coeur.ts";
import { DEDANS, formeDuCoeur } from "../../src/navigateur/lumieres/coeur-forme.ts";
import { construireGrille } from "../../src/navigateur/lumieres/grille.ts";
import type { BouleMur, GrilleMur } from "../../src/navigateur/lumieres/types.ts";

/** La durée d'une image, en ms. */
export const IMAGE = 1000 / 60;

export const GRILLE: GrilleMur = construireGrille(1440, 820, 1);

/** La fin de l'allumage du mur, en ms. */
export const FIN_ALLUMAGE = finDeLAllumage(GRILLE.distanceMax) * 1000;

/** La boule au milieu du cœur. */
export function centreDuCoeur(): BouleMur {
  const forme = formeDuCoeur(GRILLE);
  const centre = GRILLE.boules.find((b) => forme.roles[b.index] === DEDANS && b.x === 0 && b.y === 0);
  if (centre === undefined) throw new Error("Aucune boule du cœur au milieu du mur.");
  return centre;
}

export function nouveauCoeur(sansMouvement = false): Coeur {
  const coeur = creerCoeur(() => sansMouvement);
  coeur.commencer(0, GRILLE);
  coeur.avancer(0, GRILLE);
  return coeur;
}

/** Fait tourner le cœur de `depuis` à `jusqua` (ms) ; renvoie le premier instant où il lâche le mur, ou null. */
export function tourner(coeur: Coeur, depuis: number, jusqua: number): number | null {
  for (let maintenant = depuis; maintenant <= jusqua; maintenant += IMAGE) {
    if (!coeur.avancer(maintenant, GRILLE)) return maintenant;
  }
  return null;
}
