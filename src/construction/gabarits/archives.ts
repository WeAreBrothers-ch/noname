/* Les archives : toutes les affiches passées du club, chacune dans son
   carré, après un carré qui les annonce. Rien sans affiche à montrer. */

import { dateChiffres } from "../../commun/dates.ts";
import type { ArchiveAffiche, Soiree, Visuel } from "../../commun/types.ts";
import type { Morceau } from "./carre.ts";
import { texteClub } from "./outils.ts";

interface Piece {
  readonly id: string;
  readonly nom: string;
  readonly date: string;
  readonly affiche: Visuel;
}

/** Les soirées passées qui avaient une affiche, plus les archives saisies à la main, des plus récentes aux plus anciennes. */
export function piecesArchives(passees: readonly Soiree[], archives: readonly ArchiveAffiche[]): Piece[] {
  const depuisSoirees: Piece[] = passees.flatMap((s) => (s.affiche === undefined ? [] : [{ id: s.id, nom: s.nom, date: s.date, affiche: s.affiche }]));
  return [...depuisSoirees, ...archives].sort((a, b) => b.date.localeCompare(a.date));
}

export function carresArchives(pieces: readonly Piece[]): Morceau[] {
  if (pieces.length === 0) return [];
  const annonce: Morceau = {
    genre: "texte",
    largeur: 3,
    hauteur: 2,
    titre: "Archives",
    corps: `<p class="carre__petit">${texteClub("Les affiches des nuits passées")}</p>`,
  };
  return [
    annonce,
    ...pieces.map(({ nom, date, affiche }): Morceau => ({ genre: "image", visuel: affiche, legende: `${texteClub(nom)}, ${dateChiffres(date)}` })),
  ];
}
