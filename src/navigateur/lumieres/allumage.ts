/* L'allumage du mur à l'arrivée (« Le mur s'allume », choix d'Eliott du
   04.12.2026) : les boules s'allument en vague depuis le centre, chacune
   comme une lampe, pleine, un creux, puis pleine. */

import type { BouleMur } from "./types.ts";

const ATTENTE_ALLUMAGE = 0.25;
/** Retard de l'allumage par boule de distance au centre, en secondes. */
const PAS_ALLUMAGE = 0.095;
const DUREE_LAMPE = 0.32;

/** Le sursaut d'une lampe qui s'allume : pleine, un creux, puis pleine. `age` en secondes. */
export function allumage(age: number): number {
  const p = age / DUREE_LAMPE;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (p < 0.35) return p / 0.35;
  if (p < 0.55) return 1 - ((p - 0.35) / 0.2) * 0.55;
  return 0.45 + ((p - 0.55) / 0.45) * 0.55;
}

/** La fin de l'allumage, en secondes depuis l'arrivée, pour un mur dont la boule la plus loin du centre est à cette distance. */
export function finDeLAllumage(distanceMax: number): number {
  return ATTENTE_ALLUMAGE + (distanceMax + 1.4) * PAS_ALLUMAGE + DUREE_LAMPE;
}

/** Le niveau d'une boule pendant l'allumage, `secondes` après l'arrivée. */
export function allumageDeLaBoule(boule: BouleMur, secondes: number): number {
  return allumage(secondes - ATTENTE_ALLUMAGE - boule.dIntro * PAS_ALLUMAGE);
}
