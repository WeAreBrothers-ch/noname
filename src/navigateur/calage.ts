/* Le calage de la page des infos sur le mur : chaque case couvre des
   boules entières, moins un petit jeu tout autour où l'on voit le mur
   (demandes d'Eliott du 09.12.2026 : « des cases vraiment bien
   ordonnées », de tailles différentes, « pas coller »). La grille des
   cases reprend celle du mur (lumieres/grille.ts) : même largeur de boule,
   même boule au milieu de l'écran visible. Ses colonnes sont les colonnes
   entières de l'écran ; les demi-boules des bords restent du mur. Rien ici
   ne touche à la page. */

import { coteDesBoules, RAPPORT_HAUTEUR } from "./lumieres/grille.ts";

/** Jusqu'à sept colonnes, c'est un téléphone : chaque case de texte prend toute la largeur. */
const COLONNES_D_UN_TELEPHONE = 7;
/** Les cases tiennent sur onze colonnes au plus, centrées sous le bouton : sur un grand écran, le mur les entoure. */
const COLONNES_DES_CASES = 11;
/** Sous le bouton, une rangée de mur entière avant les cases. */
const RANGS_DU_NOM_AUX_CASES = 4;
/** Une case de texte fait trois boules de large au moins : un mot en lettres à points y tient. */
const LARGEUR_MINIMALE = 3;
/** Le bouton NO NAME, une gélule couchée, tient cinq boules de large sur trois rangées (haut de deux, au milieu d'elles, nom.css). */
const LARGEUR_DU_NOM = 5;
/** Le jeu entre deux cases, où l'on voit le mur : une part de boule (--jeu, jetons.css). */
const JEU = 0.12;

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
  /** Le jeu entre deux cases, en pixels CSS : la moitié autour de chacune. */
  readonly jeu: number;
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
    jeu: cote * JEU,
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
 * coeur-forme.ts), et les cases se rangent dessous (rangement.ts).
 */
export function rangDuNom(calage: Calage, surLesCarres: boolean): number {
  return surLesCarres ? 2 : calage.rangsAuDessus;
}

/** La largeur de la zone des cases, en boules : onze au plus, toujours un nombre impair, comme les colonnes. */
export function colonnesDesCases(calage: Calage): number {
  return Math.min(calage.colonnes, COLONNES_DES_CASES);
}

/** La première colonne (comptée depuis 1) de la zone des cases : centrée sous le bouton. */
export function colonneDesCases(calage: Calage): number {
  return (calage.colonnes - colonnesDesCases(calage)) / 2 + 1;
}

/** La première rangée des cases : sous le bouton de la page des infos et sa rangée de mur. */
export function rangDesCases(calage: Calage): number {
  return rangDuNom(calage, true) + RANGS_DU_NOM_AUX_CASES;
}

/**
 * La largeur d'une case, en boules. Les tailles voulues sont pensées pour
 * onze colonnes ; une zone plus étroite les réduit dans la même proportion,
 * pour que deux cases voisines le restent. Sur un téléphone, une case de
 * texte prend toute la largeur ; une image garde la sienne.
 */
export function largeurDuCarre(voulue: number, calage: Calage, image = false): number {
  const colonnes = colonnesDesCases(calage);
  if (image) return Math.min(voulue, colonnes);
  if (calage.telephone) return colonnes;
  const reduite = Math.round((voulue * colonnes) / COLONNES_DES_CASES);
  return Math.min(colonnes, Math.max(LARGEUR_MINIMALE, reduite));
}

/**
 * La hauteur d'une case, en boules : assez pour tout son texte, jamais
 * moins que voulu. `hauteurVoulue` est celle de la case quand tout son
 * texte y tient, cadre compris ; le jeu qui l'entoure s'y ajoute. La
 * hauteur lue est arrondie au pixel : un pixel de trop ne vaut pas une
 * rangée.
 */
export function hauteurDuCarre(voulue: number, hauteurVoulue: number, calage: Calage): number {
  return Math.max(voulue, Math.ceil((hauteurVoulue + calage.jeu - 1) / calage.haut));
}
