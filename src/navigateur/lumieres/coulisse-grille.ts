/* La grille du mur derrière la page, et la place de chaque lettre du menu :
   une lettre par boule, un mot par rangée, des rangées vides entre les mots
   quand l'écran est assez haut. Les boules sont aussi grandes que possible
   tant que le mot le plus long tient dans la partie du mur que la page
   découvre en glissant (coulisse.css, --pousse-menu). */

import { RAPPORT_HAUTEUR } from "./grille.ts";

const COTE_MIN = 26;
const COTE_MAX = 112;

export interface Lettre {
  /** Rang du mot dans le menu. */
  readonly mot: number;
  /** Place de la lettre dans son mot. */
  readonly place: number;
  readonly caractere: string;
  /** Rang de la lettre dans tout le menu, pour l'allumage l'une après l'autre. */
  readonly ordre: number;
}

export interface BouleCoulisse {
  readonly col: number;
  readonly rang: number;
  /** Coin haut gauche de la case, en pixels CSS. */
  readonly px: number;
  readonly py: number;
  readonly lettre: Lettre | null;
}

/** Où un mot est écrit : sa première boule et sa longueur. */
export interface PlaceDuMot {
  readonly col: number;
  readonly rang: number;
  readonly longueur: number;
}

export interface GrilleCoulisse {
  readonly cote: number;
  readonly haut: number;
  readonly origineX: number;
  readonly origineY: number;
  readonly boules: readonly BouleCoulisse[];
  readonly places: readonly PlaceDuMot[];
}

/** Deux rangées vides entre les mots si l'écran est haut (téléphone), une sinon, aucune s'il est très bas. */
export function ecartEntreMots(nombreDeMots: number, rangees: number): number {
  return [3, 2, 1].find((pas) => 1 + nombreDeMots * pas <= rangees - 1) ?? 1;
}

function placerMots(mots: readonly string[], rangees: number): { lettres: Map<string, Lettre>; places: PlaceDuMot[] } {
  const ecart = ecartEntreMots(mots.length, rangees);
  const lettres = new Map<string, Lettre>();
  let ordre = 0;
  const places = mots.map((mot, numero) => {
    const rang = 1 + numero * ecart;
    const caracteres = [...mot];
    caracteres.forEach((caractere, place) => {
      lettres.set(`${1 + place},${rang}`, { mot: numero, place, caractere, ordre });
      ordre += 1;
    });
    return { col: 1, rang, longueur: caracteres.length };
  });
  return { lettres, places };
}

/** `decouverte` : la largeur du mur que la page découvre en glissant, en pixels CSS. */
export function construireCoulisse(largeur: number, hauteur: number, mots: readonly string[], decouverte: number): GrilleCoulisse {
  const plusLong = Math.max(1, ...mots.map((mot) => [...mot].length));
  const cote = Math.min(COTE_MAX, Math.max(COTE_MIN, decouverte / (plusLong + 2)));
  const haut = cote * RAPPORT_HAUTEUR;
  /* Le mur continue au-delà du bord : une demi-boule coupée à gauche et en haut. */
  const origineX = -cote / 2;
  const origineY = -haut / 2;
  const colonnes = Math.ceil((largeur - origineX) / cote);
  const rangees = Math.ceil((hauteur - origineY) / haut);
  const { lettres, places } = placerMots(mots, rangees);
  const boules: BouleCoulisse[] = [];
  for (let rang = 0; rang < rangees; rang += 1) {
    for (let col = 0; col < colonnes; col += 1) {
      boules.push({ col, rang, px: origineX + col * cote, py: origineY + rang * haut, lettre: lettres.get(`${col},${rang}`) ?? null });
    }
  }
  return { cote, haut, origineX, origineY, boules, places };
}
