/* La prochaine nuit en une phrase, pour les lecteurs d'écran et les moteurs
   de recherche : le mur de boules ne l'écrit plus, le premier carré de la
   page des infos en montre la date. Partagé entre la construction et le navigateur (qui la réécrit si la
   nuit est passée entre deux constructions). */

import { ajouterJours, dateLausanne, dateLongue, jourSemaine, nomJour, plageHoraire } from "./dates.ts";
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

/** Les jours qui suivent demain, où l'on dit encore « ce vendredi ». */
const JOURS_DE_LA_SEMAINE = [2, 3, 4, 5, 6] as const;

/**
 * Le titre du carré de la prochaine nuit : « Ce soir », « Cette nuit »,
 * « Demain », « Ce vendredi » dans la semaine, « Vendredi » au-delà.
 */
export function titreDeNuit(date: DateLocale, maintenant: Date): string {
  const proche = libelleDeNuit(date, maintenant);
  if (proche !== "") return proche;
  const jour = nomJour(jourSemaine(date));
  const aujourdhui = dateLausanne(maintenant);
  const cetteSemaine = JOURS_DE_LA_SEMAINE.some((ecart) => ajouterJours(aujourdhui, ecart) === date);
  return cetteSemaine ? `Ce ${jour}` : majusculeInitiale(jour);
}
