/* Un seul site, d'un seul tenant (demande d'Anaïs du 14.12.2026 : « fluide,
   pas un site dans l'autre ») : l'accueil et les infos sont une seule page
   qui défile. Le bouton NO NAME descend en douceur jusqu'aux infos ; la
   page dit où l'on est (data-vue) selon ce qu'on regarde, et l'adresse
   suit, sans recharger ni créer d'étape dans l'historique : le mur pâlit
   derrière les infos et les infos arrivent brouillées (main.ts). Arriver
   par /infos/ pose la lecture directement sur les infos. Sans mouvement
   (réglage du système), la page saute au lieu de glisser. */

import { adresseDeLaVue, TITRE_DE_LA_VUE, type Vue } from "../commun/vues.ts";
import { RACINE_DU_SITE } from "./racine.ts";

/** Au-delà de cette part de l'écran défilée, on lit les infos. */
const SEUIL = 0.4;

export function initVues(apres: (vue: Vue) => void): void {
  const racine = document.documentElement;
  const nom = document.querySelector<HTMLAnchorElement>("a.nom");
  const debut = document.getElementById("les-infos");
  const sansMouvement = window.matchMedia("(prefers-reduced-motion: reduce)");
  let vue: Vue = racine.dataset["vue"] === "infos" ? "infos" : "accueil";
  let attente = 0;

  function poser(nouvelle: Vue): void {
    if (nouvelle === vue) return;
    vue = nouvelle;
    racine.dataset["vue"] = vue;
    document.title = TITRE_DE_LA_VUE[vue];
    const adresse = adresseDeLaVue(vue, RACINE_DU_SITE);
    if (location.pathname !== adresse) history.replaceState(null, "", adresse);
    apres(vue);
  }

  function lire(): void {
    attente = 0;
    poser(window.scrollY > window.innerHeight * SEUIL ? "infos" : "accueil");
  }

  function descendre(comportement: ScrollBehavior): void {
    debut?.scrollIntoView({ behavior: sansMouvement.matches ? "auto" : comportement, block: "start" });
  }

  history.scrollRestoration = "manual";
  nom?.addEventListener("click", (evenement) => {
    if (evenement.button !== 0 || evenement.metaKey || evenement.ctrlKey || evenement.shiftKey || evenement.altKey) return;
    evenement.preventDefault();
    descendre("smooth");
  });
  window.addEventListener("scroll", () => {
    if (attente === 0) attente = requestAnimationFrame(lire);
  }, { passive: true });

  if (vue === "infos") {
    descendre("auto");
    apres("infos");
  } else {
    apres("accueil");
  }
}
