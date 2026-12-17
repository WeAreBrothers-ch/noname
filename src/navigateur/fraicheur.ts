/* Le site ne montre jamais une date passée. La page est construite à
   l'avance : à chaque visite, le navigateur cache les soirées finies,
   réécrit le titre de la prochaine nuit (« Ce soir », « Demain », « Ce
   jeudi »), recalcule la prochaine date de chaque rendez-vous, et si la
   nuit annoncée par la page est finie, relit le programme pour annoncer
   la suivante (son bloc et la phrase des lecteurs d'écran). */

import { lireFrequence, prochaineNuit, prochaineOccurrence } from "../commun/calendrier.ts";
import { dateLongue, estHeure, jourEtMois, plageHoraire } from "../commun/dates.ts";
import { phraseProchaineNuit, titreDeNuit } from "../commun/prochaine-nuit.ts";
import { typographier } from "../commun/typo-fr.ts";
import type { Nuit } from "../commun/types.ts";
import { lireProgramme } from "./programme-distant.ts";

/** Cache les blocs des soirées finies, et leurs affiches. */
function cacherSoireesPassees(maintenant: Date): void {
  document.querySelectorAll<HTMLElement>(".bloc[data-fin], .carte[data-fin]").forEach((bloc) => {
    if (Date.parse(bloc.dataset["fin"] ?? "") <= maintenant.getTime()) bloc.hidden = true;
  });
}

function nommerLaNuit(maintenant: Date): void {
  document.querySelectorAll<HTMLElement>(".nuit__titre[data-date]").forEach((titre) => {
    titre.textContent = titreDeNuit(titre.dataset["date"] ?? "", maintenant);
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
    if (date !== undefined) prochaine.textContent = typographier(dateLongue(date));
  });
}

/** Le bloc de la prochaine nuit suit la nuit relue ; sans nuit connue, il se retire. */
function annoncer(nuit: Nuit | undefined, phrase: string, maintenant: Date): void {
  const texte = document.querySelector(".tete__phrase");
  if (texte !== null) texte.textContent = phrase;
  const bloc = document.querySelector<HTMLElement>(".bloc--nuit");
  if (bloc === null) return;
  bloc.hidden = nuit === undefined;
  if (nuit === undefined) return;
  const titre = bloc.querySelector<HTMLElement>(".nuit__titre");
  if (titre !== null) {
    titre.dataset["date"] = nuit.date;
    titre.textContent = titreDeNuit(nuit.date, maintenant);
  }
  const date = bloc.querySelector<HTMLTimeElement>(".nuit__date");
  if (date !== null) {
    date.dateTime = nuit.date;
    date.textContent = jourEtMois(nuit.date);
  }
  const heures = bloc.querySelector(".nuit__heures");
  if (heures !== null) heures.textContent = typographier(plageHoraire(nuit.ouverture, nuit.fermeture));
  const soiree = bloc.querySelector<HTMLElement>(".nuit__soiree");
  if (soiree === null) return;
  soiree.textContent = nuit.soiree === undefined ? "" : typographier(nuit.soiree.nom);
  soiree.hidden = nuit.soiree === undefined;
}

async function rafraichirAnnonce(maintenant: Date): Promise<boolean> {
  const tete = document.querySelector<HTMLElement>("[data-valable-jusqu-a]");
  const limite = Date.parse(tete?.dataset["valableJusquA"] ?? "");
  if (tete === null || Number.isNaN(limite) || limite > maintenant.getTime()) return false;
  try {
    const { horaires, soirees } = await lireProgramme();
    const nuit = prochaineNuit(horaires, soirees, maintenant);
    annoncer(nuit, phraseProchaineNuit(nuit), maintenant);
    if (nuit === undefined) delete tete.dataset["valableJusquA"];
    else tete.dataset["valableJusquA"] = nuit.fin.toISOString();
  } catch (erreur) {
    /* Programme illisible : mieux vaut pas de date qu'une date fausse. */
    annoncer(undefined, typographier("Date de la prochaine ouverture indisponible pour l'instant : les jours d'ouverture habituels sont dans les infos."), maintenant);
    reportError(erreur);
  }
  return true;
}

/** `apresUnChangement` : les blocs ont changé de texte ou de nombre, il faut les recaler sur le mur. */
export async function initFraicheur(maintenant: Date, apresUnChangement: () => void): Promise<void> {
  cacherSoireesPassees(maintenant);
  nommerLaNuit(maintenant);
  recalculerRendezVous(maintenant);
  apresUnChangement();
  if (await rafraichirAnnonce(maintenant)) apresUnChangement();
}
