/* Ce que le calendrier du club dit à un instant donné : la prochaine nuit
   d'ouverture, les nuits du programme, les soirées encore à venir, la règle
   d'un rendez-vous écrite en français et sa prochaine date. Rien ici ne lit l'horloge : l'instant est toujours passé en
   argument, pour que la construction et le navigateur donnent le même résultat. */

import { ajouterJours, dateLausanne, finDeNuit, instantLausanne, jourSemaine, nomJour } from "./dates.ts";
import type { DateLocale, Frequence, Heure, Horaire, JourSemaine, Nuit, Rang, Soiree } from "./types.ts";

/** Jusqu'où chercher la prochaine nuit d'ouverture. */
const HORIZON_JOURS = 21;
/** Les soirs d'ouverture habituels que le programme montre : deux semaines. */
const JOURS_DU_PROGRAMME = 14;
/** Jusqu'où chercher la prochaine date d'un rendez-vous (le dernier jeudi du mois peut être à cinq semaines). */
const HORIZON_RENDEZ_VOUS = 62;

export function nuitDeSoiree(soiree: Soiree): Nuit {
  return {
    date: soiree.date,
    debut: instantLausanne(soiree.date, soiree.ouverture),
    fin: finDeNuit(soiree.date, soiree.ouverture, soiree.fermeture),
    ouverture: soiree.ouverture,
    ...(soiree.fermeture === undefined ? {} : { fermeture: soiree.fermeture }),
    soiree,
  };
}

function nuitHabituelle(date: DateLocale, horaire: Horaire): Nuit {
  return {
    date,
    debut: instantLausanne(date, horaire.ouverture),
    fin: finDeNuit(date, horaire.ouverture, horaire.fermeture),
    ouverture: horaire.ouverture,
    fermeture: horaire.fermeture,
  };
}

/** Les soirées dont la nuit n'est pas encore finie, de la plus proche à la plus lointaine. */
export function soireesAVenir(soirees: readonly Soiree[], maintenant: Date): Soiree[] {
  return soirees
    .map((soiree) => ({ soiree, nuit: nuitDeSoiree(soiree) }))
    .filter(({ nuit }) => nuit.fin.getTime() > maintenant.getTime())
    .sort((a, b) => a.nuit.debut.getTime() - b.nuit.debut.getTime())
    .map(({ soiree }) => soiree);
}

/** Les soirées passées, de la plus récente à la plus ancienne. */
export function soireesPassees(soirees: readonly Soiree[], maintenant: Date): Soiree[] {
  return soirees
    .filter((soiree) => nuitDeSoiree(soiree).fin.getTime() <= maintenant.getTime())
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Les nuits pas encore finies : toutes les soirées annoncées, et les soirs
 * d'ouverture habituels des `jours` prochains jours (la nuit d'hier compte
 * encore après minuit). Une soirée remplace le soir habituel du même jour.
 */
function nuitsDuCalendrier(horaires: readonly Horaire[], soirees: readonly Soiree[], maintenant: Date, jours: number): Nuit[] {
  const aujourdhui = dateLausanne(maintenant);
  const nuits: Nuit[] = soireesAVenir(soirees, maintenant).map(nuitDeSoiree);
  for (let decalage = -1; decalage <= jours; decalage += 1) {
    const date = ajouterJours(aujourdhui, decalage);
    if (nuits.some((nuit) => nuit.date === date)) continue;
    const horaire = horaires.find((h) => h.jour === jourSemaine(date));
    if (horaire) nuits.push(nuitHabituelle(date, horaire));
  }
  return nuits
    .filter((nuit) => nuit.fin.getTime() > maintenant.getTime())
    .sort((a, b) => a.debut.getTime() - b.debut.getTime());
}

/**
 * La prochaine nuit où le club est ouvert (ou la nuit en cours) : une soirée
 * annoncée, sinon un soir d'ouverture habituel. `undefined` si rien n'est prévu
 * dans les trois semaines.
 */
export function prochaineNuit(horaires: readonly Horaire[], soirees: readonly Soiree[], maintenant: Date): Nuit | undefined {
  return nuitsDuCalendrier(horaires, soirees, maintenant, HORIZON_JOURS)[0];
}

/** Les nuits du programme : les soirs d'ouverture des deux prochaines semaines, et toutes les soirées annoncées. */
export function nuitsDuProgramme(horaires: readonly Horaire[], soirees: readonly Soiree[], maintenant: Date): Nuit[] {
  return nuitsDuCalendrier(horaires, soirees, maintenant, JOURS_DU_PROGRAMME);
}

function libelleRang(rang: Rang): string {
  if (rang === "dernier") return "dernier";
  return rang === 1 ? "1er" : `${rang}e`;
}

/** « chaque vendredi », « le 2e jeudi du mois », « le dernier vendredi du mois ». */
export function regleEnFrancais(frequence: Frequence): string {
  if (frequence.type === "hebdomadaire") return `chaque ${nomJour(frequence.jour)}`;
  return `le ${libelleRang(frequence.rang)} ${nomJour(frequence.jour)} du mois`;
}

/** Ce jour-là tombe-t-il sous la règle du rendez-vous ? */
export function suitLaRegle(frequence: Frequence, date: DateLocale): boolean {
  if (jourSemaine(date) !== frequence.jour) return false;
  if (frequence.type === "hebdomadaire") return true;
  if (frequence.rang === "dernier") return ajouterJours(date, 7).slice(5, 7) !== date.slice(5, 7);
  return Math.ceil(Number(date.slice(8, 10)) / 7) === frequence.rang;
}

const RANGS: readonly Rang[] = [1, 2, 3, 4, "dernier"];

function estJour(valeur: unknown): valeur is JourSemaine {
  return typeof valeur === "number" && Number.isInteger(valeur) && valeur >= 1 && valeur <= 7;
}

/** Relit une règle de rendez-vous venue de la page ; `undefined` si elle n'a pas la bonne forme. */
export function lireFrequence(valeur: unknown): Frequence | undefined {
  if (typeof valeur !== "object" || valeur === null) return undefined;
  const { type, jour, rang } = valeur as Record<string, unknown>;
  if (!estJour(jour)) return undefined;
  if (type === "hebdomadaire") return { type, jour };
  const rangValide = RANGS.find((r) => r === rang);
  if (type === "mensuelle" && rangValide !== undefined) return { type, rang: rangValide, jour };
  return undefined;
}

/** Ce qu'il faut d'un rendez-vous pour trouver sa prochaine date. */
export interface Recurrence {
  readonly frequence: Frequence;
  readonly ouverture: Heure;
  readonly fermeture?: Heure;
}

/** La prochaine date d'un rendez-vous, ou celle de la nuit en cours s'il n'est pas fini. */
export function prochaineOccurrence({ frequence, ouverture, fermeture }: Recurrence, maintenant: Date): DateLocale | undefined {
  const aujourdhui = dateLausanne(maintenant);
  for (let decalage = -1; decalage <= HORIZON_RENDEZ_VOUS; decalage += 1) {
    const date = ajouterJours(aujourdhui, decalage);
    if (suitLaRegle(frequence, date) && finDeNuit(date, ouverture, fermeture).getTime() > maintenant.getTime()) return date;
  }
  return undefined;
}

/** Les jours d'ouverture regroupés : « jeudi, vendredi et samedi ». */
export function joursOuverture(horaires: readonly Horaire[]): string {
  const noms = [...horaires].sort((a, b) => a.jour - b.jour).map((h) => nomJour(h.jour));
  if (noms.length <= 1) return noms.join("");
  return `${noms.slice(0, -1).join(", ")} et ${noms.at(-1) ?? ""}`;
}
