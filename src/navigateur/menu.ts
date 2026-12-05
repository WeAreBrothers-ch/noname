/* Le bouton Menu de la barre. Dans la page livrée, c'est un lien vers le
   pied de page (qui liste les rubriques) : sans script, il y mène. Ici, il
   devient un vrai bouton qui pousse la page de côté et découvre le menu
   écrit dans le mur (lumieres/coulisse.ts). Un clic hors des mots, un mot
   choisi ou la touche Échap referment. Pendant que le menu est ouvert, la
   page ne prend plus le clavier (inert), et inversement. */

import { preparerCoulisse, type Menu } from "./lumieres/coulisse.ts";

const CLASSE_OUVERT = "menu-ouvert";

/** Le lien Menu devient un bouton, avec le même contenu et les mêmes classes. */
function enBouton(lien: HTMLAnchorElement, coulisse: HTMLElement): HTMLButtonElement {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = lien.className;
  bouton.append(...lien.childNodes);
  bouton.setAttribute("aria-expanded", "false");
  bouton.setAttribute("aria-controls", coulisse.id);
  lien.replaceWith(bouton);
  return bouton;
}

function basculer(ouvrir: boolean, bouton: HTMLButtonElement, feuille: HTMLElement, coulisse: HTMLElement, menu: Menu): void {
  document.documentElement.classList.toggle(CLASSE_OUVERT, ouvrir);
  bouton.setAttribute("aria-expanded", String(ouvrir));
  feuille.inert = ouvrir;
  coulisse.inert = !ouvrir;
  if (ouvrir) {
    menu.ouvrir();
    coulisse.querySelector<HTMLElement>(".coulisse__lien")?.focus({ preventScroll: true });
    return;
  }
  menu.fermer();
  bouton.focus({ preventScroll: true });
}

export function initMenu(): void {
  const lien = document.querySelector<HTMLAnchorElement>("a.barre__menu");
  const feuille = document.querySelector<HTMLElement>(".feuille");
  const coulisse = document.getElementById("coulisse");
  if (lien === null || feuille === null || coulisse === null) return;

  const menu = preparerCoulisse(coulisse);
  const bouton = enBouton(lien, coulisse);
  const estOuvert = (): boolean => document.documentElement.classList.contains(CLASSE_OUVERT);
  const fermer = (): void => basculer(false, bouton, feuille, coulisse, menu);

  bouton.addEventListener("click", () => basculer(!estOuvert(), bouton, feuille, coulisse, menu));
  /* La page entière est inerte quand le menu est ouvert : un clic dessus (ou ailleurs hors des mots) referme. */
  document.addEventListener("click", (evenement) => {
    if (!estOuvert()) return;
    if (evenement.target instanceof Element && evenement.target.closest(".coulisse__menu") !== null) return;
    fermer();
  }, true);
  document.addEventListener("keydown", (evenement) => {
    if (evenement.key === "Escape" && estOuvert()) fermer();
  });
  coulisse.querySelectorAll(".coulisse__lien").forEach((mot) => mot.addEventListener("click", fermer));
}
