/* Le site ne montre jamais une date passée. La page est construite à
   l'avance : à chaque visite, le navigateur retire les nuits finies du
   programme, écrit « Ce soir » ou « Demain » à côté des nuits proches,
   recalcule la prochaine date de chaque rendez-vous, et si la nuit
   annoncée par la page est finie, relit le programme pour annoncer la
   suivante (phrase des lecteurs d'écran et date de la barre). */

import { lireFrequence, prochaineNuit, prochaineOccurrence } from "../commun/calendrier.ts";
import { dateCourte, dateLongue, estHeure } from "../commun/dates.ts";
import { libelleDeNuit, phraseProchaineNuit } from "../commun/prochaine-nuit.ts";
import { majusculeInitiale, typographier } from "../commun/typo-fr.ts";
import type { Nuit } from "../commun/types.ts";
import { lireProgramme } from "./programme-distant.ts";

const PROGRAMME_EN_RETARD = "Le programme se met à jour : les jours d'ouverture habituels sont dans Venir, plus bas.";

/** Retire les nuits finies ; la note dit ce qui manque quand il n'y a plus de soirée, ou plus rien. */
function retirerNuitsPassees(maintenant: Date): void {
  const lignes = [...document.querySelectorAll<HTMLElement>(".programme__liste .ligne[data-fin]")];
  lignes.forEach((ligne) => {
    if (Date.parse(ligne.dataset["fin"] ?? "") <= maintenant.getTime()) ligne.hidden = true;
  });
  const restantes = lignes.filter((ligne) => !ligne.hidden);
  const note = document.querySelector<HTMLElement>(".programme__vide");
  if (note === null) return;
  if (restantes.length === 0 && lignes.length > 0) {
    note.textContent = typographier(PROGRAMME_EN_RETARD);
    document.querySelector(".programme__liste")?.setAttribute("hidden", "");
  }
  /* Une nuit sans soirée porte la place de « Ce soir » ; si toutes les nuits restantes en sont, il n'y a plus de soirée annoncée. */
  note.hidden = restantes.some((ligne) => ligne.querySelector(".ligne__quand") === null);
}

function nommerNuitsProches(maintenant: Date): void {
  document.querySelectorAll<HTMLElement>(".ligne__quand[data-date]").forEach((quand) => {
    quand.textContent = libelleDeNuit(quand.dataset["date"] ?? "", maintenant);
  });
}

function lireJson(texte: string | undefined): unknown {
  try {
    return JSON.parse(texte ?? "");
  } catch {
    return undefined;
  }
}

/** La prochaine date de chaque rendez-vous, recalculée depuis sa règle ; une règle illisible garde la date de la page. */
function recalculerRendezVous(maintenant: Date): void {
  document.querySelectorAll<HTMLElement>(".rendez-vous__prochaine").forEach((prochaine) => {
    const { frequence: texte, ouverture, fermeture } = prochaine.dataset;
    const frequence = lireFrequence(lireJson(texte));
    if (frequence === undefined || ouverture === undefined || !estHeure(ouverture)) return;
    if (fermeture !== undefined && !estHeure(fermeture)) return;
    const date = prochaineOccurrence({ frequence, ouverture, ...(fermeture === undefined ? {} : { fermeture }) }, maintenant);
    if (date !== undefined) prochaine.textContent = majusculeInitiale(dateLongue(date));
  });
}

/** La date de la barre suit la prochaine nuit ; sans nuit connue, elle se retire. */
function annoncer(tete: HTMLElement, nuit: Nuit | undefined, phrase: string): void {
  const texte = tete.querySelector(".grand-mur__phrase");
  if (texte !== null) texte.textContent = phrase;
  const quand = document.querySelector<HTMLElement>(".barre__quand");
  const date = quand?.querySelector(".barre__date");
  if (!quand || !date) return;
  if (nuit === undefined) {
    quand.hidden = true;
    return;
  }
  const temps = document.createElement("time");
  temps.dateTime = nuit.date;
  temps.textContent = dateCourte(nuit.date);
  date.replaceChildren(temps);
  quand.hidden = false;
}

async function rafraichirAnnonce(maintenant: Date): Promise<void> {
  const tete = document.querySelector<HTMLElement>(".grand-mur[data-valable-jusqu-a]");
  const limite = Date.parse(tete?.dataset["valableJusquA"] ?? "");
  if (tete === null || Number.isNaN(limite) || limite > maintenant.getTime()) return;
  try {
    const { horaires, soirees } = await lireProgramme();
    const nuit = prochaineNuit(horaires, soirees, maintenant);
    annoncer(tete, nuit, phraseProchaineNuit(nuit));
    if (nuit === undefined) delete tete.dataset["valableJusquA"];
    else tete.dataset["valableJusquA"] = nuit.fin.toISOString();
  } catch (erreur) {
    /* Programme illisible : mieux vaut pas de date qu'une date fausse. */
    annoncer(tete, undefined, typographier("Date de la prochaine ouverture indisponible pour l'instant : les jours d'ouverture habituels sont dans Venir."));
    reportError(erreur);
  }
}

export async function initFraicheur(maintenant: Date): Promise<void> {
  retirerNuitsPassees(maintenant);
  nommerNuitsProches(maintenant);
  recalculerRendezVous(maintenant);
  await rafraichirAnnonce(maintenant);
}
