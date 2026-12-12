/* Ce que partagent les tableaux du mur : l'instant musical qu'ils reçoivent,
   et les petits calculs qui les dessinent. Chaque tableau écrit dans
   « sortie » deux teintes (a, b), le mélange de b sur a, le niveau
   d'allumage et la part de blanc. */

import type { BouleMur, GrilleMur, Sortie } from "./types.ts";

/**
 * L'instant musical. Un seul objet, réécrit pour chaque boule : rien n'est
 * créé pendant que le mur tourne.
 */
export interface Instant {
  /** Le battement dans le tableau, de 0 à 16. */
  t: number;
  /** Le numéro du battement depuis le début : d'un battement à l'autre, les tirages changent. */
  n: number;
  /** Le coup de lumière d'un battement sur deux (le 1 et le 3), sans musique : plein au temps, puis retombe. */
  coup: number;
  /** Le sursaut de chaque battement, sur la musique : 1 au temps, puis retombe avant le suivant. */
  sursaut: number;
  /** La force de la grosse caisse de ce battement, de 0 à 1. */
  force: number;
  /** La force du clap de ce battement, de 0 à 1. */
  claque: number;
  /** L'énergie du passage, de 0 (calme) à 1 (plein). */
  energie: number;
}

export type Tableau = (boule: BouleMur, instant: Instant, a: number, b: number, sortie: Sortie, grille: GrilleMur) => void;

export function instantNul(): Instant {
  return { t: 0, n: 0, coup: 0, sursaut: 0, force: 0, claque: 0, energie: 0 };
}

export const frac = (v: number): number => v - Math.floor(v);
export const borner = (v: number): number => Math.min(1, Math.max(0, v));
export const lisser = (v: number): number => v * v * (3 - 2 * v);

/** Un tirage stable entre 0 et 1 : le même nombre donne toujours le même tirage. */
export function hasard(n: number): number {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

export function ecartAngle(a: number, b: number): number {
  return Math.abs(frac((a - b) / (Math.PI * 2) + 0.5) - 0.5) * Math.PI * 2;
}

export function ecrire(sortie: Sortie, a: number, b: number, melange: number, niveau: number, blanc: number): void {
  sortie.a = a;
  sortie.b = b;
  sortie.melange = melange;
  sortie.niveau = niveau;
  sortie.blanc = blanc;
}
