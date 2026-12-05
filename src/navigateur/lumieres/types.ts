/* Les formes partagées par le mur de lumières et le menu derrière la page. */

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
