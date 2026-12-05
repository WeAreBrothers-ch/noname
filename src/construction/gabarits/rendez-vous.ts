/* Les rendez-vous réguliers : une ligne chacun, son nom en points, sa règle
   (« Le 2e jeudi du mois ») et ses heures. Ouverte, la fiche donne sa
   prochaine date, calculée à la construction et recalculée par le
   navigateur à chaque visite (fraicheur.ts), qui lit la règle dans la page. */

import { prochaineOccurrence, regleEnFrancais } from "../../commun/calendrier.ts";
import { dateLongue, plageHoraire } from "../../commun/dates.ts";
import { majusculeInitiale } from "../../commun/typo-fr.ts";
import type { Reglages, RendezVous } from "../../commun/types.ts";
import { fiche, ligneOuvrante, rubrique, type Champ } from "./ligne.ts";
import { echapper, libelleEntree, lienTelephone, texteClub } from "./outils.ts";

/** La règle et les heures du rendez-vous, pour que le navigateur recalcule sa prochaine date. */
function attributsRegle(r: RendezVous): string {
  const fermeture = r.fermeture === undefined ? "" : ` data-fermeture="${r.fermeture}"`;
  return ` data-frequence="${echapper(JSON.stringify(r.frequence))}" data-ouverture="${r.ouverture}"${fermeture}`;
}

function champProchaine(r: RendezVous, maintenant: Date): Champ[] {
  const date = prochaineOccurrence(r, maintenant);
  if (date === undefined) return [];
  return [{ intitule: "Prochaine", valeur: `<span class="rendez-vous__prochaine"${attributsRegle(r)}>${texteClub(majusculeInitiale(dateLongue(date)))}</span>` }];
}

/** « salsa-lausanne.ch » : le nom du site, plus parlant qu'une adresse complète. */
function nomDuSite(lien: string): string {
  try {
    return new URL(lien).hostname.replace(/^www\./, "");
  } catch {
    return "Ouvrir le site";
  }
}

function champLien(r: RendezVous, reglages: Reglages): Champ {
  if (r.lien !== undefined) return { intitule: "Site", valeur: `<a href="${echapper(r.lien)}">${echapper(nomDuSite(r.lien))}</a>` };
  return { intitule: "Réserver", valeur: `<a href="${lienTelephone(reglages.telephoneReservation)}">${echapper(reglages.telephoneReservation)}</a>` };
}

function ligneDeRendezVous(r: RendezVous, reglages: Reglages, maintenant: Date, rang: number): string {
  const plage = texteClub(plageHoraire(r.ouverture, r.fermeture));
  const entree = libelleEntree(r.entree);
  const champs: Champ[] = [
    ...champProchaine(r, maintenant),
    { intitule: "Heures", valeur: plage },
    ...(entree === undefined ? [] : [{ intitule: "Entrée", valeur: texteClub(majusculeInitiale(entree)) }]),
    { intitule: "Où", valeur: texteClub(`${reglages.adresse.rue}, ${reglages.adresse.ville}`) },
    champLien(r, reglages),
  ];
  return ligneOuvrante(
    { nom: texteClub(r.nom), colonnes: [texteClub(majusculeInitiale(regleEnFrancais(r.frequence))), plage] },
    fiche({
      champs,
      ...(r.description === undefined ? {} : { description: r.description }),
      aConfirmer: r.aConfirmer === true,
      ...(r.photo === undefined ? {} : { image: r.photo }),
    }),
    rang,
  );
}

export interface DonneesRendezVous {
  readonly rendezVous: readonly RendezVous[];
  readonly reglages: Reglages;
  readonly maintenant: Date;
}

/** La rubrique n'existe que s'il y a des rendez-vous. */
export function gabaritRendezVous({ rendezVous, reglages, maintenant }: DonneesRendezVous): string {
  if (rendezVous.length === 0) return "";
  const lignes = rendezVous.map((r, rang) => ligneDeRendezVous(r, reglages, maintenant, rang)).join("");
  return rubrique("rendez-vous", "Rendez-vous", `<ol class="sobre__liste">${lignes}</ol>`);
}
