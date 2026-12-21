/* Petits outils partagés par les gabarits : échappement, texte typographié,
   prix, liens de téléphone, images. */

import { typographier } from "../../commun/typo-fr.ts";
import type { Entree } from "../../commun/types.ts";

const ENTITES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Le chemin du site dans son adresse, avec ses deux barres : « / » sur le
    domaine du club, « /noname/ » pour l'exemple publié sur GitHub Pages. Tous
    les fichiers du site sont liés depuis là. */
export function racineDuSite(url: string): string {
  return new URL(url).pathname;
}

/** Échappe un texte pour le HTML (contenu ou attribut). */
export function echapper(texte: string): string {
  return texte.replace(/[&<>"']/g, (signe) => ENTITES[signe] ?? signe);
}

/** Texte saisi par le club : typographie française, puis échappement. */
export function texteClub(texte: string): string {
  return echapper(typographier(texte));
}

/** « 15.– », « 12.50 », comme le club écrit ses prix. */
function prixClub(prix: number): string {
  return Number.isInteger(prix) ? `${prix}.–` : prix.toFixed(2);
}

export function libelleEntree(entree: Entree | undefined): string | undefined {
  if (entree === undefined) return undefined;
  if (entree.libre) return "entrée libre";
  return entree.prix === undefined ? undefined : `entrée ${prixClub(entree.prix)}`;
}

/** « 077 410 19 91 » → « tel:+41774101991 ». */
/** Le lien vers l'adresse sur une carte (Google Maps), déjà échappé pour un attribut. */
export function lienCarte(rue: string, npa: string, ville: string): string {
  return echapper(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`No Name, ${rue}, ${npa} ${ville}`)}`);
}

export function lienTelephone(numero: string): string {
  const chiffres = numero.replace(/[^\d+]/g, "");
  const international = chiffres.startsWith("+") ? chiffres : `+41${chiffres.replace(/^0/, "")}`;
  return `tel:${international}`;
}

/**
 * Les attributs src et srcset d'une image affichée à `largeur` pixels. Les
 * images de Sanity sont recadrées et compressées par son serveur d'images ;
 * une image du site est servie telle quelle, depuis la racine du site (`racine`,
 * racineDuSite), pour que les deux adresses (/ et /infos/) la trouvent.
 */
export function sourcesImage(url: string, largeur: number, qualite: number, racine = "/"): string {
  if (!estSurSanity(url)) return `src="${echapper(url.startsWith("https:") ? url : `${racine}${url}`)}"`;
  const taille = (l: number): string => `${url}?w=${l}&auto=format&q=${qualite}`;
  return `src="${echapper(taille(largeur))}" srcset="${echapper(`${taille(largeur)} 1x, ${taille(largeur * 2)} 2x`)}"`;
}

function estSurSanity(url: string): boolean {
  return url.startsWith("https://cdn.sanity.io/");
}
