/* Le rangement des cases de la page des infos, en boules du mur (demandes
   d'Eliott du 09.12.2026 : « des cases vraiment bien ordonnées », puis
   « pas forcément des carrés de toujours la même taille, qu'il y en a qui
   soient côte à côte »). Les cases se posent dans l'ordre de lecture,
   chacune à la première place libre après la précédente, comme dans une
   grille CSS ; une case ne se glisse sous une autre que si elle ne dépasse
   pas le bas des cases à côté d'elle, pour que chaque bande de cases se
   ferme d'une ligne droite. Puis deux retouches ferment les trous : une
   case qui a de la place à sa droite s'élargit jusqu'au bord ou jusqu'à
   sa voisine, et une case moins haute que sa voisine descend jusqu'au bas
   de celle-ci quand la place dessous est libre. Une image garde sa
   taille : elle serait recadrée. Rien ici ne touche à la page. */

export interface Taille {
  /** Largeur et hauteur voulues, en boules. */
  readonly largeur: number;
  readonly hauteur: number;
  /** Une image ne s'élargit ni ne descend. */
  readonly fixe?: boolean;
}

export interface Place {
  /** La colonne et la rangée de départ, comptées depuis 0 dans la zone des cases. */
  readonly colonne: number;
  readonly rang: number;
  readonly largeur: number;
  readonly hauteur: number;
}

interface Case {
  colonne: number;
  rang: number;
  largeur: number;
  hauteur: number;
  readonly fixe: boolean;
}

/** Les boules prises de la zone, rangée par rangée. */
class Occupation {
  private readonly rangees: boolean[][] = [];
  private readonly colonnes: number;

  constructor(colonnes: number) {
    this.colonnes = colonnes;
  }

  libre(rang: number, colonne: number, largeur: number, hauteur: number): boolean {
    for (let r = rang; r < rang + hauteur; r += 1) {
      for (let c = colonne; c < colonne + largeur; c += 1) {
        if (this.rangees[r]?.[c] === true) return false;
      }
    }
    return true;
  }

  prendre(rang: number, colonne: number, largeur: number, hauteur: number): void {
    for (let r = rang; r < rang + hauteur; r += 1) {
      const rangee = (this.rangees[r] ??= Array.from({ length: this.colonnes }, () => false));
      for (let c = colonne; c < colonne + largeur; c += 1) rangee[c] = true;
    }
  }
}

const bas = (c: Case): number => c.rang + c.hauteur;

/**
 * Une case glissée sous une autre, à côté d'une case commencée plus haut,
 * ne descend pas plus bas que celle-ci : sinon la bande déborde, et un
 * grand vide reste à côté d'elle.
 */
function fermeSaBande(rang: number, hauteur: number, posees: readonly Case[]): boolean {
  const commenceesPlusHaut = posees.filter((c) => c.rang < rang && bas(c) > rang).map(bas);
  return commenceesPlusHaut.length === 0 || rang + hauteur <= Math.max(...commenceesPlusHaut);
}

/** Chaque case à la première place libre après la précédente, de gauche à droite puis de haut en bas. */
function poser(tailles: readonly Taille[], colonnes: number, occupation: Occupation): Case[] {
  const posees: Case[] = [];
  let rang = 0;
  let colonne = 0;
  for (const taille of tailles) {
    const largeur = Math.max(1, Math.min(taille.largeur, colonnes));
    const hauteur = Math.max(1, taille.hauteur);
    while (colonne + largeur > colonnes || !occupation.libre(rang, colonne, largeur, hauteur) || !fermeSaBande(rang, hauteur, posees)) {
      colonne += 1;
      if (colonne + largeur > colonnes) {
        colonne = 0;
        rang += 1;
      }
    }
    occupation.prendre(rang, colonne, largeur, hauteur);
    posees.push({ colonne, rang, largeur, hauteur, fixe: taille.fixe === true });
    colonne += largeur;
  }
  return posees;
}

/** Une case qui a de la place libre à sa droite, sur toute sa hauteur, la prend. */
function elargir(cases: readonly Case[], colonnes: number, occupation: Occupation): void {
  for (const c of cases) {
    if (c.fixe) continue;
    let ajout = 0;
    while (c.colonne + c.largeur + ajout < colonnes && occupation.libre(c.rang, c.colonne + c.largeur + ajout, 1, c.hauteur)) ajout += 1;
    if (ajout === 0) continue;
    occupation.prendre(c.rang, c.colonne + c.largeur, ajout, c.hauteur);
    c.largeur += ajout;
  }
}

/** Deux cases qui se touchent par un côté, sur au moins une rangée. */
function voisines(a: Case, b: Case): boolean {
  const cote = a.colonne + a.largeur === b.colonne || b.colonne + b.largeur === a.colonne;
  return cote && a.rang < bas(b) && b.rang < bas(a);
}

/** Les rangées libres sous une case, sur toute sa largeur, sans dépasser le bas de la page. */
function rangeesLibresDessous(c: Case, fond: number, occupation: Occupation): number {
  let libres = 0;
  while (bas(c) + libres < fond && occupation.libre(bas(c) + libres, c.colonne, c.largeur, 1)) libres += 1;
  return libres;
}

/** Une case moins haute qu'une voisine descend jusqu'à son bas, si la place dessous est libre. Renvoie vrai si une case a bougé. */
function aligner(cases: readonly Case[], occupation: Occupation): boolean {
  const fond = Math.max(0, ...cases.map(bas));
  let change = false;
  for (const c of cases) {
    if (c.fixe) continue;
    const libres = rangeesLibresDessous(c, fond, occupation);
    const cibles = cases.filter((v) => v !== c && voisines(c, v) && bas(v) > bas(c) && bas(v) <= bas(c) + libres).map(bas);
    if (cibles.length === 0) continue;
    const ajout = Math.max(...cibles) - bas(c);
    occupation.prendre(bas(c), c.colonne, c.largeur, ajout);
    c.hauteur += ajout;
    change = true;
  }
  return change;
}

/** La place de chaque case, dans l'ordre reçu, sur une zone de `colonnes` boules de large. */
export function rangerLesCases(tailles: readonly Taille[], colonnes: number): Place[] {
  const largeurZone = Math.max(1, Math.floor(colonnes));
  const occupation = new Occupation(largeurZone);
  const cases = poser(tailles, largeurZone, occupation);
  elargir(cases, largeurZone, occupation);
  /* Une case qui descend peut en laisser une autre à aligner sur elle : on recommence tant que quelque chose bouge. */
  let tours = 0;
  while (tours < cases.length && aligner(cases, occupation)) tours += 1;
  return cases.map(({ colonne, rang, largeur, hauteur }) => ({ colonne, rang, largeur, hauteur }));
}
