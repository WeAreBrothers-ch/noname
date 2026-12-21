/* Un bloc de la page des infos (demande d'Eliott du 10.12.2026, d'après
   counterarchiving.xyz : « texte libre en escalier ») : ce dont il parle,
   puis l'info, sans fond ni bord, posé sur le mur. Sa largeur voulue, en
   boules, est écrite dans la page, pensée pour une zone de onze boules ; son
   rang dans la page aussi : le navigateur s'en sert pour son retrait dans
   l'escalier, qui ne bouge donc pas quand une soirée passée se cache
   (navigateur/escalier.ts, placement.ts). Seul le texte d'un lien se
   touche. Un bloc d'image (affiche, photo) n'a pas de titre : l'image le
   remplit. Les archives sont un bloc de texte qui serre ses affiches
   (archives.ts). */

import type { PointFocal, Visuel } from "../../commun/types.ts";
import { sourcesImage, texteClub } from "./outils.ts";

export interface Bloc {
  readonly genre: "texte";
  /** Ce dont parle le bloc, déjà prêt pour le HTML. */
  readonly titre: string;
  readonly corps: string;
  /** Largeur voulue, en boules : trois au moins, pour qu'un mot ne se coupe pas lettre à lettre. */
  readonly largeur: 3 | 4 | 5 | 6;
  readonly classe?: string;
  readonly id?: string;
  /** La fin de la nuit dont parle le bloc : passé cette heure, le navigateur le cache (fraicheur.ts). */
  readonly fin?: Date;
}

export interface BlocImage {
  readonly genre: "image";
  readonly visuel: Visuel;
  readonly legende: string;
  readonly fin?: Date;
}

export type Morceau = Bloc | BlocImage;

/** La taille d'une image, en pixels CSS : deux ou trois boules de 128 pixels au plus. */
const LARGEUR_IMAGE = 384;

function attributs(rang: number, largeur: number, hauteur: number | undefined, fin: Date | undefined): string {
  const enHauteur = hauteur === undefined ? "" : ` data-hauteur="${hauteur}"`;
  const finDeNuit = fin === undefined ? "" : ` data-fin="${fin.toISOString()}"`;
  return ` data-rang="${rang}" data-largeur="${largeur}"${enHauteur}${finDeNuit}`;
}

function classes(...noms: readonly (string | undefined)[]): string {
  return noms.filter((nom) => nom !== undefined && nom !== "").join(" ");
}

function rendreBloc(b: Bloc, rang: number): string {
  const id = b.id === undefined ? "" : ` id="${b.id}"`;
  return `<section class="${classes("bloc", b.classe)}"${id}${attributs(rang, b.largeur, undefined, b.fin)}>
  <h2 class="bloc__titre">${b.titre}</h2>
  <div class="bloc__info">${b.corps}</div>
</section>`;
}

/**
 * Le point que le club veut garder visible sur une photo recadrée, arrondi
 * au dixième, en classes (bloc-image.css) : la page n'a pas le droit
 * d'écrire du style en ligne.
 */
function classesCadrage(point: PointFocal | undefined): string {
  if (point === undefined) return "";
  const cran = (valeur: number): number => Math.round(valeur * 10);
  return ` class="cadre-x-${cran(point.x)} cadre-y-${cran(point.y)}"`;
}

/** L'image d'un visuel du club, chargée quand on s'en approche, servie à `largeurImage` pixels de large au plus ; `racine` : le chemin du site (outils.ts). */
export function baliseImage(visuel: Visuel, largeurImage: number, racine = "/"): string {
  const hauteurImage = Math.round((largeurImage * visuel.hauteur) / visuel.largeur);
  const cadrage = visuel.genre === "affiche" ? "" : classesCadrage(visuel.pointFocal);
  return `<img${cadrage} ${sourcesImage(visuel.url, largeurImage, 75, racine)} width="${largeurImage}" height="${hauteurImage}" loading="lazy" decoding="async" alt="${texteClub(visuel.texteAlternatif)}">`;
}

/** Une affiche debout sur deux boules sur trois ; une photo couchée sur trois sur deux. */
function rendreImage({ visuel, legende, fin }: BlocImage, rang: number): string {
  const affiche = visuel.genre === "affiche";
  const [largeur, hauteur] = affiche ? [2, 3] : [3, 2];
  const nom = classes("bloc", "bloc--image", affiche ? "bloc--affiche" : undefined);
  return `<figure class="${nom}"${attributs(rang, largeur, hauteur, fin)}>
  ${baliseImage(visuel, LARGEUR_IMAGE)}
  <figcaption class="visuellement-cache">${legende}</figcaption>
</figure>`;
}

/** Les blocs dans l'ordre de la page, qui est celui de la lecture, chacun avec son rang. */
export function rendreLesBlocs(morceaux: readonly Morceau[]): string {
  return morceaux.map((morceau, rang) => (morceau.genre === "image" ? rendreImage(morceau, rang) : rendreBloc(morceau, rang))).join("\n");
}
