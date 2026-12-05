/* Venir : tout ce qu'il faut pour arriver au Chauderon 18 ou réserver, une
   ligne par chose. L'adresse s'ouvre sur sa fiche (le plan, la photo du
   lieu) ; les jours d'ouverture sont des lignes fixes ; les téléphones,
   l'e-mail et Instagram mènent directement où il faut. */

import { nomJour, plageHoraire } from "../../commun/dates.ts";
import { majusculeInitiale } from "../../commun/typo-fr.ts";
import type { Reglages } from "../../commun/types.ts";
import { fiche, ligneFixe, ligneLien, ligneOuvrante, rubrique } from "./ligne.ts";
import { echapper, lienTelephone, texteClub } from "./outils.ts";

function lienCarte(reglages: Reglages): string {
  const { rue, npa, ville } = reglages.adresse;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rue}, ${npa} ${ville}`)}`;
}

function ligneAdresse(reglages: Reglages): string {
  const { rue, npa, ville } = reglages.adresse;
  const plan = `<a href="${echapper(lienCarte(reglages))}">${texteClub("Ouvrir le plan d'accès")}</a>`;
  return ligneOuvrante(
    { nom: echapper(rue), colonnes: [echapper(`${npa} ${ville}`), texteClub("Plan d'accès")] },
    fiche({
      champs: [{ intitule: "Adresse", valeur: echapper(`${rue}, ${npa} ${ville}`) }, { intitule: "Plan", valeur: plan }],
      ...(reglages.photoLieu === undefined ? {} : { image: reglages.photoLieu }),
    }),
    0,
  );
}

function lignesHoraires(reglages: Reglages): string {
  return [...reglages.horaires]
    .sort((a, b) => a.jour - b.jour)
    .map((h) => ligneFixe({ nom: majusculeInitiale(nomJour(h.jour)), colonnes: ["Ouvert", texteClub(plageHoraire(h.ouverture, h.fermeture))] }))
    .join("");
}

function lignesContact(reglages: Reglages): string {
  const telephones = reglages.telephones.map((t, rang) =>
    ligneLien({ nom: echapper(t.numero), colonnes: [texteClub(majusculeInitiale(t.libelle ?? "le club")), "Appeler"] }, lienTelephone(t.numero), rang + 1));
  const rang = telephones.length + 1;
  const email = ligneLien({ nom: "E-mail", colonnes: [echapper(reglages.email), "Écrire"] }, `mailto:${reglages.email}`, rang);
  const instagram = ligneLien(
    { nom: "Instagram", colonnes: [echapper(`@${reglages.instagram}`), "Suivre"] },
    `https://www.instagram.com/${encodeURIComponent(reglages.instagram)}/`,
    rang + 1,
  );
  return [...telephones, email, instagram].join("");
}

export function gabaritVenir(reglages: Reglages): string {
  const note = reglages.horairesAConfirmer === true ? `<p class="sobre__note">${texteClub("Horaires à confirmer avec le club.")}</p>` : "";
  const liste = `<ol class="sobre__liste">${ligneAdresse(reglages)}${lignesHoraires(reglages)}${lignesContact(reglages)}</ol>`;
  return rubrique("venir", "Venir", note + liste);
}
