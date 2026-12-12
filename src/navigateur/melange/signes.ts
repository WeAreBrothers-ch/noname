/* Les signes posés sur les lettres d'un bloc d'infos (navigateur/
   melange/) : une couche dans le bloc, muette pour les lecteurs d'écran,
   qui laisse passer les clics ; un caractère par frappe, sur sa lettre,
   dans la teinte vive de son rang (jetons.css). Ce qui les montre ou les
   cache est écrit dans signes.css : les traces restent, tous paraissent au
   survol et pendant le mélange du clic. Ici, on ne fait que les poser et
   les réécrire quand une trace change. */

import { TEINTES } from "../lumieres/teintes.ts";
import type { Lettre } from "./lettres.ts";
import type { Frappe } from "./tirage.ts";

const CLASSE_TEINTE = /^teinte-\d$/;

/** Le signe et la teinte d'une frappe, sur son caractère. */
export function ecrireLeSigne(element: HTMLElement, frappe: Frappe): void {
  element.textContent = frappe.signe;
  element.classList.remove(...[...element.classList].filter((nom) => CLASSE_TEINTE.test(nom)));
  element.classList.add(`teinte-${TEINTES[frappe.teinte]?.classe ?? 0}`);
}

function poserUnSigne(frappe: Frappe, lettre: Lettre): HTMLSpanElement {
  const signe = document.createElement("span");
  signe.className = frappe.reste ? "signe signe--reste" : "signe";
  signe.style.left = `${(lettre.x + frappe.dx * lettre.taille).toFixed(1)}px`;
  signe.style.top = `${(lettre.y + frappe.dy * lettre.taille).toFixed(1)}px`;
  signe.style.fontSize = `${lettre.taille}px`;
  signe.style.setProperty("--efface", `${Math.round(frappe.efface)}ms`);
  ecrireLeSigne(signe, frappe);
  return signe;
}

/** Retire les signes du bloc, s'il en a. */
export function retirerLesSignes(bloc: HTMLElement): void {
  bloc.querySelector(":scope > .signes")?.remove();
}

/**
 * Pose les signes des frappes sur les lettres mesurées, à la place des
 * anciens. Rend le caractère de chaque frappe, au même rang qu'elle
 * (aucun si sa lettre manque).
 */
export function poserLesSignes(bloc: HTMLElement, lettres: readonly Lettre[], frappes: readonly Frappe[]): (HTMLSpanElement | undefined)[] {
  retirerLesSignes(bloc);
  const couche = document.createElement("span");
  couche.className = "signes";
  couche.setAttribute("aria-hidden", "true");
  const signes = frappes.map((frappe) => {
    const lettre = lettres[frappe.lettre];
    return lettre === undefined ? undefined : poserUnSigne(frappe, lettre);
  });
  couche.append(...signes.filter((signe) => signe !== undefined));
  bloc.append(couche);
  return signes;
}
