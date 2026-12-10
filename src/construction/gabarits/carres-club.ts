/* Les cases de ce qu'il faut pour venir au club : réserver, Instagram,
   les jours d'ouverture, l'adresse et son plan, les téléphones et l'e-mail.
   Une case qui mène quelque part y mène tout entière (carre.css). Les
   largeurs, pensées pour une zone de onze boules, vont par deux : cinq et
   six, côte à côte (rangement.ts). Réserver et Instagram, deux petites
   cases l'une sur l'autre, se posent à côté de la prochaine nuit. */

import { nomJour, plageHoraire } from "../../commun/dates.ts";
import { majusculeInitiale } from "../../commun/typo-fr.ts";
import type { Horaire, Reglages } from "../../commun/types.ts";
import type { Carre, Morceau } from "./carre.ts";
import { echapper, lienTelephone, texteClub } from "./outils.ts";

export function carreReserver(reglages: Reglages): Carre {
  const numero = reglages.telephoneReservation;
  return {
    genre: "texte",
    lien: true,
    largeur: 5,
    hauteur: 2,
    titre: "Réserver",
    corps: `<p class="carre__moyen"><a class="carre__lien" href="${lienTelephone(numero)}">${echapper(numero)}</a></p>`,
  };
}

export function carreInstagram(reglages: Reglages): Carre {
  const compte = reglages.instagram;
  return {
    genre: "texte",
    lien: true,
    largeur: 5,
    hauteur: 2,
    titre: "Instagram",
    corps: `<p class="carre__moyen"><a class="carre__lien" href="https://www.instagram.com/${encodeURIComponent(compte)}/">@${echapper(compte)}</a></p>`,
  };
}

/** Les jours qui ont les mêmes heures, ensemble : « Vendredi, samedi 22h–05h », les heures d'un bloc. */
function joursEtHeures(horaires: readonly Horaire[]): string[] {
  const groupes: Horaire[][] = [];
  for (const h of [...horaires].sort((a, b) => a.jour - b.jour)) {
    const dernier = groupes.at(-1);
    const memeHeures = dernier?.[0]?.ouverture === h.ouverture && dernier[0].fermeture === h.fermeture;
    if (dernier !== undefined && memeHeures) dernier.push(h);
    else groupes.push([h]);
  }
  return groupes.map((groupe) => {
    const jours = majusculeInitiale(groupe.map((h) => nomJour(h.jour)).join(", "));
    const premier = groupe[0];
    const heures = premier === undefined ? "" : ` <span class="carre__heures">${texteClub(plageHoraire(premier.ouverture, premier.fermeture))}</span>`;
    return `${texteClub(jours)}${heures}`;
  });
}

export function carreOuvert(reglages: Reglages): Carre | undefined {
  if (reglages.horaires.length === 0) return undefined;
  const lignes = joursEtHeures(reglages.horaires).map((ligne) => `<li>${ligne}</li>`).join("");
  const note = reglages.horairesAConfirmer === true ? `<p class="carre__note">${texteClub("Horaires à confirmer avec le club.")}</p>` : "";
  return { genre: "texte", largeur: 6, hauteur: 2, titre: "Ouvert", corps: `<ul class="carre__petit carre__liste">${lignes}</ul>${note}` };
}

function lienCarte(reglages: Reglages): string {
  const { rue, npa, ville } = reglages.adresse;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rue}, ${npa} ${ville}`)}`;
}

/** L'adresse, qui ouvre le plan ; puis la photo du lieu, si le club en a mis une. */
export function carresVenir(reglages: Reglages): Morceau[] {
  const { rue, npa, ville } = reglages.adresse;
  const venir: Carre = {
    genre: "texte",
    lien: true,
    largeur: 6,
    hauteur: 2,
    titre: "Venir",
    corps: `<p><a class="carre__lien" href="${echapper(lienCarte(reglages))}"><span class="carre__moyen">${echapper(rue)}</span>
    <span class="carre__petit">${echapper(`${npa} ${ville}`)}</span><span class="carre__petit">Voir le plan</span></a></p>`,
  };
  if (reglages.photoLieu === undefined) return [venir];
  return [venir, { genre: "image", visuel: reglages.photoLieu, legende: texteClub(`Le No Name, ${rue}`) }];
}

/** Les téléphones du club, sauf celui des réservations, qui a son carré. */
export function carreAppeler(reglages: Reglages): Carre | undefined {
  const autres = reglages.telephones.filter((t) => t.numero !== reglages.telephoneReservation);
  if (autres.length === 0) return undefined;
  const lignes = autres.map((t) => {
    const quand = t.libelle === undefined ? "" : `<span class="carre__precision">${texteClub(t.libelle)}</span>`;
    return `<li><a href="${lienTelephone(t.numero)}">${echapper(t.numero)}</a>${quand}</li>`;
  }).join("");
  return { genre: "texte", largeur: 5, hauteur: 2, titre: "Appeler", corps: `<ul class="carre__petit carre__liste">${lignes}</ul>` };
}

/** Une adresse e-mail trop longue pour sa ligne passe à la ligne avant son « @ », jamais au milieu d'un mot. */
function adresseCoupable(email: string): string {
  return echapper(email).replace("@", "<wbr>@");
}

export function carreEcrire(reglages: Reglages): Carre {
  return {
    genre: "texte",
    lien: true,
    largeur: 6,
    hauteur: 2,
    titre: "Écrire",
    corps: `<p class="carre__petit"><a class="carre__lien" href="mailto:${echapper(reglages.email)}">${adresseCoupable(reglages.email)}</a></p>`,
  };
}
