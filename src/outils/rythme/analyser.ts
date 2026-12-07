/* L'analyse complète d'un morceau : du signal brut aux battements, à la phrase
   et à ce que porte chaque battement (voir spectre.ts, battements.ts,
   structure.ts). */

import { estimerPeriode, suivreBattements } from "./battements.ts";
import { calculerSpectre, instantDeTranche, PAS } from "./spectre.ts";
import { decrireStructure } from "./structure.ts";

const BATTEMENTS_MIN = 32;
/* Une attaque franche se repère dans la tranche dont le milieu la précède de
   27 ms : le niveau, mesuré en logarithme, monte dès qu'elle entre dans la
   fenêtre. Mesuré sur des batteries de synthèse de 96 à 128 battements par
   minute (tests/rythme.test.ts). */
const AVANCE_DES_ATTAQUES = 0.027;
/* Un rythme se reconnaît à des attaques nettement plus fortes sur les
   battements qu'ailleurs : 2,3 fois sur Everybody Dance, 1,1 sur du bruit ou
   des accords tenus, et presque aucune attaque sur un son continu. */
const NETTETE_MIN = 1.5;
const FORCE_MIN = 1;

export interface Analyse {
  /** L'instant de chaque battement, en secondes. */
  readonly battements: number[];
  readonly phrase: number;
  readonly energie: number[];
  readonly frappe: number[];
  readonly claque: number[];
  /** Le tempo médian, en battements par minute. */
  readonly tempo: number;
}

/** L'attaque la plus forte à deux tranches près. */
function pointe(attaques: Float64Array, t: number): number {
  let plusForte = 0;
  for (let d = -2; d <= 2; d += 1) plusForte = Math.max(plusForte, attaques[Math.round(t) + d] ?? 0);
  return plusForte;
}

/** Vrai si les attaques sur les battements dépassent nettement celles de n'importe quel instant. */
function rythmeMarque(attaques: Float64Array, tranches: readonly number[]): boolean {
  const surLesBattements = tranches.reduce((somme, t) => somme + pointe(attaques, t), 0) / Math.max(1, tranches.length);
  const instants = Array.from({ length: Math.floor(attaques.length / 7) }, (_, rang) => rang * 7);
  const nImporteOu = instants.reduce((somme, t) => somme + pointe(attaques, t), 0) / Math.max(1, instants.length);
  return surLesBattements >= FORCE_MIN && surLesBattements >= nImporteOu * NETTETE_MIN;
}

function mediane(valeurs: readonly number[]): number {
  const rangees = [...valeurs].sort((a, b) => a - b);
  return rangees[Math.floor(rangees.length / 2)] ?? 0;
}

export function analyserMorceau(signal: Float32Array, frequence: number): Analyse {
  const spectre = calculerSpectre(signal, frequence);
  const periode = estimerPeriode(spectre.attaques, PAS / frequence);
  const tranches = suivreBattements(spectre.attaques, periode);
  if (tranches.length < BATTEMENTS_MIN || !rythmeMarque(spectre.attaques, tranches)) {
    throw new Error("Ce morceau n'a pas de battements assez marqués pour faire danser le mur.");
  }
  const battements = tranches.map((t) => instantDeTranche(frequence, t) + AVANCE_DES_ATTAQUES);
  const ecarts = battements.slice(1).map((instant, rang) => instant - (battements[rang] ?? 0));
  return { battements, ...decrireStructure(spectre, tranches), tempo: 60 / mediane(ecarts) };
}
