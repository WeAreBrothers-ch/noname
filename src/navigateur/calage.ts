/* Le calage de la page des infos sur le mur (demande d'Eliott du
   10.12.2026 : les infos en texte libre, en escalier) : chaque bloc part
   d'une colonne de boules et d'une rangée entières. La grille des blocs
   reprend celle du mur (lumieres/grille.ts) : même largeur de boule, même
   boule au milieu de l'écran visible. Ses colonnes sont les colonnes
   entières de l'écran ; les demi-boules des bords restent du mur. Rien ici
   ne touche à la page. */

import { coteDesBoules, RAPPORT_HAUTEUR } from "./lumieres/grille.ts";

/** Jusqu'à sept colonnes, c'est un téléphone : un bloc de texte prend toute la largeur, moins la boule du retrait. */
const COLONNES_D_UN_TELEPHONE = 7;
/** Les blocs tiennent sur onze colonnes au plus, centrées sous le bouton : sur un grand écran, le mur les entoure. */
const COLONNES_DES_BLOCS = 11;
/** Sous le bouton, une rangée de mur entière avant les blocs. */
const RANGS_DU_NOM_AUX_BLOCS = 4;
/** Un bloc de texte fait trois boules de large au moins : ses mots ne se coupent pas lettre à lettre. */
const LARGEUR_MINIMALE = 3;
/** Le bouton NO NAME, une gélule couchée, tient cinq boules de large sur trois rangées (haut de deux, au milieu d'elles, nom.css). */
const LARGEUR_DU_NOM = 5;
/** Le texte ne touche jamais le bord de l'écran : un rem au moins, en pixels CSS. */
const MARGE_MINIMALE = 16;

export interface Calage {
  /** Largeur et hauteur d'une boule, en pixels CSS. */
  readonly cote: number;
  readonly haut: number;
  /** Le bord gauche de la première colonne entière, et le haut de la première rangée entière. */
  readonly gauche: number;
  readonly dessus: number;
  /** Les colonnes entières de l'écran : toujours un nombre impair, la boule du milieu au centre. */
  readonly colonnes: number;
  /** Les rangées entières au-dessus de la boule du milieu. */
  readonly rangsAuDessus: number;
  readonly telephone: boolean;
}

/** `hauteurVisible` : la hauteur de l'écran barres dépliées (100svh). */
export function calerSurLeMur(largeur: number, hauteurVisible: number): Calage {
  const cote = coteDesBoules(largeur);
  const haut = cote * RAPPORT_HAUTEUR;
  const bordDuMilieu = largeur / 2 - cote / 2;
  const hautDuMilieu = hauteurVisible / 2 - haut / 2;
  const aGauche = Math.max(0, Math.floor(bordDuMilieu / cote + 1e-6));
  const rangsAuDessus = Math.max(1, Math.floor(hautDuMilieu / haut + 1e-6));
  const colonnes = aGauche * 2 + 1;
  return {
    cote,
    haut,
    gauche: bordDuMilieu - aGauche * cote,
    dessus: hautDuMilieu - rangsAuDessus * haut,
    colonnes,
    rangsAuDessus,
    telephone: colonnes <= COLONNES_D_UN_TELEPHONE,
  };
}

/** La largeur du bouton NO NAME, en boules : cinq, ou toutes les colonnes d'un écran trop étroit (un nombre impair aussi). */
export function largeurDuNom(calage: Calage): number {
  return Math.min(LARGEUR_DU_NOM, calage.colonnes);
}

/** La première colonne (comptée depuis 1) du bouton NO NAME : centré sur la boule du milieu. */
export function colonneDuNom(calage: Calage): number {
  return (calage.colonnes - largeurDuNom(calage)) / 2 + 1;
}

/**
 * La première rangée du bouton NO NAME. Sur l'accueil, il reste sur la
 * boule du milieu ; sur la page des infos, il monte en haut, sous une
 * rangée de mur où tient le haut du cœur qui part de lui (lumieres/
 * coeur-forme.ts), et les blocs descendent dessous en escalier.
 */
export function rangDuNom(calage: Calage, surLesInfos: boolean): number {
  return surLesInfos ? 2 : calage.rangsAuDessus;
}

/** La largeur de la zone des blocs, en boules : onze au plus, toujours un nombre impair, comme les colonnes. */
export function colonnesDesBlocs(calage: Calage): number {
  return Math.min(calage.colonnes, COLONNES_DES_BLOCS);
}

/** La première colonne (comptée depuis 1) de la zone des blocs : centrée sous le bouton. */
export function colonneDesBlocs(calage: Calage): number {
  return (calage.colonnes - colonnesDesBlocs(calage)) / 2 + 1;
}

/**
 * La marge intérieure des blocs de texte, en pixels CSS. Quand la zone des
 * blocs va d'un bord de l'écran à l'autre et que les colonnes entières
 * remplissent presque tout l'écran (320 pixels par exemple), le texte
 * toucherait le bord : il s'en écarte d'un rem, mur compris. Sinon, rien.
 */
export function margeDuBord(calage: Calage): number {
  if (colonnesDesBlocs(calage) < calage.colonnes) return 0;
  return Math.max(0, MARGE_MINIMALE - calage.gauche);
}

/** La première rangée des blocs : sous le bouton de la page des infos et sa rangée de mur. */
export function rangDesBlocs(calage: Calage): number {
  return rangDuNom(calage, true) + RANGS_DU_NOM_AUX_BLOCS;
}

/**
 * La largeur d'un bloc, en boules. Les largeurs voulues sont pensées pour
 * onze colonnes ; une zone plus étroite les réduit dans la même proportion.
 * Sur un téléphone, un bloc de texte prend toute la largeur moins une
 * boule, la place de son retrait ; une image garde la sienne.
 */
export function largeurDuBloc(voulue: number, calage: Calage, image = false): number {
  const colonnes = colonnesDesBlocs(calage);
  if (image) return Math.min(voulue, colonnes);
  const largeur = calage.telephone ? colonnes - 1 : Math.round((voulue * colonnes) / COLONNES_DES_BLOCS);
  return Math.min(colonnes, Math.max(LARGEUR_MINIMALE, largeur));
}

/**
 * La hauteur d'un bloc, en rangées de boules : assez pour tout son texte,
 * jamais moins que voulu (une image garde les siennes). La hauteur mesurée
 * est arrondie au pixel : un pixel de trop ne vaut pas une rangée.
 */
export function hauteurDuBloc(voulue: number, hauteurMesuree: number, calage: Calage): number {
  return Math.max(voulue, Math.ceil((hauteurMesuree - 1) / calage.haut));
}
