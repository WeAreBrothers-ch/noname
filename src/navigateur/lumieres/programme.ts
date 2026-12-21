/* Le programme du mur : quel tableau joue à quel battement, dans quelles
   teintes, et comment l'un passe à l'autre. Un tableau dure une phrase de
   seize battements.
   - Sans musique, les six tableaux d'origine (tableaux.ts) s'enchaînent
     dans l'ordre ; l'un remplace l'autre derrière un front en diagonale,
     avec une crête blanche, en deux battements.
   - Sur la musique, la cadence choisit pour chaque phrase un des tableaux
     qui frappent (tableaux-musique.ts). Le dernier temps d'une phrase, le
     mur retient son souffle ; le premier de la suivante, il s'allume tout
     entier. Entre les deux, le bouton NO NAME envoie ses anneaux de
     couleur autour de lui (rayons.ts) et bat sur chaque temps. */

import { borner, frac, instantNul, type Tableau } from "./motifs.ts";
import { anneaux, bandes, chenillard, damier, paillettes, phares, uni } from "./tableaux.ts";
import { rayonner, type Source } from "./rayons.ts";
import { etincelles, ouverture, PROGRAMME_MUSICAL, souffle } from "./tableaux-musique.ts";
import { teinteAuRang } from "./teintes.ts";
import type { BouleMur, Cadence, GrilleMur, Sortie } from "./types.ts";

const PROGRAMME_LIBRE: readonly Tableau[] = [bandes, anneaux, chenillard, damier, paillettes, phares];
/** Durée d'un tableau, en battements. */
export const DUREE_TABLEAU = 16;
/** Durée du passage d'un tableau au suivant sans musique, en battements. */
const DUREE_PASSAGE = 2;

/* Les paires de couleurs qui se répondent, une par tableau, dans l'ordre
   (rangs dans TEINTES : 0 rose, 1 jaune, 2 vert) : rose et jaune, jaune
   et vert, vert et rose, puis les mêmes dans l'autre sens. */
const PAIRES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]];

/** Les deux teintes du tableau k ; « base » avance d'une paire à chaque toucher. */
export function teintesDuTableau(k: number, base: number): readonly [number, number] {
  const n = PAIRES.length;
  return PAIRES[(((base + k) % n) + n) % n] ?? [0, 1];
}

/** Un seul instant, réécrit pour chaque boule : rien n'est créé pendant que le mur tourne. */
const instant = instantNul();

function jouerLibre(k: number, t: number, base: number, boule: BouleMur, sortie: Sortie, grille: GrilleMur, cadence: Cadence): void {
  /* Avant le premier tableau, le mur uni garde les teintes du premier. */
  const [a, b] = teintesDuTableau(Math.max(k, 0), base);
  const tableau = k < 0 ? uni : (PROGRAMME_LIBRE[cadence.tableau(k) % PROGRAMME_LIBRE.length] ?? uni);
  instant.t = t;
  instant.coup = Math.exp(-frac(t / 2) * 6);
  tableau(boule, instant, a, b, sortie, grille);
}

/** Sans musique : un tableau en remplace un autre derrière un front en diagonale, avec une crête blanche. */
function jouerSansMusique(t: number, base: number, boule: BouleMur, sortie: Sortie, grille: GrilleMur, cadence: Cadence): void {
  const k = Math.floor(t / DUREE_TABLEAU);
  const local = t - k * DUREE_TABLEAU;
  if (local >= DUREE_PASSAGE) {
    jouerLibre(k, local, base, boule, sortie, grille, cadence);
    return;
  }
  const position = (boule.x + boule.y) * 0.7;
  const front = -grille.etendue - 1 + (local / DUREE_PASSAGE) * (grille.etendue * 2 + 2);
  if (position > front) jouerLibre(k - 1, local + DUREE_TABLEAU, base, boule, sortie, grille, cadence);
  else jouerLibre(k, local, base, boule, sortie, grille, cadence);
  const crete = borner(1 - Math.abs(position - front) / 0.8);
  sortie.blanc = Math.max(sortie.blanc, crete * 0.8);
}

/** La plus sombre des deux teintes pour le repos, la plus claire pour les éclats. */
function sombrePuisVive([a, b]: readonly [number, number]): readonly [number, number] {
  return teinteAuRang(a).clarte <= teinteAuRang(b).clarte ? [a, b] : [b, a];
}

/** Le dernier temps d'une phrase : le mur retient son souffle, le bouton aussi. */
const estUnSouffle = (t: number): boolean => t - Math.floor(t / DUREE_TABLEAU) * DUREE_TABLEAU >= DUREE_TABLEAU - 1;

/** La lumière d'un temps tient jusqu'au suivant ; plus longtemps dans les passages calmes. */
const sursautDuTemps = (t: number, energie: number): number => Math.exp(-frac(t) * (1.4 + energie));

/** Sur la musique : tout ce qui s'allume part d'un temps. */
function jouerSurLaMusique(t: number, base: number, boule: BouleMur, sortie: Sortie, grille: GrilleMur, cadence: Cadence, source: Source | null): void {
  const k = Math.floor(t / DUREE_TABLEAU);
  const local = t - k * DUREE_TABLEAU;
  const n = Math.floor(t);
  instant.t = local;
  instant.n = n;
  instant.energie = borner(cadence.energie(n));
  instant.force = borner(cadence.frappe(n));
  instant.claque = borner(cadence.claque(n));
  instant.sursaut = sursautDuTemps(t, instant.energie);
  const [sombre, vive] = sombrePuisVive(teintesDuTableau(k, base));
  let tableau = PROGRAMME_MUSICAL[cadence.tableau(k) % PROGRAMME_MUSICAL.length] ?? etincelles;
  if (local < 1) tableau = ouverture;
  else if (estUnSouffle(t)) tableau = souffle;
  tableau(boule, instant, sombre, vive, sortie, grille);
  if (source !== null && tableau !== souffle) rayonner(n, instant.sursaut, base, boule, source, sortie);
}

/** Le mur au battement t de la cadence qu'il suit ; `source` : le bouton qui envoie ses rayons sur la musique, s'il y en a un. */
export function jouerSpectacle(t: number, base: number, boule: BouleMur, sortie: Sortie, grille: GrilleMur, cadence: Cadence, source: Source | null): void {
  if (cadence.musicale) jouerSurLaMusique(t, base, boule, sortie, grille, cadence, source);
  else jouerSansMusique(t, base, boule, sortie, grille, cadence);
}

/** Le battement du bouton sur la musique, de 0 à 1 : plein au temps, plus fort quand la grosse caisse tape ; rien pendant le souffle. */
export function poulsSurLaMusique(t: number, cadence: Cadence): number {
  if (estUnSouffle(t)) return 0;
  const n = Math.floor(t);
  return sursautDuTemps(t, borner(cadence.energie(n))) * (0.55 + 0.45 * borner(cadence.frappe(n)));
}

/** L'éclat blanc d'une boule que l'anneau d'un toucher atteint sur la musique : plein au temps, puis retombe. */
export function eclatDeFront(t: number, sortie: Sortie): void {
  const v = Math.exp(-frac(t) * 4);
  sortie.niveau = Math.max(sortie.niveau, v);
  sortie.blanc = Math.max(sortie.blanc, v * 0.9);
}
