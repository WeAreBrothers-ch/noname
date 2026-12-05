/* Contrôle de ce que le club a saisi, avant de construire. Une donnée invalide
   arrête la construction avec un message qui dit où chercher : le site en
   ligne reste alors celui de la construction précédente, jamais un site cassé. */

import type {
  ArchiveAffiche, ContenuClub, Entree, Frequence, Horaire, Reglages, RendezVous, Soiree, Telephone,
} from "../../commun/types.ts";
import {
  DonneeInvalide, avec, booleen, compteInstagram, date, email, heure, heureFacultative, jour, lienFacultatif,
  liste, nombre, numeroTelephone, objet, rang, texte, texteFacultatif,
} from "./primitives.ts";

import { visuel } from "./visuel.ts";

export { DonneeInvalide };

function entree(valeur: unknown, chemin: string): Entree | undefined {
  if (valeur === null || valeur === undefined) return undefined;
  const brut = objet(valeur, chemin);
  const libre = booleen(brut["libre"]);
  if (libre) return { libre };
  if (brut["prix"] === null || brut["prix"] === undefined) return undefined;
  return { libre, prix: nombre(brut["prix"], `${chemin}.prix`) };
}

function soiree(valeur: unknown, chemin: string): Soiree {
  const brut = objet(valeur, chemin);
  let resultat: Soiree = {
    id: texte(brut["id"], `${chemin}.id`),
    nom: texte(brut["nom"], `${chemin}.nom`),
    date: date(brut["date"], `${chemin}.date`),
    ouverture: heure(brut["ouverture"], `${chemin}.ouverture`),
  };
  resultat = avec(resultat, "fermeture", heureFacultative(brut["fermeture"], `${chemin}.fermeture`));
  resultat = avec(resultat, "entree", entree(brut["entree"], `${chemin}.entree`));
  resultat = avec(resultat, "affiche", visuel(brut["affiche"], `${chemin}.affiche`, "affiche"));
  resultat = avec(resultat, "billetterie", lienFacultatif(brut["billetterie"], `${chemin}.billetterie`));
  resultat = avec(resultat, "description", texteFacultatif(brut["description"], `${chemin}.description`));
  return booleen(brut["aConfirmer"]) ? { ...resultat, aConfirmer: true } : resultat;
}

function frequence(valeur: unknown, chemin: string): Frequence {
  const brut = objet(valeur, chemin);
  const jourDeLaSemaine = jour(brut["jour"], `${chemin}.jour`);
  if (brut["type"] === "hebdomadaire") return { type: "hebdomadaire", jour: jourDeLaSemaine };
  if (brut["type"] === "mensuelle") return { type: "mensuelle", rang: rang(brut["rang"], `${chemin}.rang`), jour: jourDeLaSemaine };
  throw new DonneeInvalide(`${chemin}.type`, "« hebdomadaire » ou « mensuelle » est attendu");
}

function rendezVous(valeur: unknown, chemin: string): RendezVous {
  const brut = objet(valeur, chemin);
  let resultat: RendezVous = {
    id: texte(brut["id"], `${chemin}.id`),
    nom: texte(brut["nom"], `${chemin}.nom`),
    frequence: frequence(brut["frequence"], `${chemin}.frequence`),
    ouverture: heure(brut["ouverture"], `${chemin}.ouverture`),
  };
  resultat = avec(resultat, "fermeture", heureFacultative(brut["fermeture"], `${chemin}.fermeture`));
  resultat = avec(resultat, "entree", entree(brut["entree"], `${chemin}.entree`));
  resultat = avec(resultat, "lien", lienFacultatif(brut["lien"], `${chemin}.lien`));
  resultat = avec(resultat, "description", texteFacultatif(brut["description"], `${chemin}.description`));
  resultat = avec(resultat, "photo", visuel(brut["photo"], `${chemin}.photo`, "photo"));
  return booleen(brut["aConfirmer"]) ? { ...resultat, aConfirmer: true } : resultat;
}

function telephone(valeur: unknown, chemin: string): Telephone {
  const brut = objet(valeur, chemin);
  return avec({ numero: numeroTelephone(brut["numero"], `${chemin}.numero`) }, "libelle", texteFacultatif(brut["libelle"], `${chemin}.libelle`));
}

function horaire(valeur: unknown, chemin: string): Horaire {
  const brut = objet(valeur, chemin);
  return {
    jour: jour(brut["jour"], `${chemin}.jour`),
    ouverture: heure(brut["ouverture"], `${chemin}.ouverture`),
    fermeture: heure(brut["fermeture"], `${chemin}.fermeture`),
  };
}

function reglages(valeur: unknown, chemin: string): Reglages {
  const brut = objet(valeur, chemin);
  const adresse = objet(brut["adresse"], `${chemin}.adresse`);
  let resultat: Reglages = {
    adresse: {
      rue: texte(adresse["rue"], `${chemin}.adresse.rue`),
      npa: texte(adresse["npa"], `${chemin}.adresse.npa`),
      ville: texte(adresse["ville"], `${chemin}.adresse.ville`),
    },
    telephones: liste(brut["telephones"], `${chemin}.telephones`).map((t, i) => telephone(t, `${chemin}.telephones[${i}]`)),
    telephoneReservation: numeroTelephone(brut["telephoneReservation"], `${chemin}.telephoneReservation`),
    email: email(brut["email"], `${chemin}.email`),
    instagram: compteInstagram(brut["instagram"], `${chemin}.instagram`),
    horaires: liste(brut["horaires"], `${chemin}.horaires`).map((h, i) => horaire(h, `${chemin}.horaires[${i}]`)),
  };
  resultat = avec(resultat, "photoLieu", visuel(brut["photoLieu"], `${chemin}.photoLieu`, "photo"));
  return booleen(brut["horairesAConfirmer"]) ? { ...resultat, horairesAConfirmer: true } : resultat;
}

function archive(valeur: unknown, chemin: string): ArchiveAffiche {
  const brut = objet(valeur, chemin);
  const image = visuel(brut["affiche"], `${chemin}.affiche`, "affiche");
  if (image === undefined) throw new DonneeInvalide(`${chemin}.affiche`, "une affiche est obligatoire dans les archives");
  return { id: texte(brut["id"], `${chemin}.id`), nom: texte(brut["nom"], `${chemin}.nom`), date: date(brut["date"], `${chemin}.date`), affiche: image };
}

export function validerContenu(brut: unknown): ContenuClub {
  const racine = objet(brut, "contenu");
  return {
    reglages: reglages(racine["reglages"], "reglages"),
    soirees: liste(racine["soirees"], "soirees").map((s, i) => soiree(s, `soirees[${i}]`)),
    rendezVous: liste(racine["rendezVous"], "rendezVous").map((r, i) => rendezVous(r, `rendezVous[${i}]`)),
    archives: liste(racine["archives"], "archives").map((a, i) => archive(a, `archives[${i}]`)),
  };
}
