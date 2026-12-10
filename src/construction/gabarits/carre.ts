/* Une case de la page des infos (demandes d'Eliott du 09.12.2026 : un
   quadrillage « bien ordonné », des cases de tailles différentes, « pas
   coller ») : posée sur le mur, elle couvre des boules entières. En haut,
   ce dont elle parle, dans une pastille ; dessous, l'info. Sa largeur et
   sa hauteur voulues, en boules, sont écrites dans la page, pensées pour
   une zone de onze boules : le navigateur la range, la réduit sur un écran
   plus étroit et l'agrandit si son texte en demande plus (navigateur/
   carres.ts, rangement.ts). Toutes prennent la couleur du mur, la même au
   même moment (carre.css). Une case d'image (affiche, photo) n'a pas de
   titre : l'image la remplit. */

import type { PointFocal, Visuel } from "../../commun/types.ts";
import { sourcesImage, texteClub } from "./outils.ts";

export interface Carre {
  readonly genre: "texte";
  /** Ce dont parle la case, déjà prêt pour le HTML. */
  readonly titre: string;
  readonly corps: string;
  /** Largeur et hauteur voulues, en boules : trois au moins, pour qu'un mot en lettres à points tienne. */
  readonly largeur: 3 | 4 | 5 | 6;
  readonly hauteur: 2 | 3 | 4;
  /** Toute la case mène au lien qu'elle porte (classe carre__lien). */
  readonly lien?: boolean;
  readonly classe?: string;
  readonly id?: string;
  /** La fin de la nuit dont parle le carré : passé cette heure, le navigateur le cache (fraicheur.ts). */
  readonly fin?: Date;
}

export interface CarreImage {
  readonly genre: "image";
  readonly visuel: Visuel;
  readonly legende: string;
  readonly fin?: Date;
}

export type Morceau = Carre | CarreImage;

/** La taille d'une image, en pixels CSS : deux ou trois boules de 128 pixels au plus. */
const LARGEUR_IMAGE = 384;

function attributs(largeur: number, hauteur: number, fin: Date | undefined): string {
  const finDeNuit = fin === undefined ? "" : ` data-fin="${fin.toISOString()}"`;
  return ` data-largeur="${largeur}" data-hauteur="${hauteur}"${finDeNuit}`;
}

function classes(...noms: readonly (string | undefined)[]): string {
  return noms.filter((nom) => nom !== undefined && nom !== "").join(" ");
}

function rendreCarre(c: Carre): string {
  const id = c.id === undefined ? "" : ` id="${c.id}"`;
  const nom = classes("carre", `carre--l${c.largeur}`, `carre--h${c.hauteur}`, c.lien === true ? "carre--lien" : undefined, c.classe);
  return `<section class="${nom}"${id}${attributs(c.largeur, c.hauteur, c.fin)}>
  <h2 class="carre__titre">${c.titre}</h2>
  <div class="carre__bas">${c.corps}</div>
</section>`;
}

/**
 * Le point que le club veut garder visible sur une photo recadrée, arrondi
 * au dixième, en classes (carre-image.css) : la page n'a pas le droit
 * d'écrire du style en ligne.
 */
function classesCadrage(point: PointFocal | undefined): string {
  if (point === undefined) return "";
  const cran = (valeur: number): number => Math.round(valeur * 10);
  return ` class="cadre-x-${cran(point.x)} cadre-y-${cran(point.y)}"`;
}

/** Une affiche debout sur deux boules sur trois ; une photo couchée sur trois sur deux. */
function rendreImage({ visuel, legende, fin }: CarreImage): string {
  const affiche = visuel.genre === "affiche";
  const [largeur, hauteur] = affiche ? [2, 3] : [3, 2];
  const hauteurImage = Math.round((LARGEUR_IMAGE * visuel.hauteur) / visuel.largeur);
  const cadrage = affiche ? "" : classesCadrage(visuel.pointFocal);
  const nom = classes("carre", "carre--image", `carre--l${largeur}`, `carre--h${hauteur}`, affiche ? "carre--affiche" : undefined);
  return `<figure class="${nom}"${attributs(largeur, hauteur, fin)}>
  <img${cadrage} ${sourcesImage(visuel.url, LARGEUR_IMAGE, 75)} width="${LARGEUR_IMAGE}" height="${hauteurImage}" loading="lazy" decoding="async" alt="${texteClub(visuel.texteAlternatif)}">
  <figcaption class="visuellement-cache">${legende}</figcaption>
</figure>`;
}

/** Les cases dans l'ordre de la page, qui est celui de la lecture. */
export function rendreLesCarres(morceaux: readonly Morceau[]): string {
  return morceaux.map((morceau) => (morceau.genre === "image" ? rendreImage(morceau) : rendreCarre(morceau))).join("\n");
}
