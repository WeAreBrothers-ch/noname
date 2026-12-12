/* La cadence du mur quand la musique joue (demande d'Eliott du 07.12.2026).
   - Le battement vient de l'instant de lecture : entre deux battements de
     la piste, il avance en ligne droite ; avant le premier et après le
     dernier, il continue au tempo du bord.
   - Un tableau dure une phrase de seize temps et commence avec elle. Les
     phrases calmes prennent les tableaux les plus clairsemés, les phrases
     pleines ceux qui allument le plus de boules (tableaux-musique.ts).
   - L'énergie d'un temps est la moyenne d'une mesure autour de lui : la
     lumière ne saute pas d'un temps à l'autre.
   - La grosse caisse et les claps de chaque temps donnent la force des
     éclats et leurs boules blanches.
   Au-delà de TEMPO_MAX, le mur compte un battement sur deux :
   tests/lumieres-eclats.test.ts vérifie qu'il ne clignote jamais trop vite
   jusqu'à ce tempo. */

import type { Piste } from "../../commun/piste.ts";
import { DUREE_TABLEAU } from "../lumieres/programme.ts";
import { TABLEAUX_CALMES, TABLEAUX_VIFS } from "../lumieres/tableaux-musique.ts";
import type { Cadence } from "../lumieres/types.ts";

export const TEMPO_MAX = 132;
/** L'énergie se lisse sur une mesure de quatre battements. */
const LISSAGE = 4;

/** Le battement de la piste (fractionnaire, en rang) à cet instant de lecture, en secondes. */
export function positionDansLaPiste(battements: readonly number[], secondes: number): number {
  const n = battements.length;
  const premier = battements[0] ?? 0;
  const dernier = battements[n - 1] ?? premier;
  if (n < 2) return 0;
  if (secondes < premier) return (secondes - premier) / ((battements[1] ?? premier + 1) - premier);
  if (secondes >= dernier) return n - 1 + (secondes - dernier) / (dernier - (battements[n - 2] ?? dernier - 1));
  let bas = 0;
  let haut = n - 1;
  while (haut - bas > 1) {
    const milieu = (bas + haut) >> 1;
    if ((battements[milieu] ?? 0) <= secondes) bas = milieu;
    else haut = milieu;
  }
  const debut = battements[bas] ?? 0;
  return bas + (secondes - debut) / ((battements[haut] ?? debut + 1) - debut);
}

/** La valeur d'une série par battement à une position fractionnaire : en ligne droite entre deux battements, bornée aux deux bouts. */
export function valeurA(serie: readonly number[], position: number): number {
  const p = Math.min(serie.length - 1, Math.max(0, position));
  const rang = Math.floor(p);
  const a = serie[rang] ?? 0;
  return a + ((serie[rang + 1] ?? a) - a) * (p - rang);
}

/** Chaque valeur remplacée par la moyenne des `largeur` valeurs qui l'entourent. */
export function moyenneGlissante(serie: readonly number[], largeur: number): number[] {
  return serie.map((_, rang) => {
    const voisines = serie.slice(Math.max(0, rang - Math.floor(largeur / 2)), rang + Math.ceil(largeur / 2));
    return voisines.reduce((somme, v) => somme + v, 0) / Math.max(1, voisines.length);
  });
}

/** La valeur d'une série par battement au battement le plus proche de cette position, bornée aux deux bouts. */
function auBattement(serie: readonly number[], position: number): number {
  return serie[Math.min(serie.length - 1, Math.max(0, Math.round(position)))] ?? 0;
}

/** Le tableau de chaque phrase : calme sous l'énergie médiane, vif au-dessus, en tournant dans chaque famille. */
export function tableauxDesPhrases(energies: readonly number[]): number[] {
  const mediane = [...energies].sort((a, b) => a - b)[Math.floor(energies.length / 2)] ?? 0;
  let calmes = 0;
  let vifs = 0;
  return energies.map((energie) => {
    if (energie < mediane) return TABLEAUX_CALMES[calmes++ % TABLEAUX_CALMES.length] ?? 0;
    return TABLEAUX_VIFS[vifs++ % TABLEAUX_VIFS.length] ?? 0;
  });
}

/** Le tempo médian, en battements par minute, arrondi au centième : 132,000001 vaut 132. */
function tempoDe(battements: readonly number[]): number {
  const ecarts = battements.slice(1).map((b, rang) => b - (battements[rang] ?? 0)).sort((a, b) => a - b);
  return Math.round((60 / (ecarts[Math.floor(ecarts.length / 2)] ?? 0.5)) * 100) / 100;
}

/**
 * La cadence d'une piste. `secondes` donne l'instant de lecture à un instant
 * de l'horloge de performance.now (musique/horloge.ts) ; il n'est lu qu'une
 * fois par image.
 */
export function cadenceMusicale(piste: Piste, secondes: (maintenant: number) => number): Cadence {
  /* Un battement du mur vaut un ou deux battements de la musique. */
  const pas = tempoDe(piste.battements) > TEMPO_MAX ? 2 : 1;
  const longueurTableau = DUREE_TABLEAU * pas;
  /* Le battement du mur t correspond à cette position dans la piste ; le tableau 1 commence avec la première phrase. */
  const position = (t: number): number => (t - DUREE_TABLEAU) * pas + piste.phrase;
  const lumiere = moyenneGlissante(piste.energie, LISSAGE);
  const tableaux = tableauxDesPhrases(Array.from({ length: Math.ceil((piste.battements.length - piste.phrase) / longueurTableau) + 2 }, (_, k) => {
    const debut = Math.max(0, Math.round(position(k * DUREE_TABLEAU)));
    const phrase = piste.energie.slice(debut, Math.max(debut, Math.round(position((k + 1) * DUREE_TABLEAU))));
    return phrase.reduce((somme, v) => somme + v, 0) / Math.max(1, phrase.length);
  }));
  let dernierInstant = Number.NaN;
  let dernierBattement = 0;

  return {
    musicale: true,
    battement(maintenant) {
      if (maintenant !== dernierInstant) {
        dernierInstant = maintenant;
        dernierBattement = (positionDansLaPiste(piste.battements, secondes(maintenant)) - piste.phrase) / pas + DUREE_TABLEAU;
      }
      return dernierBattement;
    },
    /* Au-delà de la fin du morceau (le temps qu'il reparte au début), on reprend ses tableaux dans l'ordre. */
    tableau: (k) => tableaux[((k % tableaux.length) + tableaux.length) % tableaux.length] ?? 0,
    energie: (n) => valeurA(lumiere, position(n)),
    frappe: (n) => auBattement(piste.frappe, position(n)),
    claque: (n) => auBattement(piste.claque, position(n)),
  };
}
