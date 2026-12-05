/* Une ligne des rubriques sous le mur (R15, R16, choix d'Eliott du
   04.12.2026) : tout à une seule taille, le nom en points à gauche, deux
   colonnes d'infos, puis un signe. Trois sortes de lignes :
   - ouvrante : elle s'ouvre sur place, sur sa fiche, et s'allume alors dans
     une couleur du mur, comme au survol ;
   - lien : elle mène ailleurs (appeler, écrire, le plan) et s'allume au survol ;
   - fixe : elle n'a rien de plus à dire, elle ne réagit pas.
   Les couleurs qui s'allument sont les couleurs de fête du mur, sans orange
   ni jaune (demande d'Eliott du 04.12.2026), dans l'ordre du mur. */

import type { Visuel } from "../../commun/types.ts";
import { echapper, sourcesImage, texteClub } from "./outils.ts";

/** Les teintes du site (jetons.css) des couleurs de fête : bleu, rose, magenta, turquoise, rouge, vert. */
const TEINTES_DES_LIGNES = [3, 5, 4, 1, 6, 0] as const;

/** Largeur d'une image dans une fiche ouverte, en pixels. */
const LARGEUR_IMAGE = 640;

function classeTeinte(rang: number): string {
  return `teinte-${TEINTES_DES_LIGNES[rang % TEINTES_DES_LIGNES.length] ?? 3}`;
}

export interface Ligne {
  /** Le nom, en HTML déjà échappé. */
  readonly nom: string;
  /** Les deux colonnes d'infos, en HTML déjà échappé. */
  readonly colonnes: readonly [string, string];
  /** Attributs en plus sur la ligne (par exemple la fin de la nuit), avec leur espace devant. */
  readonly attributs?: string;
}

function tete({ nom, colonnes }: Ligne): string {
  return `<span class="ligne__nom">${nom}</span><span class="ligne__c ligne__c--1">${colonnes[0]}</span><span class="ligne__c ligne__c--2">${colonnes[1]}</span><span class="ligne__signe" aria-hidden="true"></span>`;
}

export function ligneOuvrante(ligne: Ligne, contenuFiche: string, rang: number): string {
  return `<li class="ligne ${classeTeinte(rang)}"${ligne.attributs ?? ""}><details>
  <summary class="ligne__tete">${tete(ligne)}</summary>
  <div class="ligne__fiche">${contenuFiche}</div>
</details></li>`;
}

export function ligneLien(ligne: Ligne, href: string, rang: number): string {
  return `<li class="ligne ligne--lien ${classeTeinte(rang)}"${ligne.attributs ?? ""}><a class="ligne__tete" href="${echapper(href)}">${tete(ligne)}</a></li>`;
}

export function ligneFixe(ligne: Ligne): string {
  return `<li class="ligne ligne--fixe"${ligne.attributs ?? ""}><div class="ligne__tete">${tete(ligne)}</div></li>`;
}

export interface Champ {
  readonly intitule: string;
  /** La valeur, en HTML déjà échappé. */
  readonly valeur: string;
}

export interface Fiche {
  readonly champs: readonly Champ[];
  readonly description?: string;
  readonly aConfirmer?: boolean;
  readonly image?: Visuel;
}

/** Une affiche s'ouvre en entier pour qu'on lise tout ce qui y est écrit ; une photo reste dans la fiche. */
function imageDeFiche(visuel: Visuel): string {
  const hauteur = Math.round((LARGEUR_IMAGE * visuel.hauteur) / visuel.largeur);
  const image = `<img ${sourcesImage(visuel.url, LARGEUR_IMAGE, 75)} width="${LARGEUR_IMAGE}" height="${hauteur}" loading="lazy" decoding="async" alt="${texteClub(visuel.texteAlternatif)}">`;
  const contenu = visuel.genre === "affiche" ? `<a href="${echapper(visuel.url)}">${image}</a>` : image;
  return `<figure class="fiche__image">${contenu}</figure>`;
}

/** La fiche d'une ligne ouverte : les infos en colonnes sous de petits intitulés, la description, puis l'image. */
export function fiche({ champs, description, aConfirmer = false, image }: Fiche): string {
  const colonnes = champs.map(({ intitule, valeur }) => `<div class="fiche__champ"><p class="fiche__intitule">${texteClub(intitule)}</p><p>${valeur}</p></div>`).join("");
  return [
    `<div class="fiche__champs">${colonnes}</div>`,
    description === undefined ? "" : `<p class="fiche__description">${texteClub(description)}</p>`,
    aConfirmer ? `<p class="fiche__mention">${texteClub("À confirmer avec le club")}</p>` : "",
    image === undefined ? "" : imageDeFiche(image),
  ].join("");
}

/** Une rubrique sous le mur : son intitulé dans la colonne de gauche, une note éventuelle, puis ses lignes. */
export function rubrique(id: string, intitule: string, contenu: string): string {
  return `<section id="${id}" class="sobre" aria-labelledby="titre-${id}">
  <h2 class="sobre__intitule" id="titre-${id}">${texteClub(intitule)}</h2>
  ${contenu}
</section>`;
}
