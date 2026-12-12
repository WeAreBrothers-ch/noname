/* La forme du cœur que le mur dessine en attendant la musique (coeur.ts).
   Trois cœurs en boules, du plus petit au plus grand : le mur prend le plus
   grand qui tient dans les boules qu'on voit en entier, autour du bouton NO
   NAME (au milieu de l'écran, ou en haut de la page des infos d'un
   téléphone). Autour, le bord : les boules où le cœur se gonfle quand il bat. */

import type { Source } from "./rayons.ts";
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

/** Les colonnes, ou les rangées, qu'on voit presque en entier : de la première à la dernière. */
interface Plage {
  readonly premier: number;
  readonly dernier: number;
}

/** L'écran visible est centré sur le mur : il s'étend de 0 à la taille du mur moins deux fois sa marge. */
function vues(nombre: number, cote: number, origine: number): Plage {
  const etendue = nombre * cote + 2 * origine;
  let premier = nombre;
  let dernier = -1;
  for (let i = 0; i < nombre; i += 1) {
    const debut = origine + i * cote;
    if (Math.min(debut + cote, etendue) - Math.max(debut, 0) < cote * PART_VUE) continue;
    premier = Math.min(premier, i);
    dernier = i;
  }
  return { premier, dernier };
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

/** La boule du milieu du bouton : la colonne et la rangée du mur où tombe le centre du cœur. */
interface Milieu {
  readonly col: number;
  readonly rang: number;
}

/** La première colonne et la première rangée du cœur : son milieu sur celui du bouton, son centre de gravité sur sa rangée. */
function coin(coeur: readonly string[], milieu: Milieu): Milieu {
  return { col: milieu.col - (largeurDe(coeur) - 1) / 2, rang: milieu.rang - rangeeDuMilieu(coeur) };
}

/** Le cœur, posé sur le bouton, tient dans les boules vues. */
function tient(coeur: readonly string[], milieu: Milieu, colonnes: Plage, rangees: Plage): boolean {
  const { col, rang } = coin(coeur, milieu);
  return col >= colonnes.premier && col + largeurDe(coeur) - 1 <= colonnes.dernier && rang >= rangees.premier && rang + coeur.length - 1 <= rangees.dernier;
}

function choisir(grille: GrilleMur, milieu: Milieu): readonly string[] {
  const colonnes = vues(grille.colonnes, grille.cote, grille.origineX);
  const rangees = vues(grille.rangees, grille.haut, grille.origineY);
  return COEURS.filter((coeur) => tient(coeur, milieu, colonnes, rangees)).at(-1) ?? COEURS[0] ?? [];
}

function poserLeCoeur(grille: GrilleMur, coeur: readonly string[], milieu: Milieu, roles: Uint8Array): void {
  const { col: premiereCol, rang: premierRang } = coin(coeur, milieu);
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

/** Le cœur autour du bouton, dont `centre` donne la place en boules depuis le centre du mur (au centre par défaut). */
export function formeDuCoeur(grille: GrilleMur, centre: Source = { x: 0, y: 0 }): FormeCoeur {
  const roles = new Uint8Array(grille.boules.length);
  const milieu: Milieu = { col: (grille.colonnes - 1) / 2 + Math.round(centre.x), rang: (grille.rangees - 1) / 2 + Math.round(centre.y) };
  poserLeCoeur(grille, choisir(grille, milieu), milieu, roles);
  poserLeBord(grille, roles);
  const membres = grille.boules.filter((boule) => roles[boule.index] === DEDANS);
  const x = membres.reduce((somme, boule) => somme + boule.x, 0) / Math.max(1, membres.length);
  const y = membres.reduce((somme, boule) => somme + boule.y, 0) / Math.max(1, membres.length);
  const portee = Math.max(1, ...grille.boules.map((boule) => Math.hypot(boule.x - x, boule.y - y)));
  return { roles, x, y, portee };
}
