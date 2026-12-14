/* Les signes de la machine à écrire sur les lettres du bouton NO NAME,
   au survol seulement (demande d'Anaïs du 14.12.2026 : l'effet des
   signes des infos, mais « uniquement au bouton, que si c'est hover »).
   Tant que la souris est dessus, chaque lettre reçoit zéro, une ou deux
   frappes (melange/tirage.ts), dans les teintes du mur, et elles changent
   toutes les 110 ms ; quand la souris part, elles disparaissent. Quand le
   système demande de réduire les animations, les signes paraissent mais
   ne changent pas. Les signes sont dans le dessin, muets pour les lecteurs
   d'écran ; le nom lisible reste celui du lien. */

import { TEINTES } from "./lumieres/teintes.ts";
import { tirerLesFrappes } from "./melange/tirage.ts";

const SVG = "http://www.w3.org/2000/svg";
/** Une nouvelle frappe toutes les 110 ms : vif, sans jamais clignoter sur tout l'écran (le bouton est petit). */
const RYTHME = 110;

interface LettreDuNom {
  readonly caractere: string;
  readonly x: number;
  readonly y: number;
  readonly taille: number;
}

function mesurer(texte: SVGTextElement): LettreDuNom[] {
  const contenu = texte.textContent ?? "";
  const lettres: LettreDuNom[] = [];
  for (let rang = 0; rang < texte.getNumberOfChars(); rang++) {
    const cadre = texte.getExtentOfChar(rang);
    lettres.push({ caractere: contenu[rang] ?? " ", x: cadre.x + cadre.width / 2, y: cadre.y + cadre.height / 2, taille: cadre.height });
  }
  return lettres;
}

export function initSignesDuNom(): void {
  const nom = document.querySelector<HTMLElement>("a.nom");
  const texte = nom?.querySelector<SVGTextElement>(".nom__texte");
  const dessin = nom?.querySelector<SVGSVGElement>(".nom__dessin");
  if (nom == null || texte == null || dessin == null) return;
  const sansMouvement = window.matchMedia("(prefers-reduced-motion: reduce)");
  const couche = document.createElementNS(SVG, "g");
  couche.setAttribute("class", "nom__signes");
  dessin.append(couche);
  let minuterie = 0;
  let lettres: LettreDuNom[] = [];

  function frapper(): void {
    const frappes = tirerLesFrappes(lettres.map(({ caractere }) => ({ caractere, gardable: false })), Math.random);
    couche.replaceChildren(...frappes.flatMap((frappe) => {
      const lettre = lettres[frappe.lettre];
      if (lettre === undefined) return [];
      const signe = document.createElementNS(SVG, "text");
      signe.setAttribute("class", `nom__signe teinte-${TEINTES[frappe.teinte]?.classe ?? 0}`);
      signe.setAttribute("x", (lettre.x + frappe.dx * lettre.taille).toFixed(1));
      signe.setAttribute("y", (lettre.y + frappe.dy * lettre.taille).toFixed(1));
      signe.textContent = frappe.signe;
      return [signe];
    }));
  }

  function arreter(): void {
    window.clearInterval(minuterie);
    minuterie = 0;
    couche.replaceChildren();
  }

  nom.addEventListener("pointerenter", (evenement) => {
    if (evenement.pointerType !== "mouse") return;
    arreter();
    lettres = mesurer(texte);
    frapper();
    if (!sansMouvement.matches) minuterie = window.setInterval(frapper, RYTHME);
  });
  nom.addEventListener("pointerleave", arreter);
}
