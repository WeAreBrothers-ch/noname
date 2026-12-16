/* Les infos sous l'accueil, dans la disposition de la version d'Anaïs du
   07.12.2026 (demande du 14.12.2026 : « comme la version verte, mais sans
   le style ; on garde le style actuel, et les bandes qui défilent de droite
   à gauche ») : une bande qui défile, puis les soirées à venir s'il y en a,
   une colonne chacune ; la bande « Nos rendez-vous » et une colonne par
   rendez-vous (titre, fréquence, horaires, lien), chacun sur sa carte
   rose arrondie au texte noir (demandes du 14.12.2026, sans les affiches), alignées d'une
   colonne à l'autre ; la bande « Infos pratiques » et trois rubriques, le
   titre à gauche, le texte à droite, séparées d'un filet ; enfin le pied
   de page sur une grille de six colonnes (liens, adresse, numéros et
   horaires). Le style est celui du site (rubriques.css). */

import { dateLongue, finDeNuit, heureClub, nomJour } from "../../commun/dates.ts";
import type { Frequence, Horaire, Reglages, RendezVous, Soiree, Telephone } from "../../commun/types.ts";
import { echapper, libelleEntree, lienCarte, lienTelephone, texteClub } from "./outils.ts";

/**
 * Une bande qui défile de droite à gauche. Le texte est répété deux fois à
 * l'identique : la piste glisse de la moitié de sa largeur, puis reprend,
 * sans à-coup. Les lecteurs d'écran lisent le titre caché, pas la bande.
 */
export function bande(texte: string, id: string): string {
  const morceau = Array.from({ length: 8 }, () => `<span>${echapper(texte)}</span>`).join("");
  return `<div class="bande" id="${id}">
  <h2 class="visuellement-cache">${echapper(texte)}</h2>
  <div class="bande__piste" aria-hidden="true"><div class="bande__morceau">${morceau}</div><div class="bande__morceau">${morceau}</div></div>
</div>`;
}

/** Les horaires détaillés de chaque rendez-vous (libellé, heure), par identifiant (version du 07.12.2026). */
const HORAIRES_RENDEZ_VOUS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "salsa": [["Cours de salsa cubaine", "20h30–21h30"], ["Salsa Night !", "21h30–00h00"]],
  "26-minutes": [["Enregistrement en live", "20h00"], ["Ouverture des portes", "19h00"]],
  "comedy-club": [["Spectacles", "20h00"]],
};

/** « 2E JEUDI DU MOIS », « TOUS LES VENDREDIS », « DERNIER VENDREDI DU MOIS ». */
export function frequenceAffichee(frequence: Frequence): string {
  const jour = nomJour(frequence.jour);
  const texte = frequence.type === "hebdomadaire" ? `tous les ${jour}s`
    : `${frequence.rang === "dernier" ? "dernier" : frequence.rang === 1 ? "1er" : `${frequence.rang}e`} ${jour} du mois`;
  return texte.toLocaleUpperCase("fr-CH");
}

/** « DERNIER VENDREDI » puis « DU MOIS » à la ligne (maquette d'Anaïs). */
function frequenceHtml(frequence: Frequence): string {
  const texte = echapper(frequenceAffichee(frequence));
  return frequence.type === "mensuelle" && frequence.rang === "dernier" ? texte.replace(" DU MOIS", "<br>DU MOIS") : texte;
}

function plage(ouverture: string, fermeture: string | undefined): string {
  return fermeture === undefined ? heureClub(ouverture) : `${heureClub(ouverture)}–${heureClub(fermeture)}`;
}

function horairesDuRendezVous(rdv: RendezVous): readonly (readonly [string, string])[] {
  return HORAIRES_RENDEZ_VOUS[rdv.id] ?? [["Horaires", plage(rdv.ouverture, rdv.fermeture)]];
}

/** Le nom du site sans ses points ; un <wbr> à leur place permet d'aller à la ligne proprement. */
function nomDuSite(adresse: string): string {
  return new URL(adresse).hostname.replace(/^www\./, "").split(".").map(echapper).join("<wbr>");
}

function lienRendezVous(rdv: RendezVous, reglages: Reglages): string {
  if (rdv.lien !== undefined) return `<a class="rdv__lien" href="${echapper(rdv.lien)}" aria-label="Site de ${echapper(rdv.nom)}">Site</a>`;
  return `<a class="rdv__lien" href="${lienTelephone(reglages.telephoneReservation)}" aria-label="Réserver par téléphone">Réserver</a>`;
}

function horaires(lignes: readonly (readonly [string, string])[]): string {
  return `<dl class="rdv__horaires">${lignes.map(([libelle, heure]) => `<dt>${texteClub(libelle)}</dt><dd>${echapper(heure)}</dd>`).join("")}</dl>`;
}

function colonneRendezVous(rdv: RendezVous, reglages: Reglages): string {
  return `<article class="rdv">
  <h3 class="rdv__titre">${texteClub(rdv.nom)}</h3>
  <p class="rdv__frequence">${frequenceHtml(rdv.frequence)}</p>
  ${horaires(horairesDuRendezVous(rdv))}
  ${lienRendezVous(rdv, reglages)}
</article>`;
}

/** Une soirée annoncée par le club, dans la même colonne qu'un rendez-vous : nom, date, heures et entrée, billetterie. */
function colonneSoiree(soiree: Soiree, reglages: Reglages): string {
  const lignes: (readonly [string, string])[] = [["Horaires", plage(soiree.ouverture, soiree.fermeture)]];
  const entree = libelleEntree(soiree.entree);
  if (entree !== undefined) lignes.push(["Entrée", entree.replace(/^entrée /, "")]);
  const lien = soiree.billetterie === undefined
    ? `<a class="rdv__lien" href="${lienTelephone(reglages.telephoneReservation)}" aria-label="Réserver par téléphone">Réserver</a>`
    : `<a class="rdv__lien" href="${echapper(soiree.billetterie)}" aria-label="Billets sur ${nomDuSite(soiree.billetterie).replaceAll("<wbr>", ".")}">Billets</a>`;
  /* Elle se cache d'elle-même à la fin de sa nuit (navigateur/fraicheur.ts), et le moteur de recherche la trouve à son adresse (#soiree-…). */
  const fin = finDeNuit(soiree.date, soiree.ouverture, soiree.fermeture).toISOString();
  return `<article class="rdv" id="soiree-${echapper(soiree.id)}" data-fin="${fin}">
  <h3 class="rdv__titre">${texteClub(soiree.nom)}</h3>
  <p class="rdv__frequence">${echapper(dateLongue(soiree.date).toLocaleUpperCase("fr-CH"))}</p>
  ${horaires(lignes)}
  ${lien}
</article>`;
}

function numero(n: string): string {
  return `<a href="${lienTelephone(n)}">${echapper(n)}</a>`;
}

/** Le numéro du soir (objets trouvés), sinon celui des réservations. */
function numeroDuSoir(reglages: Reglages): string {
  return reglages.telephones.find((t) => t.libelle === "le soir")?.numero ?? reglages.telephoneReservation;
}

function infosPratiques(reglages: Reglages): string {
  /* Chaque titre est donné ligne par ligne (« Réservation » / « de table »). */
  const rubriques: readonly (readonly [readonly string[], string])[] = [
    [["Objets trouvés"], `${texteClub("Pour les objets trouvés, veuillez nous contacter au")} ${numero(numeroDuSoir(reglages))} ${texteClub("en précisant au maximum la perte (type d’objets, date, description) afin de traiter au plus vite votre demande.")}`],
    [["Réservation", "de table"], `${texteClub("Pour une réservation de table ou privatisation, contactez le")} ${numero(reglages.telephoneReservation)} ${texteClub("pour obtenir une confirmation. Vous êtes seul(e) responsable de votre réservation.")}`],
    [["Âge et accès"], texteClub("Tous les événements du No Name sont accessibles uniquement aux personnes de + 21 ans. Des contrôles d’âge sont opérés à l’entrée. Merci de vous munir d’un document officiel (carte d’identité, passeport). Les documents imprimés ne sont pas acceptés.")],
  ];
  return `<div class="pratique">
${rubriques.map(([titre, texte]) => `<section class="pratique__ligne"><h3 class="pratique__titre">${titre.map(texteClub).join(" <br>")}</h3><p class="pratique__texte">${texte}</p></section>`).join("\n")}
</div>`;
}

/** Sous les cartes, en grand : une idée de soirée ? un mail au club (demande d'Anaïs du 16.12.2026). */
function appelAuxIdees(reglages: Reglages): string {
  const compte = reglages.instagram;
  return `<div class="rdv-idee"><p class="rdv-idee__phrase">${texteClub("Une idée pour une")} <br>${texteClub("future soirée ?")}</p><p class="rdv-idee__liens"><a class="rdv-idee__bouton" href="https://www.instagram.com/${encodeURIComponent(compte)}/" aria-label="Instagram : @${echapper(compte)}">Instagram</a><a class="rdv-idee__bouton" href="mailto:${echapper(reglages.email)}" aria-label="Mail : ${echapper(reglages.email)}">Mail</a></p></div>`;
}

export function gabaritRubriques(soirees: readonly Soiree[], rendezVous: readonly RendezVous[], reglages: Reglages): string {
  const blocSoirees = soirees.length === 0 ? "" : `${bande("Soirées", "soirees")}
<div class="rdv-grille">
${soirees.map((soiree) => colonneSoiree(soiree, reglages)).join("\n")}
</div>
`;
  return `${blocSoirees}${bande("Nos rendez-vous", "rendez-vous")}
<div class="rdv-grille">
${rendezVous.map((rdv) => colonneRendezVous(rdv, reglages)).join("\n")}
${appelAuxIdees(reglages)}
</div>
${bande("Infos pratiques", "infos-pratiques")}
${infosPratiques(reglages)}`;
}

/* ---- Le pied de page ---- */

const JOURS_PIED = ["LU", "MA", "ME", "JE", "VE", "SA", "DI"] as const;

/** Le nom de chaque ligne du pied de page, d'après le libellé du numéro dans les réglages. */
const NOMS_DES_NUMEROS: Readonly<Record<string, string>> = {
  "": "Questions",
  "le soir": "Soirées",
  "réservations": "Réservations",
};

function nomDuNumero(telephone: Telephone): string {
  const libelle = telephone.libelle ?? "";
  return NOMS_DES_NUMEROS[libelle] ?? libelle.charAt(0).toLocaleUpperCase("fr-CH") + libelle.slice(1);
}

function horairePied(horaire: Horaire | undefined): string {
  if (horaire === undefined) return "<span></span><span></span>";
  return `<span>${JOURS_PIED[horaire.jour - 1] ?? ""}</span><span>${heureClub(horaire.ouverture)}–${heureClub(horaire.fermeture)}</span>`;
}

/* Une ligne par numéro, en quatre colonnes alignées (libellé, numéro, jour, horaire). */
function tableauPied(reglages: Reglages): string {
  const lignes = Math.max(reglages.telephones.length, reglages.horaires.length);
  const rangees = Array.from({ length: lignes }, (_, n) => {
    const telephone = reglages.telephones[n];
    const tel = telephone === undefined ? "<span></span><span></span>"
      : `<span>${echapper(nomDuNumero(telephone))}</span><a href="${lienTelephone(telephone.numero)}">${echapper(telephone.numero)}</a>`;
    return `<li class="pied__ligne">${tel}${horairePied(reglages.horaires[n])}</li>`;
  });
  return `<ul class="pied__tableau">${rangees.join("")}</ul>`;
}

export function gabaritPied(reglages: Reglages): string {
  const { rue, npa, ville } = reglages.adresse;
  return `<footer class="pied">
  <div class="pied__haut">
    <nav class="pied__gauche" aria-label="Pied de page"><ul class="pied__nav">
      <li><a href="#infos-pratiques">Infos pratiques</a></li>
      <li><a href="#rendez-vous">Rendez-vous</a></li>
      <li><a href="https://www.instagram.com/${encodeURIComponent(reglages.instagram)}/">Instagram</a></li>
      <li><a href="mailto:${echapper(reglages.email)}">E-mail</a></li>
    </ul></nav>
    <p class="pied__adresse"><a href="${lienCarte(rue, npa, ville)}">${echapper(rue)}<br>${echapper(`${npa} ${ville}`)}</a></p>
    ${tableauPied(reglages)}
  </div>
  <div class="pied__bas"><span>${texteClub("Identité Anaïs Polo & Eliott Pina")}</span><span>2026</span></div>
</footer>`;
}
