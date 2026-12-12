/* Les formes partagées par les parties du mur de lumières. */

import type { Source } from "./rayons.ts";

/**
 * Ce qu'une boule affiche à un instant : deux teintes (rangs dans TEINTES),
 * la part de la seconde posée sur la première, le niveau d'allumage (0 à 1)
 * et la part de blanc. Un seul objet, réécrit pour chaque boule à chaque
 * image : rien n'est créé pendant que le mur tourne.
 */
export interface Sortie {
  a: number;
  b: number;
  melange: number;
  niveau: number;
  blanc: number;
}

export function sortieEteinte(): Sortie {
  return { a: 0, b: 0, melange: 0, niveau: 0, blanc: 0 };
}

/**
 * Ce qui mène le mur : sa propre cadence de 120 battements par minute
 * (lumieres/cadence.ts), ou la musique quand elle joue
 * (musique/cadence-musicale.ts). Le temps se compte en battements ; un
 * tableau dure seize battements (programme.ts).
 */
export interface Cadence {
  /** Vrai pour la musique : le mur joue alors les tableaux qui frappent (tableaux-musique.ts), et ce qui change chez lui attend un temps. */
  readonly musicale: boolean;
  /** Le battement à cet instant (millisecondes, horloge de performance.now). */
  battement(maintenant: number): number;
  /** Le tableau joué pendant la phrase k, en rang dans le programme de la cadence. */
  tableau(k: number): number;
  /** L'énergie de la musique au battement n, de 0 (le passage le plus calme) à 1 (le plus fort). */
  energie(n: number): number;
  /** La force de la grosse caisse au battement n, de 0 à 1. */
  frappe(n: number): number;
  /** La force des claps au battement n, de 0 à 1. */
  claque(n: number): number;
}

/**
 * Où en est la musique au départ, pour le cœur du mur (coeur.ts) : elle
 * attend un geste du visiteur, elle arrive (le geste est là, le son se
 * charge), elle joue, ou elle ne viendra pas (coupée avant de partir, ou
 * illisible).
 */
export type AppelMusique = "attend" | "arrive" | "joue" | "renonce";

/** Une boule du grand mur. x et y comptent en boules depuis le centre du mur. */
export interface BouleMur {
  readonly index: number;
  readonly col: number;
  readonly rang: number;
  readonly x: number;
  readonly y: number;
  /** Distance au centre, en boules. */
  readonly d: number;
  /** La distance de l'allumage : celle au centre, un peu brouillée pour que la vague ne soit pas un cercle parfait. */
  readonly dIntro: number;
  /** Angle autour du centre, pour les projecteurs qui tournent. */
  readonly angle: number;
  /** Coin haut gauche de la case sur la toile, en pixels de toile. */
  readonly px: number;
  readonly py: number;
}

export interface GrilleMur {
  readonly colonnes: number;
  readonly rangees: number;
  /** Largeur et hauteur d'une case, en pixels CSS. */
  readonly cote: number;
  readonly haut: number;
  /** Coin haut gauche de la première case, en pixels CSS (négatif : le mur déborde). */
  readonly origineX: number;
  readonly origineY: number;
  /** La plus grande distance d'une boule au centre. */
  readonly distanceMax: number;
  /** Jusqu'où va le front en diagonale qui fait passer d'un tableau à l'autre. */
  readonly etendue: number;
  readonly boules: readonly BouleMur[];
}

/** Le spectacle du mur (spectacle.ts) : son allumage, ses tableaux, ses anneaux, et ce que la page en reprend. */
export interface Spectacle {
  /** Le spectacle commence à cet instant (millisecondes, horloge de performance.now). */
  commencer(maintenant: number, grille: GrilleMur): void;
  immobile(): boolean;
  regler(sansMouvement: boolean): void;
  avancer(maintenant: number, grille: GrilleMur): void;
  /** Un toucher en (x, y), en boules depuis le centre. Renvoie faux s'il arrive trop tôt après le précédent anneau. */
  toucher(x: number, y: number, maintenant: number): boolean;
  /** Le mur suit cette cadence (la musique), ou reprend la sienne (null), derrière un anneau parti du centre, ou aussitôt. */
  suivre(cadence: Cadence | null, maintenant: number, aussitot?: boolean): void;
  /** La teinte principale du moment (rang dans TEINTES), que le bouton NO NAME reprend. */
  teinte(maintenant: number): number;
  /** Le battement du bouton NO NAME sur la musique, de 0 (sans musique, sans mouvement) à 1. */
  pouls(maintenant: number): number;
  /** Le battement de la cadence suivie à cet instant : la page change ses signes à chaque nouveau temps (suiveurs.ts). */
  battement(maintenant: number): number;
  /** Le bouton NO NAME est là, en boules depuis le centre du mur, ou nulle part. */
  viser(source: Source | null): void;
  etat(boule: BouleMur, maintenant: number, sortie: Sortie, grille: GrilleMur): void;
}
