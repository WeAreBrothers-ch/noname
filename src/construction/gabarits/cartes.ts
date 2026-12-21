/* Les cartes des soirées et des rendez-vous (demande d'Eliott du 16.12.2026 :
   « ces cartes ne vont pas, elles sont ennuyantes, et il faudra mettre une
   photo aussi qui accompagne les infos »). Une carte par ligne, la photo
   d'un côté, les infos de l'autre : le nom en très grand, la fréquence ou la
   date dessous ; en bas, la soirée dessinée comme une ligne du temps, au même trait que les
   horaires de l'accueil (arrivee.ts), et le bouton. Le style est dans
   cartes.css et cartes-bas.css. */

import { dateLongue, finDeNuit, heureClub, nomJour } from "../../commun/dates.ts";
import type { Frequence, Heure, Reglages, RendezVous, Soiree, Visuel } from "../../commun/types.ts";
import { baliseImage } from "./bloc.ts";
import { echapper, libelleEntree, lienTelephone, texteClub } from "./outils.ts";

/** Un moment de la soirée : son heure, et ce qui commence à cette heure-là (rien pour l'heure de fin). */
interface Moment {
  readonly heure: Heure;
  readonly libelle?: string;
}

/** Le déroulé détaillé de chaque rendez-vous, dans l'ordre de la soirée, par identifiant (horaires du site du club, chauderon18.ch). */
const DEROULES: Readonly<Record<string, readonly Moment[]>> = {
  "salsa": [{ heure: "20:30", libelle: "Cours de salsa cubaine" }, { heure: "21:30", libelle: "Salsa Night !" }, { heure: "00:00" }],
  "26-minutes": [{ heure: "19:00", libelle: "Ouverture des portes" }, { heure: "20:00", libelle: "Enregistrement en live" }],
  "comedy-club": [{ heure: "20:00", libelle: "Spectacles" }],
};

/** La largeur d'une photo sur un grand écran ; Sanity sert le double aux écrans fins. */
const LARGEUR_PHOTO = 1200;

/** « 2E JEUDI DU MOIS », « TOUS LES VENDREDIS », « DERNIER VENDREDI DU MOIS ». */
export function frequenceAffichee(frequence: Frequence): string {
  const jour = nomJour(frequence.jour);
  const texte = frequence.type === "hebdomadaire" ? `tous les ${jour}s`
    : `${frequence.rang === "dernier" ? "dernier" : frequence.rang === 1 ? "1er" : `${frequence.rang}e`} ${jour} du mois`;
  return texte.toLocaleUpperCase("fr-CH");
}

/** Sans détail connu : l'ouverture, puis la fermeture si elle est dite. */
function momentsParDefaut(ouverture: Heure, fermeture: Heure | undefined): readonly Moment[] {
  return [{ heure: ouverture, libelle: "Ouverture" }, ...(fermeture === undefined ? [] : [{ heure: fermeture }])];
}

function deroule(moments: readonly Moment[]): string {
  const etapes = moments.map(({ heure, libelle }) => {
    const texte = libelle === undefined ? `<span class="visuellement-cache">Fin</span>` : `<span class="deroule__libelle">${texteClub(libelle)}</span>`;
    return `<li class="deroule__moment"><time datetime="${echapper(heure)}">${heureClub(heure)}</time>${texte}</li>`;
  });
  return `<ol class="deroule">${etapes.join("")}</ol>`;
}

function visuel(image: Visuel, racine: string): string {
  return `<div class="carte__visuel${image.genre === "affiche" ? " carte__visuel--affiche" : ""}">${baliseImage(image, LARGEUR_PHOTO, racine)}</div>`;
}

const PHOTO_A_FOURNIR = `<div class="carte__visuel carte__visuel--attendu"><p>[Photo à fournir]</p></div>`;

function bouton(adresse: string, texte: string): string {
  return `<a class="carte__lien" href="${echapper(adresse)}">${echapper(texte)}</a>`;
}

function nomDuSite(adresse: string): string {
  return new URL(adresse).hostname.replace(/^www\./, "");
}

function boutonReserver(reglages: Reglages): string {
  return bouton(lienTelephone(reglages.telephoneReservation), `Réserver au ${reglages.telephoneReservation}`);
}

interface Carte {
  readonly attributs: string;
  readonly nom: string;
  readonly quand: string;
  /** La photo ou l'affiche, déjà en HTML ; vide s'il n'y en a pas. */
  readonly visuel: string;
  /** Ce qui s'ajoute sous la fréquence, déjà en HTML. */
  readonly detail: string;
  readonly moments: readonly Moment[];
  readonly lien: string;
}

function carte({ attributs, nom, quand, visuel: image, detail, moments, lien }: Carte): string {
  return `<article class="carte"${attributs}>
  ${image}
  <div class="carte__tete">
    <h3 class="carte__titre">${texteClub(nom)}</h3>
    <p class="carte__frequence">${echapper(quand)}</p>
    ${detail}
  </div>
  <div class="carte__bas">
    ${deroule(moments)}
    ${lien}
  </div>
</article>`;
}

/** `photoAttendue` : la photo est annoncée dans le contenu, mais son fichier n'est pas encore là (construction/photos.ts) ; `racine` : le chemin du site (outils.ts). */
export function carteRendezVous(rdv: RendezVous, reglages: Reglages, photoAttendue: boolean, racine = "/"): string {
  return carte({
    attributs: "",
    nom: rdv.nom,
    quand: frequenceAffichee(rdv.frequence),
    visuel: rdv.photo !== undefined ? visuel(rdv.photo, racine) : photoAttendue ? PHOTO_A_FOURNIR : "",
    detail: "",
    moments: DEROULES[rdv.id] ?? momentsParDefaut(rdv.ouverture, rdv.fermeture),
    lien: rdv.lien === undefined ? boutonReserver(reglages) : bouton(rdv.lien, nomDuSite(rdv.lien)),
  });
}

/**
 * Une soirée annoncée par le club. Elle se cache d'elle-même à la fin de sa
 * nuit (navigateur/fraicheur.ts), et le moteur de recherche la trouve à son
 * adresse (#soiree-…).
 */
export function carteSoiree(soiree: Soiree, reglages: Reglages, racine = "/"): string {
  const fin = finDeNuit(soiree.date, soiree.ouverture, soiree.fermeture).toISOString();
  const entree = libelleEntree(soiree.entree);
  return carte({
    attributs: ` id="soiree-${echapper(soiree.id)}" data-fin="${fin}"`,
    nom: soiree.nom,
    quand: dateLongue(soiree.date).toLocaleUpperCase("fr-CH"),
    visuel: soiree.affiche === undefined ? "" : visuel(soiree.affiche, racine),
    detail: entree === undefined ? "" : `<dl class="carte__entree"><dt>Entrée</dt><dd>${echapper(entree.replace(/^entrée /, ""))}</dd></dl>`,
    moments: momentsParDefaut(soiree.ouverture, soiree.fermeture),
    lien: soiree.billetterie === undefined ? boutonReserver(reglages) : bouton(soiree.billetterie, `Billets sur ${nomDuSite(soiree.billetterie)}`),
  });
}
