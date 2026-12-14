/* Les mots qui se changent au survol (demande d'Anaïs du 14.12.2026 :
   « que le hover soit plutôt des lettres qui changent, comme si le mot se
   changeait, avec des lettres random et des signes du clavier, et que ça
   prenne les mêmes couleurs que les boules »). Quand la souris arrive sur
   un lien texte ou sur le bouton NO NAME, chaque lettre devient une lettre
   ou un signe tiré au hasard, dans une couleur des boules, plusieurs fois
   de suite, puis retrouve sa vraie lettre, de gauche à droite, en un peu
   plus d'une seconde. Dans un lien, chaque lettre garde sa largeur :
   le texte autour ne bouge pas. Le nom du lien reste lisible pour les
   lecteurs d'écran (aria-label le temps de l'effet), et rien ne se passe
   quand le système demande de réduire les animations. Toutes les 6 s, un
   lien visible à l'écran se change tout seul, au hasard. */

import { TEINTES } from "./lumieres/teintes.ts";

const CARACTERES = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?#*/%&@+=<>«»$§";
/** Une nouvelle frappe toutes les 90 ms (ralenti le 14.12.2026). */
const RYTHME = 90;
/** La première lettre se pose après 320 ms, la dernière vers 1,2 s. */
const DEBUT = 320;
const ETALEMENT = 850;
const LIENS = "a:not(.nom)";

function auHasard<T>(liste: readonly T[]): T | undefined {
  return liste[Math.floor(Math.random() * liste.length)];
}

function signeAuHasard(): string {
  return CARACTERES.charAt(Math.floor(Math.random() * CARACTERES.length));
}

function teinteAuHasard(): string {
  return `teinte-${auHasard(TEINTES)?.classe ?? 3}`;
}

/** L'instant où la lettre de rang `rang` sur `nombre` retrouve sa forme, en ms. */
function instantDeRetour(rang: number, nombre: number): number {
  return DEBUT + (ETALEMENT * rang) / Math.max(1, nombre - 1) + Math.random() * 60;
}

interface LettreBrouillee {
  readonly element: HTMLSpanElement;
  readonly vraie: string;
  readonly retour: number;
}

/** Remplace les lettres d'un lien par des cases de même largeur ; rend de quoi remettre le texte d'origine. */
function decouper(lien: HTMLElement): { lettres: LettreBrouillee[]; remettre: () => void } {
  const textes: Text[] = [];
  const parcours = document.createTreeWalker(lien, NodeFilter.SHOW_TEXT);
  for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
    if (noeud instanceof Text && noeud.data.trim() !== "" && noeud.parentElement?.closest(".visuellement-cache") == null) textes.push(noeud);
  }
  const plage = document.createRange();
  const mesures = textes.map((noeud) => Array.from(noeud.data, (_, rang) => {
    plage.setStart(noeud, rang);
    plage.setEnd(noeud, rang + 1);
    return plage.getBoundingClientRect().width;
  }));
  const total = mesures.reduce((somme, largeurs) => somme + largeurs.length, 0);
  const lettres: LettreBrouillee[] = [];
  const remplacants = textes.map((noeud, n) => {
    const morceau = document.createElement("span");
    morceau.className = "brouille";
    Array.from(noeud.data).forEach((caractere, rang) => {
      if (/\s/.test(caractere)) {
        morceau.append(caractere);
        return;
      }
      const element = document.createElement("span");
      element.className = "brouille__lettre";
      element.style.width = `${mesures[n]?.[rang] ?? 0}px`;
      element.textContent = caractere;
      morceau.append(element);
      lettres.push({ element, vraie: caractere, retour: instantDeRetour(lettres.length, total) });
    });
    noeud.replaceWith(morceau);
    return [morceau, noeud] as const;
  });
  return {
    lettres,
    remettre: () => remplacants.forEach(([morceau, noeud]) => morceau.replaceWith(noeud)),
  };
}

function brouillerLeLien(lien: HTMLElement, fin: () => void): void {
  const etiquetteAjoutee = !lien.hasAttribute("aria-label");
  if (etiquetteAjoutee) lien.setAttribute("aria-label", (lien.textContent ?? "").replace(/\s+/g, " ").trim());
  const { lettres, remettre } = decouper(lien);
  const depart = performance.now();
  const frapper = (): void => {
    const ecoule = performance.now() - depart;
    for (const lettre of lettres) {
      const posee = ecoule >= lettre.retour;
      lettre.element.textContent = posee ? lettre.vraie : signeAuHasard();
      lettre.element.className = posee ? "brouille__lettre" : `brouille__lettre ${teinteAuHasard()}`;
    }
    if (lettres.every((lettre) => ecoule >= lettre.retour)) {
      window.clearInterval(minuterie);
      remettre();
      if (etiquetteAjoutee) lien.removeAttribute("aria-label");
      fin();
    }
  };
  const minuterie = window.setInterval(frapper, RYTHME);
  frapper();
}

/** Le bouton NO NAME : son texte est dans le dessin (SVG), les couleurs y viennent du filtre irisé. */
function brouillerLeNom(texte: SVGTextElement, fin: () => void): void {
  const vrai = texte.textContent ?? "";
  const retours = Array.from(vrai, (_, rang) => instantDeRetour(rang, vrai.length));
  const depart = performance.now();
  const frapper = (): void => {
    const ecoule = performance.now() - depart;
    texte.textContent = Array.from(vrai, (caractere, rang) =>
      /\s/.test(caractere) || ecoule >= (retours[rang] ?? 0) ? caractere : signeAuHasard().toUpperCase()).join("");
    if (retours.every((retour) => ecoule >= retour)) {
      window.clearInterval(minuterie);
      texte.textContent = vrai;
      fin();
    }
  };
  const minuterie = window.setInterval(frapper, RYTHME);
  frapper();
}

/** Toutes les 6 s, un lien ou le bouton visible à l'écran se change tout seul, pour attirer l'œil (demande d'Anaïs du 14.12.2026). */
const APPEL = 6000;

function visible(element: Element): boolean {
  const cadre = element.getBoundingClientRect();
  return cadre.width > 0 && cadre.bottom > 0 && cadre.top < window.innerHeight && cadre.right > 0 && cadre.left < window.innerWidth;
}

export function initBrouillage(): void {
  const sansMouvement = window.matchMedia("(prefers-reduced-motion: reduce)");
  const enCours = new WeakSet<Element>();

  function brouiller(cible: HTMLElement): void {
    if (enCours.has(cible)) return;
    enCours.add(cible);
    const finir = (): void => {
      enCours.delete(cible);
    };
    if (cible.matches("a.nom")) {
      const texte = cible.querySelector<SVGTextElement>(".nom__texte");
      if (texte === null) finir();
      else brouillerLeNom(texte, finir);
    } else {
      brouillerLeLien(cible, finir);
    }
  }

  document.addEventListener("pointerover", (evenement) => {
    if (evenement.pointerType !== "mouse" || sansMouvement.matches || !(evenement.target instanceof Element)) return;
    /* Seulement en arrivant sur l'élément, pas en passant d'une de ses lettres à l'autre. */
    const depuis = evenement.relatedTarget instanceof Node ? evenement.relatedTarget : null;
    const cible = evenement.target.closest<HTMLElement>("a.nom") ?? evenement.target.closest<HTMLElement>(LIENS);
    if (cible === null || (depuis !== null && cible.contains(depuis))) return;
    brouiller(cible);
  });

  window.setInterval(() => {
    if (sansMouvement.matches || document.hidden) return;
    const candidats = [...document.querySelectorAll<HTMLElement>(`a.nom, ${LIENS}`)].filter((element) => !enCours.has(element) && visible(element) && element.textContent?.trim() !== "");
    const choisi = auHasard(candidats);
    if (choisi !== undefined) brouiller(choisi);
  }, APPEL);
}
