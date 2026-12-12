/* La cadence du mur quand aucune musique ne joue : 120 battements par
   minute depuis l'origine donnée, et les six tableaux d'origine dans
   l'ordre. */

import type { Cadence } from "./types.ts";

const BATTEMENTS_PAR_SECONDE = 2;

/** `origine` : l'instant du battement 0, en millisecondes (horloge de performance.now). */
export function cadenceLibre(origine: number): Cadence {
  return {
    musicale: false,
    battement: (maintenant) => ((maintenant - origine) / 1000) * BATTEMENTS_PAR_SECONDE,
    tableau: (k) => k,
    energie: () => 1,
    frappe: () => 1,
    claque: () => 1,
  };
}
