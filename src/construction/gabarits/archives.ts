/* Les archives : toutes les affiches passées du club, serrées bord à bord,
   d'un bord de l'écran à l'autre, sous l'intitulé de la rubrique : la seule
   abondance sous le mur (principe 12 de la DA). La rubrique n'existe que
   s'il y a des affiches à montrer. */

import { dateChiffres } from "../../commun/dates.ts";
import type { ArchiveAffiche, PointFocal, Soiree, Visuel } from "../../commun/types.ts";
import { rubrique } from "./ligne.ts";
import { sourcesImage, texteClub } from "./outils.ts";

const LARGEUR = 320;

interface Piece {
  readonly id: string;
  readonly nom: string;
  readonly date: string;
  readonly affiche: Visuel;
}

/** Les soirées passées qui avaient une affiche, plus les archives saisies à la main. */
export function piecesArchives(passees: readonly Soiree[], archives: readonly ArchiveAffiche[]): Piece[] {
  const depuisSoirees: Piece[] = passees.flatMap((s) => (s.affiche === undefined ? [] : [{ id: s.id, nom: s.nom, date: s.date, affiche: s.affiche }]));
  return [...depuisSoirees, ...archives].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Le point que le club veut garder visible sur une photo recadrée, arrondi
 * au dixième, en classes (cadrage.css) : la page n'a pas le droit d'écrire
 * du style en ligne.
 */
function classesCadrage(point: PointFocal | undefined): string {
  if (point === undefined) return "";
  const cran = (valeur: number): number => Math.round(valeur * 10);
  return ` class="cadre-x-${cran(point.x)} cadre-y-${cran(point.y)}"`;
}

function piece({ nom, date, affiche }: Piece): string {
  const hauteur = Math.round((LARGEUR * affiche.hauteur) / affiche.largeur);
  const genre = affiche.genre === "affiche" ? " archives__piece--affiche" : "";
  const cadrage = affiche.genre === "photo" ? classesCadrage(affiche.pointFocal) : "";
  return `<li class="archives__piece${genre}">
    <figure>
      <img${cadrage} ${sourcesImage(affiche.url, LARGEUR, 75)}
        width="${LARGEUR}" height="${hauteur}" loading="lazy" decoding="async" alt="${texteClub(affiche.texteAlternatif)}">
      <figcaption>${texteClub(nom)}, ${dateChiffres(date)}</figcaption>
    </figure>
  </li>`;
}

export function gabaritArchives(pieces: readonly Piece[]): string {
  if (pieces.length === 0) return "";
  return rubrique("archives", "Archives", `<ul class="archives__mur">${pieces.map(piece).join("")}</ul>`);
}
