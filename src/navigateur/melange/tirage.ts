/* Le tirage des signes des infos. Le 10.12.2026, Eliott demande un
   mélange au clic sur NO NAME, d'après counterarchiving.xyz (« brouillé
   puis net ») : pour chaque lettre, zéro, une ou deux frappes de la machine
   à écrire du club, tapées par-dessus, chacune un signe, une teinte du
   mur, un petit décalage de frappe imprécise et l'instant où elle
   s'efface. Une lettre sur cinq environ reste nette. Le 11.12.2026, il
   ajoute : « que certains caractères restent […] et les caractères y
   changent tout seuls » : une lettre sur cinq environ garde une frappe, la
   trace, jamais dans un lien (un numéro, une adresse restent nets) ; à
   chaque temps du mur, un tiers des traces change de signe et de teinte.
   Les espaces ne sont jamais frappés. Le hasard est donné de l'extérieur :
   le même hasard donne les mêmes signes. Rien ici ne touche à la page. */

import { TEINTES } from "../lumieres/teintes.ts";

/** Les signes de la machine à écrire tapés par-dessus les lettres. */
export const SIGNES: readonly string[] = ["!", "?", "#", "*", "/", "«", "»", "-"];
/** Les teintes du mur (lumieres/teintes.ts) : chaque signe prend la version vive de la sienne (jetons.css). */
export const NOMBRE_DE_TEINTES = TEINTES.length;
/** Le mélange du clic dure 900 ms : la dernière frappe s'efface à ce moment-là. */
export const DUREE_DU_MELANGE = 900;

/** Aucune frappe ne s'efface avant 120 ms : on a le temps de voir les infos arriver brouillées. */
const PREMIER_EFFACEMENT = 120;
/** Le décalage d'une frappe, en part de la taille du texte. */
const DECALAGE_MAXIMAL = 0.06;
/** Une lettre sur cinq sans frappe, une sur deux avec une, les autres avec deux. */
const PART_SANS_FRAPPE = 0.2;
const PART_AVEC_DEUX = 0.3;
/** Une lettre frappée sur quatre garde sa première frappe : une lettre sur cinq environ. */
const PART_QUI_RESTE = 0.25;
/** À chaque temps, une trace sur trois change. */
const PART_QUI_CHANGE = 1 / 3;

export interface LettreATirer {
  readonly caractere: string;
  /** Faux dans un lien : aucune trace ne s'y pose. */
  readonly gardable: boolean;
}

export interface Frappe {
  /** Le rang de la lettre frappée, dans la liste donnée. */
  readonly lettre: number;
  readonly signe: string;
  /** Le rang de la teinte, de 0 à NOMBRE_DE_TEINTES − 1. */
  readonly teinte: number;
  /** Le décalage de la frappe, en part de la taille du texte. */
  readonly dx: number;
  readonly dy: number;
  /** L'instant où la frappe s'efface après le clic, en millisecondes depuis le début du mélange. */
  readonly efface: number;
  /** Vrai pour une trace : la frappe reste une fois le mélange fini. */
  readonly reste: boolean;
}

function entierAuHasard(nombre: number, hasard: () => number): number {
  return Math.min(nombre - 1, Math.floor(hasard() * nombre));
}

/** Un autre rang que `actuel`, parmi `nombre`. */
function autreRang(actuel: number, nombre: number, hasard: () => number): number {
  const depart = actuel >= 0 && actuel < nombre ? actuel : 0;
  return (depart + 1 + entierAuHasard(nombre - 1, hasard)) % nombre;
}

function decalage(hasard: () => number): number {
  return (hasard() * 2 - 1) * DECALAGE_MAXIMAL;
}

function nombreDeFrappes(hasard: () => number): number {
  const tirage = hasard();
  if (tirage < PART_SANS_FRAPPE) return 0;
  return tirage < 1 - PART_AVEC_DEUX ? 1 : 2;
}

function frapper(lettre: number, teinte: number, reste: boolean, hasard: () => number): Frappe {
  return {
    lettre,
    signe: SIGNES[entierAuHasard(SIGNES.length, hasard)] ?? "#",
    teinte,
    dx: decalage(hasard),
    dy: decalage(hasard),
    efface: PREMIER_EFFACEMENT + hasard() * (DUREE_DU_MELANGE - PREMIER_EFFACEMENT),
    reste,
  };
}

/** Les frappes de chaque lettre, dans l'ordre des lettres. Deux frappes d'une même lettre n'ont jamais la même teinte ; seule la première peut rester. */
export function tirerLesFrappes(lettres: readonly LettreATirer[], hasard: () => number): Frappe[] {
  return lettres.flatMap(({ caractere, gardable }, lettre): Frappe[] => {
    if (/\s/.test(caractere)) return [];
    const nombre = nombreDeFrappes(hasard);
    if (nombre === 0) return [];
    const reste = gardable && hasard() < PART_QUI_RESTE;
    const premiere = entierAuHasard(NOMBRE_DE_TEINTES, hasard);
    const frappes = [frapper(lettre, premiere, reste, hasard)];
    if (nombre === 2) frappes.push(frapper(lettre, autreRang(premiere, NOMBRE_DE_TEINTES, hasard), false, hasard));
    return frappes;
  });
}

/** La même frappe, à la même place, avec un autre signe et une autre teinte. */
export function refrapper(frappe: Frappe, hasard: () => number): Frappe {
  const signe = SIGNES[autreRang(SIGNES.indexOf(frappe.signe), SIGNES.length, hasard)] ?? "#";
  return { ...frappe, signe, teinte: autreRang(frappe.teinte, NOMBRE_DE_TEINTES, hasard) };
}

/** Les rangs, parmi `nombre` traces, de celles qui changent à ce temps-ci : un tiers environ. */
export function aChanger(nombre: number, hasard: () => number): number[] {
  return Array.from({ length: nombre }, (_, rang) => rang).filter(() => hasard() < PART_QUI_CHANGE);
}
