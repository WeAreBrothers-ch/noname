/* Les blocs de ce qui se passe au club : la prochaine nuit (« Ce
   jeudi », la date en grand, les heures), chaque soirée annoncée, suivie de
   son affiche, et chaque rendez-vous régulier avec sa prochaine date.
   Le navigateur les remet à jour à chaque visite (fraicheur.ts) : le titre
   de la nuit, les soirées passées, la prochaine date des rendez-vous. */

import { nuitDeSoiree, prochaineOccurrence, regleEnFrancais } from "../../commun/calendrier.ts";
import { dateLongue, jourEtMois, plageHoraire } from "../../commun/dates.ts";
import { titreDeNuit } from "../../commun/prochaine-nuit.ts";
import { majusculeInitiale } from "../../commun/typo-fr.ts";
import type { Nuit, RendezVous, Soiree } from "../../commun/types.ts";
import type { Bloc, Morceau } from "./bloc.ts";
import { echapper, libelleEntree, texteClub } from "./outils.ts";

const NOTE_A_CONFIRMER = `<p class="bloc__note">${texteClub("À confirmer avec le club.")}</p>`;

/** L'ancre d'une soirée dans la page des infos, pour les moteurs de recherche. */
export function idDeSoiree(id: string): string {
  return `soiree-${id.replace(/[^\w-]/g, "-")}`;
}

function texte(description: string | undefined): string {
  return description === undefined ? "" : `<p class="bloc__texte">${texteClub(description)}</p>`;
}

/** La date en grand, comme le club l'écrit sur ses affiches : « 10.12 ». */
function dateEnGrand(date: string): string {
  return `<p class="bloc__gros"><time class="nuit__date" datetime="${date}">${jourEtMois(date)}</time></p>`;
}

/**
 * La prochaine nuit d'ouverture, le premier bloc sous le bouton NO NAME,
 * sa date en grand : le navigateur réécrit son titre à chaque visite, et
 * la remplace si elle est passée.
 */
export function blocNuit(nuit: Nuit, maintenant: Date): Bloc {
  const soiree = nuit.soiree === undefined ? "" : texteClub(nuit.soiree.nom);
  return {
    genre: "texte",
    classe: "bloc--nuit",
    largeur: 6,
    titre: `<span class="visuellement-cache">Prochaine ouverture : </span><span class="nuit__titre" data-date="${nuit.date}">${echapper(titreDeNuit(nuit.date, maintenant))}</span>`,
    corps: `${dateEnGrand(nuit.date)}
    <p class="bloc__moyen nuit__heures">${texteClub(plageHoraire(nuit.ouverture, nuit.fermeture))}</p>
    <p class="bloc__petit nuit__soiree"${soiree === "" ? " hidden" : ""}>${soiree}</p>`,
  };
}

function lignesSoiree(soiree: Soiree): string {
  const entree = libelleEntree(soiree.entree);
  const heures = texteClub([plageHoraire(soiree.ouverture, soiree.fermeture), entree].filter((t) => t !== undefined).join(", "));
  const billets = soiree.billetterie === undefined ? "" : `<p class="bloc__petit"><a href="${echapper(soiree.billetterie)}">Billets</a></p>`;
  return `<p class="bloc__moyen">${heures}</p>${billets}`;
}

/** Chaque soirée annoncée, suivie de son affiche s'il y en a une. */
export function blocsSoirees(soirees: readonly Soiree[]): Morceau[] {
  return soirees.flatMap((soiree): Morceau[] => {
    const fin = nuitDeSoiree(soiree).fin;
    const bloc: Bloc = {
      genre: "texte",
      id: idDeSoiree(soiree.id),
      largeur: 5,
      fin,
      titre: texteClub(soiree.nom),
      corps: `${dateEnGrand(soiree.date)}${lignesSoiree(soiree)}${texte(soiree.description)}${soiree.aConfirmer === true ? NOTE_A_CONFIRMER : ""}`,
    };
    if (soiree.affiche === undefined) return [bloc];
    return [bloc, { genre: "image", visuel: soiree.affiche, legende: texteClub(`Affiche de ${soiree.nom}`), fin }];
  });
}

/** La règle et les heures du rendez-vous, pour que le navigateur recalcule sa prochaine date. */
function attributsRegle(r: RendezVous): string {
  const fermeture = r.fermeture === undefined ? "" : ` data-fermeture="${r.fermeture}"`;
  return ` data-frequence="${echapper(JSON.stringify(r.frequence))}" data-ouverture="${r.ouverture}"${fermeture}`;
}

function prochaineDate(r: RendezVous, maintenant: Date): string {
  const date = prochaineOccurrence(r, maintenant);
  if (date === undefined) return "";
  return `<p class="bloc__petit">Prochain : <span class="rendez-vous__prochaine"${attributsRegle(r)}>${texteClub(dateLongue(date))}</span></p>`;
}

/** « salsa-lausanne.ch » : le nom du site, plus parlant qu'une adresse complète. */
function nomDuSite(lien: string): string {
  try {
    return new URL(lien).hostname.replace(/^www\./, "");
  } catch {
    return "Le site";
  }
}

function lienDuRendezVous(r: RendezVous): string {
  return r.lien === undefined ? "" : `<p class="bloc__petit"><a href="${echapper(r.lien)}">${echapper(nomDuSite(r.lien))}</a></p>`;
}

/** Chaque rendez-vous régulier : son nom, sa règle (« Le 2e jeudi du mois »), ses heures et sa prochaine date. */
export function blocsRendezVous(rendezVous: readonly RendezVous[], maintenant: Date): Bloc[] {
  return rendezVous.map((r) => {
    const entree = libelleEntree(r.entree);
    const heures = [plageHoraire(r.ouverture, r.fermeture), entree].filter((t) => t !== undefined).join(", ");
    return {
      genre: "texte",
      largeur: 5,
      titre: texteClub(r.nom),
      corps: `<p class="bloc__moyen">${texteClub(majusculeInitiale(regleEnFrancais(r.frequence)))}</p>
    <p class="bloc__petit">${texteClub(majusculeInitiale(heures))}</p>${prochaineDate(r, maintenant)}${texte(r.description)}${lienDuRendezVous(r)}${r.aConfirmer === true ? NOTE_A_CONFIRMER : ""}`,
    };
  });
}
