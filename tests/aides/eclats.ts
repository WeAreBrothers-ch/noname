/* Rejouer le mur image par image et compter ses éclats, pour
   tests/lumieres-eclats.test.ts. La luminance de chaque boule est calculée
   comme le navigateur la compose ; un éclat est une paire de changements
   opposés de 10 % de la luminance ou plus. */

import type { Piste } from "../../src/commun/piste.ts";
import { construireGrille } from "../../src/navigateur/lumieres/grille.ts";
import type { Source } from "../../src/navigateur/lumieres/rayons.ts";
import { creerScene } from "../../src/navigateur/lumieres/scene.ts";
import { couleurDeLaBoule } from "../../src/navigateur/lumieres/boules.ts";
import { PANNEAU, teinteAuRang } from "../../src/navigateur/lumieres/teintes.ts";
import { sortieEteinte, type AppelMusique, type Sortie } from "../../src/navigateur/lumieres/types.ts";
import { cadenceMusicale } from "../../src/navigateur/musique/cadence-musicale.ts";

const IMAGES_PAR_SECONDE = 60;
const SEUIL = 0.1;
/** Un éclat = deux changements opposés : plus de trois éclats, c'est huit changements ou plus dans une seconde. */
export const CHANGEMENTS_PERMIS = 7;

/** Luminance relative approchée d'une couleur OKLCH : le cube de sa clarté. */
const luminance = (clarte: number): number => clarte ** 3;
const encoder = (y: number): number => y ** (1 / 2.2);
const CLARTE_PANNEAU = Number(/oklch\(([\d.]+)/.exec(PANNEAU)?.[1] ?? "0");
/** En mode clair, la boule éteinte est un verre presque blanc (boules.ts) : le pire cas, les teintes y sont les plus sombres. */
const CLARTE_VERRE_CLAIR = 0.95;

/** La couche posée comme poserBoule la pose, composée comme sur une toile (valeurs encodées), sur le fond du mode. */
function luminanceDeBoule(sortie: Sortie, clair: boolean): number {
  const { rang, opacite } = couleurDeLaBoule(sortie);
  const alpha = Math.min(1, Math.max(0, opacite));
  const dessous = encoder(luminance(clair ? CLARTE_VERRE_CLAIR : CLARTE_PANNEAU));
  return (dessous * (1 - alpha) + encoder(luminance(teinteAuRang(rang).clarte)) * alpha) ** 2.2;
}

/** Les instants (en images) où la luminance change de sens d'au moins SEUIL. */
function changements(serie: readonly number[]): number[] {
  const instants: number[] = [];
  let bas = serie[0] ?? 0;
  let haut = bas;
  let sens = 0;
  serie.forEach((y, image) => {
    bas = Math.min(bas, y);
    haut = Math.max(haut, y);
    if (sens !== 1 && y - bas >= SEUIL) {
      instants.push(image);
      sens = 1;
      bas = y;
      haut = y;
    } else if (sens !== -1 && haut - y >= SEUIL) {
      instants.push(image);
      sens = -1;
      bas = y;
      haut = y;
    }
  });
  return instants;
}

/** Le plus grand nombre de changements dans une même seconde. */
function pireSeconde(instants: readonly number[]): number {
  let pire = 0;
  let debut = 0;
  instants.forEach((instant, fin) => {
    while ((instants[debut] ?? instant) <= instant - IMAGES_PAR_SECONDE) debut += 1;
    pire = Math.max(pire, fin - debut + 1);
  });
  return pire;
}

export interface Musique {
  readonly piste: Piste;
  /** Les instants (ms) où la musique part, puis s'arrête, puis repart… */
  readonly bascules: readonly number[];
}

/** Ce que la musique dit au cœur du mur, à cet instant (ms) ; « joue » est dit à chaque départ de la musique. */
export interface Appel {
  readonly instant: number;
  readonly appel: AppelMusique;
}

export interface Essai {
  readonly touchers?: readonly number[];
  readonly musique?: Musique;
  readonly appels?: readonly Appel[];
  /** La taille du mur, en pixels : un écran de bureau par défaut. */
  readonly ecran?: readonly [number, number];
  /** La place du bouton NO NAME à cet instant (ms), en boules depuis le centre : il envoie ses rayons sur la musique. */
  readonly bouton?: (maintenant: number) => Source | null;
  /** Le mode clair (papier blanc) au lieu du panneau sombre. */
  readonly clair?: boolean;
}

/** Rejoue le mur (le cœur, puis le spectacle) et renvoie la luminance de chaque boule, image par image. */
export function rejouer(secondes: number, { touchers = [], musique, appels = [], ecran = [1440, 820], bouton, clair = false }: Essai = {}): { series: number[][]; colonnes: number; rangees: number } {
  const grille = construireGrille(ecran[0], ecran[1], 1);
  const spectacle = creerScene(0, false);
  const sortie = sortieEteinte();
  const series = grille.boules.map(() => [] as number[]);
  spectacle.commencer(0, grille);
  const aToucher = [...touchers];
  const aAppeler = [...appels];
  const aBasculer = [...(musique?.bascules ?? [])];
  let joue = false;
  /* L'instant de lecture : il n'avance que pendant que la musique joue. */
  let lecture = 0;
  const cadence = musique === undefined ? null : cadenceMusicale(musique.piste, () => lecture);
  for (let image = 0; image < secondes * IMAGES_PAR_SECONDE; image += 1) {
    const maintenant = (image / IMAGES_PAR_SECONDE) * 1000;
    while ((aToucher[0] ?? Number.POSITIVE_INFINITY) <= maintenant) {
      spectacle.toucher(0, 0, aToucher.shift() ?? maintenant);
    }
    while ((aAppeler[0]?.instant ?? Number.POSITIVE_INFINITY) <= maintenant) {
      spectacle.appeler(aAppeler.shift()?.appel ?? "attend", maintenant);
    }
    while (cadence !== null && (aBasculer[0] ?? Number.POSITIVE_INFINITY) <= maintenant) {
      aBasculer.shift();
      joue = !joue;
      if (joue) spectacle.appeler("joue", maintenant);
      spectacle.suivre(joue ? cadence : null, maintenant);
    }
    if (joue) lecture += 1 / IMAGES_PAR_SECONDE;
    if (bouton !== undefined) spectacle.viser(bouton(maintenant));
    spectacle.avancer(maintenant, grille);
    grille.boules.forEach((boule, rang) => {
      spectacle.etat(boule, maintenant, sortie, grille);
      series[rang]?.push(luminanceDeBoule(sortie, clair));
    });
  }
  return { series, colonnes: grille.colonnes, rangees: grille.rangees };
}

export function pireBoule(series: readonly number[][]): number {
  return Math.max(...series.map((serie) => pireSeconde(changements(serie))));
}

export function pireBloc({ series, colonnes, rangees }: ReturnType<typeof rejouer>, taille: number): number {
  const cote = Array.from({ length: taille }, (_, n) => n);
  let pire = 0;
  for (let rang = 0; rang + taille <= rangees; rang += 1) {
    for (let col = 0; col + taille <= colonnes; col += 1) {
      const membres = cote.flatMap((dy) => cote.map((dx) => series[(rang + dy) * colonnes + col + dx] ?? []));
      const moyenne = (membres[0] ?? []).map((_, image) => membres.reduce((somme, serie) => somme + (serie[image] ?? 0), 0) / membres.length);
      pire = Math.max(pire, pireSeconde(changements(moyenne)));
    }
  }
  return pire;
}
