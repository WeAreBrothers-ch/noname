/* Ce que chaque battement porte, et où commencent les phrases :
   - la frappe : l'attaque dans les graves au battement (la grosse caisse) ;
   - la claque : l'attaque dans les médiums aigus (claps, caisse claire) ;
   - l'énergie : le volume entre ce battement et le suivant, rangé entre le
     passage le plus calme et le plus fort du morceau ;
   - la phrase : en disco, claps et caisse claire tombent sur le 2 et le 4.
     Le 1 et le 3 sont donc les autres battements ; parmi eux, une phrase de
     seize temps commence là où le morceau change le plus (une partie qui
     s'arrête, une autre qui entre). */

import { DUREE_PHRASE } from "../../commun/piste.ts";
import { NOMBRE_DE_BANDES, type Spectre } from "./spectre.ts";

/** De part et d'autre d'un battement, on compare deux mesures de musique. */
const FENETRE_CHANGEMENT = 8;
/** Les quantiles du volume qui deviennent 0 et 1. */
const QUANTILE_BAS = 0.05;
const QUANTILE_HAUT = 0.95;

export interface Structure {
  readonly phrase: number;
  readonly energie: number[];
  readonly frappe: number[];
  readonly claque: number[];
}

function quantile(valeurs: readonly number[], q: number): number {
  const rangees = [...valeurs].sort((a, b) => a - b);
  return rangees[Math.min(rangees.length - 1, Math.max(0, Math.round(q * (rangees.length - 1))))] ?? 0;
}

/** Ramène des valeurs entre 0 et 1, d'un quantile bas à un quantile haut. */
export function ranger(valeurs: readonly number[], bas = QUANTILE_BAS, haut = QUANTILE_HAUT): number[] {
  const zero = quantile(valeurs, bas);
  const un = quantile(valeurs, haut);
  return valeurs.map((v) => (un > zero ? Math.min(1, Math.max(0, (v - zero) / (un - zero))) : 0.5));
}

/** Le plus fort d'une série autour d'une tranche (deux tranches de chaque côté, environ 23 ms). */
function pointe(serie: Float64Array, centre: number): number {
  let plusFort = 0;
  for (let t = Math.round(centre) - 2; t <= Math.round(centre) + 2; t += 1) plusFort = Math.max(plusFort, serie[t] ?? 0);
  return plusFort;
}

/** Les tranches d'un battement à l'autre ; le dernier prend la longueur du précédent. */
function intervalle(tranches: readonly number[], rang: number): readonly [number, number] {
  const debut = Math.round(tranches[rang] ?? 0);
  const suivant = tranches[rang + 1] ?? (tranches[rang] ?? 0) + ((tranches[rang] ?? 0) - (tranches[rang - 1] ?? 0));
  return [debut, Math.max(debut + 1, Math.round(suivant))];
}

function volumeEnDecibels(spectre: Spectre, [debut, fin]: readonly [number, number]): number {
  let carres = 0;
  for (let t = debut; t < fin; t += 1) carres += (spectre.volume[t] ?? 0) ** 2;
  return 10 * Math.log10(carres / (fin - debut) + 1e-12);
}

function couleurDuSon(spectre: Spectre, [debut, fin]: readonly [number, number]): number[] {
  const moyenne = new Array<number>(NOMBRE_DE_BANDES).fill(0);
  for (let t = debut; t < fin; t += 1) {
    for (let b = 0; b < NOMBRE_DE_BANDES; b += 1) moyenne[b] = (moyenne[b] ?? 0) + (spectre.bandes[t * NOMBRE_DE_BANDES + b] ?? 0) / (fin - debut);
  }
  return moyenne;
}

/** Combien le son change au battement i : l'écart entre les deux mesures d'avant et les deux d'après. */
function changement(couleurs: readonly number[][], i: number): number {
  const avant = couleurs.slice(i - FENETRE_CHANGEMENT, i);
  const apres = couleurs.slice(i, i + FENETRE_CHANGEMENT);
  if (avant.length < FENETRE_CHANGEMENT || apres.length < FENETRE_CHANGEMENT) return 0;
  let distance = 0;
  for (let b = 0; b < NOMBRE_DE_BANDES; b += 1) {
    const moyenneAvant = avant.reduce((somme, c) => somme + (c[b] ?? 0), 0) / FENETRE_CHANGEMENT;
    const moyenneApres = apres.reduce((somme, c) => somme + (c[b] ?? 0), 0) / FENETRE_CHANGEMENT;
    distance += (moyenneApres - moyenneAvant) ** 2;
  }
  return Math.sqrt(distance);
}

/** 0 si les claps tombent sur les battements impairs (le 1 et le 3 sont alors pairs), 1 sinon. */
export function pariteDuPremierTemps(claques: readonly number[]): number {
  const moyenneDes = (parite: number): number => {
    const choisies = claques.filter((_, rang) => rang % 2 === parite);
    return choisies.reduce((somme, v) => somme + v, 0) / Math.max(1, choisies.length);
  };
  return moyenneDes(1) >= moyenneDes(0) ? 0 : 1;
}

/** Le début de phrase (0 à 15) sur un premier temps, là où la somme des changements est la plus forte. */
export function debutDePhrase(changements: readonly number[], parite: number): number {
  let meilleur = parite;
  let meilleurScore = Number.NEGATIVE_INFINITY;
  for (let debut = parite; debut < DUREE_PHRASE; debut += 2) {
    const score = changements.reduce((somme, v, rang) => (rang % DUREE_PHRASE === debut ? somme + v : somme), 0);
    if (score > meilleurScore) {
      meilleurScore = score;
      meilleur = debut;
    }
  }
  return meilleur;
}

export function decrireStructure(spectre: Spectre, tranches: readonly number[]): Structure {
  const intervalles = tranches.map((_, rang) => intervalle(tranches, rang));
  const couleurs = intervalles.map((i) => couleurDuSon(spectre, i));
  const changements = couleurs.map((_, rang) => changement(couleurs, rang));
  const claques = tranches.map((t) => pointe(spectre.attaquesClaques, t));
  return {
    phrase: debutDePhrase(changements, pariteDuPremierTemps(claques)),
    energie: ranger(intervalles.map((i) => volumeEnDecibels(spectre, i))),
    frappe: ranger(tranches.map((t) => pointe(spectre.attaquesGraves, t)), 0.05, 0.9),
    claque: ranger(claques, 0.05, 0.9),
  };
}
