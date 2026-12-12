/* L'escalier de la page des infos (demande d'Eliott du 10.12.2026, d'après
   counterarchiving.xyz : « mettre ça d'une certaine façon », choix « texte
   libre en escalier ») : chaque bloc, seul sur sa rangée, part d'une
   colonne de boules du mur. Son retrait suit le nombre d'or : la part
   décimale de 0,5 + rang × 0,618, rapportée à la place libre sur sa ligne.
   L'escalier est irrégulier mais fixe : il ne bouge pas d'une visite à
   l'autre. Le rang d'un bloc est celui de la page construite : quand le
   navigateur cache une soirée passée (fraicheur.ts), les autres blocs
   gardent leur retrait. Deux blocs visibles voisins ne partent jamais de
   la même colonne quand la place le permet. Sur un téléphone, l'escalier
   se réduit à une boule de retrait au plus. Rien ici ne touche à la page. */

const NOMBRE_D_OR = 0.618;
const DEPART = 0.5;

/** La part de la place libre prise par le retrait du bloc de ce rang, entre 0 et 1. */
function partDuRetrait(rang: number): number {
  const valeur = DEPART + rang * NOMBRE_D_OR;
  return valeur - Math.floor(valeur);
}

/** Un retrait qui ne reprend pas celui du bloc d'avant : une colonne plus loin, ou plus près s'il touche le bord. */
function decalerDuVoisin(retrait: number, precedent: number | undefined, libre: number): number {
  if (retrait !== precedent || libre === 0) return retrait;
  return retrait + 1 <= libre ? retrait + 1 : retrait - 1;
}

export interface BlocAPlacer {
  /** Sa largeur en boules, déjà ramenée à la zone. */
  readonly largeur: number;
  /** Son rang dans la page construite (data-rang), images comprises. */
  readonly rang: number;
}

/**
 * La colonne de départ de chaque bloc visible, comptée depuis 0 dans la
 * zone, dans l'ordre de la page. `colonnes` : la largeur de la zone en boules.
 */
export function retraitsEnEscalier(blocs: readonly BlocAPlacer[], colonnes: number, telephone: boolean): number[] {
  const retraits: number[] = [];
  blocs.forEach(({ largeur, rang }) => {
    const place = Math.max(0, colonnes - largeur);
    const libre = telephone ? Math.min(place, 1) : place;
    const brut = Math.round(libre * partDuRetrait(rang));
    retraits.push(decalerDuVoisin(brut, retraits.at(-1), libre));
  });
  return retraits;
}
