/* Les temps de la musique, vus image par image. Sur la musique, tout ce
   qui change chez le mur (un anneau qui part, qui avance ou qui finit)
   attend un temps : il tombe alors avec les éclats des tableaux, au lieu
   d'ajouter un éclat entre deux temps. */

import type { Temps } from "./anneau.ts";
import type { Cadence } from "./types.ts";

export interface SuiviDesTemps {
  /** Les deux derniers temps vus, en millisecondes. */
  readonly temps: Temps;
  /** Regarde la cadence à cet instant (null : aucune musique en jeu). Renvoie vrai si un temps vient de tomber. */
  regarder(cadence: Cadence | null, maintenant: number): boolean;
}

export function suivreLesTemps(): SuiviDesTemps {
  const temps = { instant: Number.NEGATIVE_INFINITY, precedent: Number.NEGATIVE_INFINITY };
  let suivie: Cadence | null = null;
  let entier = 0;
  return {
    temps,
    regarder(cadence, maintenant) {
      if (cadence === null || !cadence.musicale) {
        suivie = null;
        return false;
      }
      const battement = Math.floor(cadence.battement(maintenant));
      /* Une nouvelle musique : on attend son prochain temps. */
      if (cadence !== suivie) {
        suivie = cadence;
        entier = battement;
        return false;
      }
      if (battement === entier) return false;
      entier = battement;
      temps.precedent = temps.instant;
      temps.instant = maintenant;
      return true;
    },
  };
}
