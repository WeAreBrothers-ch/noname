/* L'anneau qui traverse le mur quand on le touche, ou quand la musique part
   ou s'arrête : derrière lui, le mur a ses nouvelles teintes et sa
   nouvelle cadence. Sans musique, il avance d'un mouvement continu, avec
   une crête blanche. Quand il emmène le mur sur la musique, il avance par
   bonds, un à chaque temps, et les boules qu'il vient d'atteindre
   s'allument en blanc sur ce temps : sur la musique, rien ne s'allume
   entre deux temps (tableaux-musique.ts). */

import type { Cadence } from "./types.ts";

/** Vitesse de l'anneau, en boules par seconde. */
const VITESSE_ANNEAU = 9;
/** Un anneau par bonds que la musique arrêtée a figé s'achève d'un coup, ce temps après qu'il aurait dû finir (ms). */
const PATIENCE_MS = 2000;

export interface Anneau {
  readonly x: number;
  readonly y: number;
  /** Départ, en millisecondes (horloge de performance.now). */
  readonly depuis: number;
  /** Le décalage des teintes derrière l'anneau : un pour un toucher, zéro pour la musique. */
  readonly decalage: number;
  /** La cadence que le mur prend derrière l'anneau. */
  readonly cadence: Cadence;
  /** Vrai s'il avance par bonds, au temps de la musique. */
  readonly auTemps: boolean;
}

/** Les deux derniers temps de la musique, en millisecondes : celui qui vient de tomber et le précédent. */
export interface Temps {
  readonly instant: number;
  readonly precedent: number;
}

/** Ce que l'anneau fait à une boule. Un seul objet, réécrit pour chaque boule. */
export interface Passage {
  /** La boule est derrière l'anneau : elle a ses nouvelles teintes et sa nouvelle cadence. */
  derriere: boolean;
  /** L'anneau par bonds vient de l'atteindre, à ce temps. */
  front: boolean;
  /** La crête blanche de l'anneau continu, de 0 à 1. */
  crete: number;
}

export function creerAnneau(x: number, y: number, depuis: number, decalage: number, cadence: Cadence): Anneau {
  return { x, y, depuis, decalage, cadence, auTemps: cadence.musicale };
}

/** Le rayon de l'anneau à cet instant, en boules. */
function rayon(anneau: Anneau, instant: number): number {
  return Math.max(0, ((instant - anneau.depuis) / 1000) * VITESSE_ANNEAU);
}

/** L'anneau a traversé tout le mur, même parti d'un bord. */
export function anneauFini(anneau: Anneau, maintenant: number, temps: Temps, distanceMax: number): boolean {
  const traversee = distanceMax * 2 + 2;
  if (!anneau.auTemps) return rayon(anneau, maintenant) > traversee;
  return rayon(anneau, temps.instant) > traversee || maintenant - anneau.depuis > (traversee / VITESSE_ANNEAU) * 1000 + PATIENCE_MS;
}

export function passageVide(): Passage {
  return { derriere: false, front: false, crete: 0 };
}

/** Aucun anneau ne passe : la boule reste comme elle est. */
export function viderPassage(ici: Passage): void {
  ici.derriere = false;
  ici.front = false;
  ici.crete = 0;
}

/** Ce que l'anneau fait à la boule en (x, y) à cet instant. */
export function passer(anneau: Anneau, x: number, y: number, maintenant: number, temps: Temps, ici: Passage): void {
  const distance = Math.hypot(x - anneau.x, y - anneau.y);
  const r = rayon(anneau, anneau.auTemps ? temps.instant : maintenant);
  ici.derriere = distance < r;
  ici.front = anneau.auTemps && ici.derriere && distance >= rayon(anneau, temps.precedent);
  ici.crete = anneau.auTemps ? 0 : Math.max(0, 1 - Math.abs(distance - r));
}
