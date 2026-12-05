/* Le programme : une ligne par nuit d'ouverture des deux prochaines semaines,
   et une ligne par soirée annoncée, même plus loin. La date en points à
   gauche, puis le nom de la soirée (ou, rempli par le navigateur, « Ce
   soir », « Demain »), puis les heures. Ouverte, la ligne donne sa fiche.
   Chaque ligne porte l'instant où sa nuit finit : le navigateur la retire
   quand elle est passée (fraicheur.ts). */

import { dateCourte, dateLongue, plageHoraire } from "../../commun/dates.ts";
import { majusculeInitiale } from "../../commun/typo-fr.ts";
import type { Nuit, Reglages, Soiree } from "../../commun/types.ts";
import { fiche, ligneOuvrante, rubrique, type Champ } from "./ligne.ts";
import { echapper, libelleEntree, lienTelephone, texteClub } from "./outils.ts";

const SANS_SOIREE = "Pas de soirée annoncée pour l'instant : le club ouvre aux heures habituelles.";
const SANS_OUVERTURE = "Pas d'ouverture annoncée pour l'instant.";

function champReserver(reglages: Reglages): Champ {
  return { intitule: "Réserver", valeur: `<a href="${lienTelephone(reglages.telephoneReservation)}">${echapper(reglages.telephoneReservation)}</a>` };
}

function champOu(reglages: Reglages): Champ {
  return { intitule: "Où", valeur: texteClub(`${reglages.adresse.rue}, ${reglages.adresse.ville}`) };
}

function ficheDeSoiree(nuit: Nuit, s: Soiree, reglages: Reglages): string {
  const entree = libelleEntree(s.entree);
  const champs: Champ[] = [
    { intitule: "Date", valeur: texteClub(majusculeInitiale(dateLongue(nuit.date))) },
    { intitule: "Heures", valeur: texteClub(plageHoraire(nuit.ouverture, nuit.fermeture)) },
    ...(entree === undefined ? [] : [{ intitule: "Entrée", valeur: texteClub(majusculeInitiale(entree)) }]),
    champOu(reglages),
    s.billetterie === undefined
      ? champReserver(reglages)
      : { intitule: "Billet", valeur: `<a href="${echapper(s.billetterie)}">${texteClub("Acheter un billet")}</a>` },
  ];
  return fiche({
    champs,
    ...(s.description === undefined ? {} : { description: s.description }),
    aConfirmer: s.aConfirmer === true,
    ...(s.affiche === undefined ? {} : { image: s.affiche }),
  });
}

function ficheHabituelle(nuit: Nuit, reglages: Reglages): string {
  return fiche({
    champs: [{ intitule: "Heures", valeur: texteClub(plageHoraire(nuit.ouverture, nuit.fermeture)) }, champOu(reglages), champReserver(reglages)],
    description: "Pas de soirée annoncée ce soir-là : le club ouvre aux heures habituelles.",
    aConfirmer: reglages.horairesAConfirmer === true,
  });
}

function ligneDeNuit(nuit: Nuit, reglages: Reglages, rang: number): string {
  const s = nuit.soiree;
  const nom = s === undefined ? `<span class="ligne__quand" data-date="${nuit.date}"></span>` : texteClub(s.nom);
  return ligneOuvrante(
    {
      nom: `<time datetime="${nuit.date}">${dateCourte(nuit.date)}</time>`,
      colonnes: [nom, texteClub(plageHoraire(nuit.ouverture, nuit.fermeture))],
      attributs: ` data-fin="${nuit.fin.toISOString()}"`,
    },
    s === undefined ? ficheHabituelle(nuit, reglages) : ficheDeSoiree(nuit, s, reglages),
    rang,
  );
}

export interface DonneesProgramme {
  readonly nuits: readonly Nuit[];
  readonly reglages: Reglages;
}

/**
 * Sans soirée annoncée, une note le dit au-dessus des soirs habituels. Elle
 * reste dans la page, cachée, quand il y a des soirées : le navigateur la
 * montre s'il a dû retirer toutes les lignes.
 */
export function gabaritProgramme({ nuits, reglages }: DonneesProgramme): string {
  const avecSoiree = nuits.some((nuit) => nuit.soiree !== undefined);
  const texte = nuits.length === 0 ? SANS_OUVERTURE : SANS_SOIREE;
  const note = `<p class="sobre__note programme__vide"${avecSoiree ? " hidden" : ""}>${texteClub(texte)}</p>`;
  const liste = nuits.length === 0 ? "" : `<ol class="sobre__liste programme__liste">${nuits.map((nuit, rang) => ligneDeNuit(nuit, reglages, rang)).join("")}</ol>`;
  return rubrique("programme", "Programme", note + liste);
}
