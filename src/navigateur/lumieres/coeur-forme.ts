/* La forme du cœur que le mur dessine en attendant la musique (coeur.ts).
   Trois cœurs en boules, du plus petit au plus grand : le mur prend le plus
   grand qui tient dans les boules qu'on voit en entier, au milieu. Autour,
   le bord : les boules où le cœur se gonfle quand il bat. */

import type { GrilleMur } from "./types.ts";

export const DEHORS = 0;
export const DEDANS = 1;
export const BORD = 2;

/** Les cœurs, du plus petit au plus grand : X pour une boule du cœur. */
const COEURS: readonly (readonly string[])[] = [
  [".X.X.", "XXXXX", "XXXXX", ".XXX.", "..X.."],
  [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."],
  [".XXX.XXX.", "XXXXXXXXX", "XXXXXXXXX", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X...."],
];

/** Une boule compte comme vue si on en voit au moins cette part : le cœur n'est jamais coupé par le bord. */
const PART_VUE = 0.9;

export interface FormeCoeur {
  /** Le rôle de chaque boule, dans l'ordre de grille.boules : DEHORS, DEDANS ou BORD. */
  readonly roles: Uint8Array;
  /** Le centre du cœur, en boules depuis le centre du mur : l'explosion part de là. */
  readonly x: number;
  readonly y: number;
  /** La distance du centre du cœur à la boule du mur la plus loin. */
  readonly portee: number;
}

/** Combien de boules d'une rangée, ou d'une colonne, on voit presque en entier. */
function vues(nombre: number, cote: number, origine: number): number {
  const etendue = nombre * cote + 2 * origine;
  let n = 0;
  for (let i = 0; i < nombre; i += 1) {
    const debut = origine + i * cote;
    if (Math.min(debut + cote, etendue) - Math.max(debut, 0) >= cote * PART_VUE) n += 1;
  }
  return n;
}

const largeurDe = (coeur: readonly string[]): number => coeur[0]?.length ?? 0;

/** La rangée du cœur posée au milieu du mur : celle où tombe son centre de gravité. */
function rangeeDuMilieu(coeur: readonly string[]): number {
  let total = 0;
  let somme = 0;
  coeur.forEach((ligne, j) => {
    const n = [...ligne].filter((signe) => signe === "X").length;
    total += n;
    somme += n * j;
  });
  return total === 0 ? 0 : Math.round(somme / total);
}

/** Le cœur tient dans les boules vues, posé au milieu, son centre de gravité sur la rangée du milieu. */
function tient(coeur: readonly string[], colonnesVues: number, rangeesVues: number): boolean {
  const milieu = rangeeDuMilieu(coeur);
  return largeurDe(coeur) <= colonnesVues && 2 * Math.max(milieu, coeur.length - 1 - milieu) + 1 <= rangeesVues;
}

function choisir(grille: GrilleMur): readonly string[] {
  const colonnesVues = vues(grille.colonnes, grille.cote, grille.origineX);
  const rangeesVues = vues(grille.rangees, grille.haut, grille.origineY);
  return COEURS.filter((coeur) => tient(coeur, colonnesVues, rangeesVues)).at(-1) ?? COEURS[0] ?? [];
}

function poserLeCoeur(grille: GrilleMur, coeur: readonly string[], roles: Uint8Array): void {
  const premiereCol = (grille.colonnes - 1) / 2 - (largeurDe(coeur) - 1) / 2;
  const premierRang = (grille.rangees - 1) / 2 - rangeeDuMilieu(coeur);
  coeur.forEach((ligne, j) => {
    [...ligne].forEach((signe, i) => {
      const col = premiereCol + i;
      const rang = premierRang + j;
      if (signe === "X" && col >= 0 && col < grille.colonnes && rang >= 0 && rang < grille.rangees) roles[rang * grille.colonnes + col] = DEDANS;
    });
  });
}

/** Le bord : les boules qui touchent le cœur par un côté. */
function poserLeBord(grille: GrilleMur, roles: Uint8Array): void {
  const dedans = (col: number, rang: number): boolean =>
    col >= 0 && col < grille.colonnes && rang >= 0 && rang < grille.rangees && roles[rang * grille.colonnes + col] === DEDANS;
  for (const { index, col, rang } of grille.boules) {
    if (roles[index] !== DEHORS) continue;
    if (dedans(col - 1, rang) || dedans(col + 1, rang) || dedans(col, rang - 1) || dedans(col, rang + 1)) roles[index] = BORD;
  }
}

export function formeDuCoeur(grille: GrilleMur): FormeCoeur {
  const roles = new Uint8Array(grille.boules.length);
  poserLeCoeur(grille, choisir(grille), roles);
  poserLeBord(grille, roles);
  const membres = grille.boules.filter((boule) => roles[boule.index] === DEDANS);
  const x = membres.reduce((somme, boule) => somme + boule.x, 0) / Math.max(1, membres.length);
  const y = membres.reduce((somme, boule) => somme + boule.y, 0) / Math.max(1, membres.length);
  const portee = Math.max(1, ...grille.boules.map((boule) => Math.hypot(boule.x - x, boule.y - y)));
  return { roles, x, y, portee };
}
