/* Les signes de la machine à écrire sur les liens texte du site, au
   survol de la souris (demande d'Anaïs du 14.12.2026 : l'effet du bouton
   NO NAME « à tous les boutons texte du site, les numéros de téléphone, la
   maps etc. »). Tant que la souris est sur un lien, ses lettres reçoivent
   zéro, une ou deux frappes (melange/tirage.ts) dans les teintes du mur,
   qui changent toutes les 110 ms ; elles partent avec la souris. Le texte
   du lien n'est jamais touché : les signes sont dans une couche à part,
   posée sur la page, muette pour les lecteurs d'écran, qui laisse passer
   les clics. Quand le système demande de réduire les animations, les
   signes paraissent mais ne changent pas. */

import { TEINTES } from "./lumieres/teintes.ts";
import { mesurerLesLettres, type Lettre } from "./melange/lettres.ts";
import { tirerLesFrappes } from "./melange/tirage.ts";

const RYTHME = 110;
/** Tous les liens texte, sauf le bouton NO NAME, qui a ses propres signes (nom-signes.ts). */
const LIENS = "a:not(.nom)";

export function initSignesDesLiens(): void {
  const sansMouvement = window.matchMedia("(prefers-reduced-motion: reduce)");
  const couche = document.createElement("div");
  couche.className = "signes-des-liens";
  couche.setAttribute("aria-hidden", "true");
  document.body.append(couche);
  let minuterie = 0;
  let lien: HTMLElement | null = null;
  let lettres: Lettre[] = [];
  let gauche = 0;
  let haut = 0;

  function frapper(): void {
    const frappes = tirerLesFrappes(lettres.map(({ caractere }) => ({ caractere, gardable: false })), Math.random);
    couche.replaceChildren(...frappes.flatMap((frappe) => {
      const lettre = lettres[frappe.lettre];
      if (lettre === undefined) return [];
      const signe = document.createElement("span");
      signe.className = `signe teinte-${TEINTES[frappe.teinte]?.classe ?? 0}`;
      signe.style.left = `${(gauche + lettre.x + frappe.dx * lettre.taille).toFixed(1)}px`;
      signe.style.top = `${(haut + lettre.y + frappe.dy * lettre.taille).toFixed(1)}px`;
      signe.style.fontSize = `${lettre.taille}px`;
      signe.textContent = frappe.signe;
      return [signe];
    }));
  }

  function arreter(): void {
    window.clearInterval(minuterie);
    minuterie = 0;
    lien = null;
    couche.replaceChildren();
  }

  document.addEventListener("pointerover", (evenement) => {
    if (evenement.pointerType !== "mouse" || !(evenement.target instanceof Element)) return;
    const vise = evenement.target.closest<HTMLElement>(LIENS);
    if (vise === lien) return;
    arreter();
    if (vise === null) return;
    lien = vise;
    const cadre = vise.getBoundingClientRect();
    gauche = cadre.left + window.scrollX;
    haut = cadre.top + window.scrollY;
    lettres = mesurerLesLettres(vise);
    frapper();
    if (!sansMouvement.matches) minuterie = window.setInterval(frapper, RYTHME);
  });
  document.documentElement.addEventListener("pointerleave", arreter);
}
