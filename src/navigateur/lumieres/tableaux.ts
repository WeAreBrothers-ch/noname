/* Les tableaux du mur : ce que chaque boule affiche à un instant donné. Le
   temps se compte en battements de musique, pour que tout tombe en rythme.
   Chaque tableau écrit dans « sortie » deux teintes (a, b), le mélange de b
   sur a, le niveau d'allumage et la part de blanc.
   Jamais plus de trois éclats par seconde sur une zone du mur, même quand
   un tableau en remplace un autre et qu'on touche le mur en même temps
   (WCAG 2.3.1 ; retour d'Eliott du 30.11.2026, « trop épileptique… ça fait
   mal à la tête ») : les coups de lumière tombent un battement sur deux
   (le 1 et le 3 de la mesure), et entre eux la lumière ne fait que glisser
   ou retomber. tests/lumieres-eclats.test.ts le vérifie image par image. */

import type { BouleMur, GrilleMur, Sortie } from "./types.ts";

export type Tableau = (boule: BouleMur, t: number, a: number, b: number, sortie: Sortie, grille: GrilleMur) => void;

const frac = (v: number): number => v - Math.floor(v);
const borner = (v: number): number => Math.min(1, Math.max(0, v));
const lisser = (v: number): number => v * v * (3 - 2 * v);
/** Le coup de lumière, un battement sur deux : plein au temps, puis retombe. */
const coup = (t: number): number => Math.exp(-frac(t / 2) * 6);

/** Un tirage stable entre 0 et 1 : le même nombre donne toujours le même tirage. */
function hasard(n: number): number {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function ecartAngle(a: number, b: number): number {
  return Math.abs(frac((a - b) / (Math.PI * 2) + 0.5) - 0.5) * Math.PI * 2;
}

function ecrire(sortie: Sortie, a: number, b: number, melange: number, niveau: number, blanc: number): void {
  sortie.a = a;
  sortie.b = b;
  sortie.melange = melange;
  sortie.niveau = niveau;
  sortie.blanc = blanc;
}

/** Tout le mur dans une teinte. */
export const uni: Tableau = (_boule, _t, a, b, sortie) => ecrire(sortie, a, b, 0, 1, 0);

/** Des bandes en diagonale qui glissent d'une boule par battement. */
const bandes: Tableau = (boule, t, a, b, sortie) => {
  const vague = Math.sin(((boule.x + boule.y) * 0.5 - t) * (Math.PI / 3));
  ecrire(sortie, a, b, lisser(borner(0.5 + vague * 1.6)), 0.82 + 0.18 * coup(t), 0);
};

/** Des anneaux qui partent du centre, deux teintes en alternance. */
const anneaux: Tableau = (boule, t, a, b, sortie) => {
  const vague = Math.sin((boule.d - t * 0.75) * (Math.PI / 2));
  ecrire(sortie, a, b, lisser(borner(0.5 + vague * 1.6)), 0.7 + 0.3 * coup(t), 0);
};

/** Deux colonnes qui courent l'une vers l'autre sur le mur à demi éteint, une traversée par mesure. */
const chenillard: Tableau = (boule, t, a, b, sortie, grille) => {
  const tete = frac(t / 4) * (grille.colonnes + 4) - 2;
  const trainee = (e: number): number => (e >= 0 && e < 4 ? 1 - e / 4 : 0);
  const v = Math.max(trainee(tete - boule.col), trainee(tete - (grille.colonnes - 1 - boule.col)));
  ecrire(sortie, a, b, v, 0.5 + 0.5 * v, v > 0.85 ? 0.35 : 0);
};

/** Un damier qui s'inverse sur chaque battement, avec un éclat au temps. */
const damier: Tableau = (boule, t, a, b, sortie) => {
  const pair = (boule.col + boule.rang + Math.floor(t)) % 2 === 0;
  ecrire(sortie, a, b, pair ? 0 : 1, 0.5 + 0.5 * coup(t), 0);
};

/** Des paillettes : à chaque coup, une boule sur sept éclate en blanc et une sur huit passe à l'autre teinte. */
const paillettes: Tableau = (boule, t, a, b, sortie) => {
  const tirage = hasard(boule.index * 7.31 + Math.floor(t / 2) * 1.97);
  const eclat = tirage < 0.14 ? coup(t) : 0;
  const couleur = tirage > 0.875 ? 1 - frac(t / 2) * 0.6 : 0;
  ecrire(sortie, a, b, couleur, 0.6 + 0.2 * coup(t), eclat);
};

/** Deux faisceaux de projecteur qui tournent autour du centre. */
const phares: Tableau = (boule, t, a, b, sortie) => {
  const angle = t * (Math.PI / 4);
  const ecart = Math.min(ecartAngle(boule.angle, angle), ecartAngle(boule.angle, angle + Math.PI));
  const faisceau = lisser(borner((0.75 - ecart) / 0.45));
  ecrire(sortie, a, b, faisceau, 0.5 + 0.5 * faisceau, faisceau * faisceau * 0.5);
};

export const PROGRAMME: readonly Tableau[] = [bandes, anneaux, chenillard, damier, paillettes, phares];
/** Durée d'un tableau, en battements. */
export const DUREE_TABLEAU = 16;
/** Durée du passage d'un tableau au suivant, en battements. */
const DUREE_PASSAGE = 2;

/* Les paires de couleurs qui se répondent, une par tableau, dans l'ordre
   (rangs dans TEINTES) : bleu et rose, magenta et turquoise, rouge et bleu,
   vert et magenta, turquoise et rose, rose et bleu. */
const PAIRES: readonly (readonly [number, number])[] = [[0, 1], [2, 3], [4, 0], [5, 2], [3, 1], [1, 0]];

/** Les deux teintes du tableau k ; « base » avance d'une paire à chaque toucher. */
export function teintesDuTableau(k: number, base: number): readonly [number, number] {
  const n = PAIRES.length;
  return PAIRES[(((base + k) % n) + n) % n] ?? [0, 1];
}

function jouer(k: number, t: number, base: number, boule: BouleMur, sortie: Sortie, grille: GrilleMur): void {
  /* Avant le premier tableau, le mur uni garde les teintes du premier. */
  const [a, b] = teintesDuTableau(Math.max(k, 0), base);
  const tableau = k < 0 ? uni : (PROGRAMME[k % PROGRAMME.length] ?? uni);
  tableau(boule, t, a, b, sortie, grille);
}

/**
 * Le mur au battement t. Un tableau en remplace un autre derrière un front
 * en diagonale, avec une crête blanche, en deux battements.
 */
export function jouerSpectacle(t: number, base: number, boule: BouleMur, sortie: Sortie, grille: GrilleMur): void {
  const k = Math.floor(t / DUREE_TABLEAU);
  const local = t - k * DUREE_TABLEAU;
  if (local >= DUREE_PASSAGE) {
    jouer(k, local, base, boule, sortie, grille);
    return;
  }
  const position = (boule.x + boule.y) * 0.7;
  const front = -grille.etendue - 1 + (local / DUREE_PASSAGE) * (grille.etendue * 2 + 2);
  if (position > front) jouer(k - 1, local + DUREE_TABLEAU, base, boule, sortie, grille);
  else jouer(k, local, base, boule, sortie, grille);
  const crete = borner(1 - Math.abs(position - front) / 0.8);
  sortie.blanc = Math.max(sortie.blanc, crete * 0.8);
}
