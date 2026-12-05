/* La prochaine nuit en une phrase, pour les lecteurs d'écran et les moteurs
   de recherche : le mur de boules ne l'écrit plus, la barre en montre la
   date. Partagé entre la construction et le navigateur (qui la réécrit si la
   nuit est passée entre deux constructions). */

import { ajouterJours, dateLausanne, dateLongue, plageHoraire } from "./dates.ts";
import { majusculeInitiale, typographier } from "./typo-fr.ts";
import type { DateLocale, Nuit } from "./types.ts";

/**
 * « Jeudi 3 décembre : Salsa Night, 20h30–00h. » ou « Ouvert jeudi 3 décembre,
 * 22h–04h. » : juste avant comme pendant la nuit, la page étant statique.
 */
export function phraseProchaineNuit(nuit: Nuit | undefined): string {
  if (nuit === undefined) return typographier("Pas d'ouverture annoncée pour l'instant.");
  const plage = plageHoraire(nuit.ouverture, nuit.fermeture);
  const phrase = nuit.soiree === undefined
    ? `Ouvert ${dateLongue(nuit.date)}, ${plage}.`
    : `${majusculeInitiale(dateLongue(nuit.date))} : ${nuit.soiree.nom}, ${plage}.`;
  return typographier(phrase);
}

/** « Ce soir » pour la nuit du jour, « Cette nuit » pour celle qui dure encore après minuit, « Demain » pour la suivante, rien au-delà. */
export function libelleDeNuit(date: DateLocale, maintenant: Date): string {
  const aujourdhui = dateLausanne(maintenant);
  if (date === aujourdhui) return "Ce soir";
  if (date === ajouterJours(aujourdhui, -1)) return "Cette nuit";
  if (date === ajouterJours(aujourdhui, 1)) return "Demain";
  return "";
}
