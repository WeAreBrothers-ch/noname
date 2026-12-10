/* Les rayons du bouton NO NAME (demande d'Eliott du 08.12.2026 : « le
   bouton bat sur les temps de la musique et chaque temps envoie une vague
   de couleur dans le mur »). Sur la musique, les boules qui entourent la
   gélule s'allument à chaque temps en anneaux qui en suivent la forme,
   arrondis aux deux bouts : le plus proche dans une nouvelle couleur, les
   suivants dans les couleurs des temps d'avant, de plus en plus faibles. D'un temps à l'autre, chaque
   couleur avance d'un anneau : le bouton envoie ses couleurs dans le mur.
   Rien ne s'allume entre deux temps : chaque boule s'allume au plus une
   fois par temps, puis retombe (WCAG 2.3.1, tests/lumieres-eclats.test.ts). */

import { ecrire } from "./motifs.ts";
import { TEINTES } from "./teintes.ts";
import type { BouleMur, Sortie } from "./types.ts";

/**
 * Le bouton est une gélule couchée, longue de cinq boules et haute de deux :
 * les points à une boule du segment qui va d'une boule et demie à gauche de
 * son centre à une boule et demie à droite. Les boules de la rangée du
 * dessus et du dessous, à moitié cachées, font le premier anneau.
 */
const RAYON_DU_BOUTON = 1;
const DEMI_SEGMENT = 1.5;
/**
 * Une boule compte dans un anneau dès que son centre en est à un dixième de
 * boule : celles dont le centre tombe sur le bord de la gélule (à moitié
 * cachées) sont toutes au premier anneau, en haut comme en bas, même si le
 * bouton est à un demi-pixel du milieu du mur.
 */
const AVANCE = 0.1;

/** La force de chaque anneau, du plus proche du bouton au plus loin. */
const FORCES: readonly number[] = [1, 0.62, 0.34];

/** Le centre du bouton, en boules depuis le centre du mur (il bouge quand la page des carrés défile). */
export interface Source {
  x: number;
  y: number;
}

/**
 * Où est le bouton. La page peut défiler entre deux temps : les rayons
 * partent de l'endroit où était le bouton au dernier temps, pour qu'aucune
 * boule ne change d'anneau, et donc de lumière, entre deux temps.
 */
export interface Visee {
  /** Le bouton est là maintenant, ou nulle part (null). */
  viser(source: Source | null): void;
  /** Un temps tombe : les rayons partent désormais de là. */
  retenir(): void;
  /** D'où partent les rayons, s'ils partent de quelque part. */
  source(): Source | null;
}

export function creerVisee(): Visee {
  let vue: Source | null = null;
  let retenue: Source | null = null;
  return {
    viser(source) {
      vue = source === null ? null : { x: source.x, y: source.y };
    },
    retenir() {
      retenue = vue;
    },
    source: () => retenue,
  };
}

/** L'anneau où se trouve la boule autour du bouton : 0 pour celles qui le touchent, négatif sous le bouton. */
export function anneauDuBouton(boule: BouleMur, source: Source): number {
  const horsDuSegment = Math.max(Math.abs(boule.x - source.x) - DEMI_SEGMENT, 0);
  const ecart = Math.hypot(horsDuSegment, boule.y - source.y) - RAYON_DU_BOUTON;
  return Math.floor(ecart + AVANCE);
}

/**
 * Donne à la boule la couleur de l'anneau du bouton qui passe sur elle à
 * ce temps, allumée au moins à la force de l'anneau. La couleur ne change
 * qu'aux temps : entre deux temps, la boule ne fait que retomber, que sa
 * lumière vienne de l'anneau ou du tableau (WCAG 2.3.1). `n` : le numéro
 * du temps ; `sursaut` : 1 au temps, puis retombe ; `base` : le décalage
 * des teintes que le visiteur a donné en touchant le mur.
 */
export function rayonner(n: number, sursaut: number, base: number, boule: BouleMur, source: Source, sortie: Sortie): void {
  const anneau = anneauDuBouton(boule, source);
  const force = FORCES[anneau];
  if (force === undefined) return;
  const teinte = rangDeTeinte(base + n - anneau);
  ecrire(sortie, teinte, teinte, 1, Math.max(sortie.niveau, sursaut * force), sortie.blanc);
}

/** Un rang dans TEINTES, quel que soit le nombre de temps passés. */
function rangDeTeinte(rang: number): number {
  const n = TEINTES.length;
  return ((rang % n) + n) % n;
}
