/* Le temps du club : tout se calcule à l'heure de Lausanne, quel que soit le
   fuseau du serveur qui construit le site (souvent UTC) ou celui du visiteur.
   Les dates locales voyagent en chaînes « AAAA-MM-JJ » ; l'arithmétique se
   fait en UTC sur des dates à minuit, où il n'y a jamais de changement d'heure. */

import type { DateLocale, Heure, JourSemaine } from "./types.ts";

const FUSEAU = "Europe/Zurich";
const MINUTE = 60_000;
const JOUR = 86_400_000;

const FORMAT_PARTIES = new Intl.DateTimeFormat("en-GB", {
  timeZone: FUSEAU,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const MOTIF_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MOTIF_HEURE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function estDateLocale(valeur: string): boolean {
  const morceaux = MOTIF_DATE.exec(valeur);
  if (!morceaux) return false;
  const [annee, mois, jour] = [Number(morceaux[1]), Number(morceaux[2]), Number(morceaux[3])];
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return date.getUTCFullYear() === annee && date.getUTCMonth() === mois - 1 && date.getUTCDate() === jour;
}

export function estHeure(valeur: string): boolean {
  return MOTIF_HEURE.test(valeur);
}

function partiesDate(date: DateLocale): [number, number, number] {
  const morceaux = MOTIF_DATE.exec(date);
  if (!morceaux || !estDateLocale(date)) throw new RangeError(`Date invalide : « ${date} » (attendu AAAA-MM-JJ).`);
  return [Number(morceaux[1]), Number(morceaux[2]), Number(morceaux[3])];
}

function partiesHeure(heure: Heure): [number, number] {
  const morceaux = MOTIF_HEURE.exec(heure);
  if (!morceaux) throw new RangeError(`Heure invalide : « ${heure} » (attendu HH:MM).`);
  return [Number(morceaux[1]), Number(morceaux[2])];
}

function versMinuitUtc(date: DateLocale): number {
  const [annee, mois, jour] = partiesDate(date);
  return Date.UTC(annee, mois - 1, jour);
}

function depuisMinuitUtc(temps: number): DateLocale {
  return new Date(temps).toISOString().slice(0, 10);
}

/** Écart entre l'heure de Lausanne et UTC à cet instant, en minutes. */
function decalageLausanne(instant: number): number {
  const valeurs = new Map(FORMAT_PARTIES.formatToParts(new Date(instant)).map((p) => [p.type, Number(p.value)]));
  const commeUtc = Date.UTC(
    valeurs.get("year") ?? 0,
    (valeurs.get("month") ?? 1) - 1,
    valeurs.get("day") ?? 1,
    valeurs.get("hour") ?? 0,
    valeurs.get("minute") ?? 0,
    valeurs.get("second") ?? 0,
  );
  return Math.round((commeUtc - Math.floor(instant / 1000) * 1000) / MINUTE);
}

/** L'instant qui correspond à cette date et cette heure à Lausanne. */
export function instantLausanne(date: DateLocale, heure: Heure): Date {
  const [heures, minutes] = partiesHeure(heure);
  const naif = versMinuitUtc(date) + (heures * 60 + minutes) * MINUTE;
  const premier = naif - decalageLausanne(naif) * MINUTE;
  return new Date(naif - decalageLausanne(premier) * MINUTE);
}

/** La date du calendrier de Lausanne à cet instant. */
export function dateLausanne(instant: Date): DateLocale {
  const decale = instant.getTime() + decalageLausanne(instant.getTime()) * MINUTE;
  return depuisMinuitUtc(decale - (((decale % JOUR) + JOUR) % JOUR));
}

export function ajouterJours(date: DateLocale, jours: number): DateLocale {
  return depuisMinuitUtc(versMinuitUtc(date) + jours * JOUR);
}

/** Lundi = 1 … dimanche = 7. */
export function jourSemaine(date: DateLocale): JourSemaine {
  const dimancheZero = new Date(versMinuitUtc(date)).getUTCDay();
  return (dimancheZero === 0 ? 7 : dimancheZero) as JourSemaine;
}

/** Une nuit qui ferme « avant » d'avoir ouvert (22:00 → 04:00) ferme le lendemain. */
export function finDeNuit(date: DateLocale, ouverture: Heure, fermeture: Heure | undefined): Date {
  if (fermeture === undefined) return instantLausanne(ajouterJours(date, 1), "05:00");
  const debut = partiesHeure(ouverture);
  const fin = partiesHeure(fermeture);
  const lendemain = fin[0] * 60 + fin[1] <= debut[0] * 60 + debut[1];
  return instantLausanne(lendemain ? ajouterJours(date, 1) : date, fermeture);
}

const JOURS_COURTS = ["LUN", "MAR", "MER", "JEU", "VEN", "SAM", "DIM"] as const;
const JOURS_LONGS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;
const MOIS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
] as const;

export function nomJourCourt(jour: JourSemaine): string {
  return JOURS_COURTS[jour - 1] ?? "";
}

export function nomJour(jour: JourSemaine): string {
  return JOURS_LONGS[jour - 1] ?? "";
}

/** « JEU 03.12 », pour le mur. */
export function dateCourte(date: DateLocale): string {
  const [, mois, jour] = partiesDate(date);
  return `${nomJourCourt(jourSemaine(date))} ${String(jour).padStart(2, "0")}.${String(mois).padStart(2, "0")}`;
}

/** « jeudi 3 décembre ». */
export function dateLongue(date: DateLocale): string {
  const [, mois, jour] = partiesDate(date);
  return `${nomJour(jourSemaine(date))} ${jour === 1 ? "1er" : jour} ${MOIS[mois - 1] ?? ""}`;
}

/** « 03.12.2026 », pour les archives. */
export function dateChiffres(date: DateLocale): string {
  const [annee, mois, jour] = partiesDate(date);
  return `${String(jour).padStart(2, "0")}.${String(mois).padStart(2, "0")}.${annee}`;
}

/** « 22h », « 20h30 » : les heures comme le club les écrit. */
export function heureClub(heure: Heure): string {
  const [heures, minutes] = partiesHeure(heure);
  return minutes === 0 ? `${String(heures).padStart(2, "0")}h` : `${String(heures).padStart(2, "0")}h${String(minutes).padStart(2, "0")}`;
}

/** « 22h–04h », ou « dès 22h » sans heure de fermeture. */
export function plageHoraire(ouverture: Heure, fermeture: Heure | undefined): string {
  return fermeture === undefined ? `dès ${heureClub(ouverture)}` : `${heureClub(ouverture)}–${heureClub(fermeture)}`;
}
