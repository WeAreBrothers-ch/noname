/* Les archives : toutes les affiches passées du club, serrées bord à bord
   dans un seul bloc de l'escalier, sous son titre (DIRECTION-ARTISTIQUE.md,
   principes 4 et 12 : « le club a une histoire, on la voit en masse »).
   Une affiche par marche ferait défiler la page sans fin. Le nom et la date
   de chaque nuit sont lus par les lecteurs d'écran. Rien sans affiche à
   montrer. */

import { dateChiffres } from "../../commun/dates.ts";
import type { ArchiveAffiche, Soiree, Visuel } from "../../commun/types.ts";
import { baliseImage, type Morceau } from "./bloc.ts";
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

/** Une vignette fait 6 rem de large au moins (bloc-image.css) : servie à 384 pixels, elle reste nette sur un écran fin. */
const LARGEUR_VIGNETTE = 384;

function vignette({ nom, date, affiche }: Piece): string {
  return `<li><figure>${baliseImage(affiche, LARGEUR_VIGNETTE)}<figcaption class="visuellement-cache">${texteClub(nom)}, ${dateChiffres(date)}</figcaption></figure></li>`;
}

/** Un seul bloc, ou aucun : le titre, une ligne, puis toutes les affiches. */
export function blocsArchives(pieces: readonly Piece[]): Morceau[] {
  if (pieces.length === 0) return [];
  return [
    {
      genre: "texte",
      largeur: 6,
      classe: "bloc--archives",
      titre: "Archives",
      corps: `<p class="bloc__petit">${texteClub("Les affiches des nuits passées")}</p>
  <ul class="archives" role="list">${pieces.map(vignette).join("")}</ul>`,
    },
  ];
}
