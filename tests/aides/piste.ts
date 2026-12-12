/* Des pistes de synthèse pour les tests : un tempo fixe, et pour chaque
   battement une énergie et une force de grosse caisse données. */

import type { Piste } from "../../src/commun/piste.ts";

/** Un tirage stable entre 0 et 1, différent pour chaque n. */
export function hasard(n: number): number {
  const s = Math.sin(n * 91.345 + 7.13) * 43758.5453;
  return s - Math.floor(s);
}

export interface Synthese {
  readonly bpm: number;
  readonly duree: number;
  readonly premier?: number;
  readonly phrase?: number;
  readonly energie?: (rang: number) => number;
  readonly frappe?: (rang: number) => number;
  readonly claque?: (rang: number) => number;
}

export function pisteDeSynthese({ bpm, duree, premier = 0.5, phrase = 0, energie = () => 1, frappe = () => 1, claque = (rang) => (rang % 2) }: Synthese): Piste {
  const periode = 60 / bpm;
  const battements = Array.from({ length: Math.floor((duree - premier) / periode) }, (_, rang) => premier + rang * periode);
  return {
    titre: "Essai",
    artiste: "Batterie",
    fichier: "piste.m4a",
    duree,
    battements,
    phrase,
    energie: battements.map((_, rang) => energie(rang)),
    frappe: battements.map((_, rang) => frappe(rang)),
    claque: battements.map((_, rang) => claque(rang)),
  };
}
