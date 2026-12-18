/* Le passage de l'accueil à la page des infos, et retour, sans recharger
   la page : la musique et le mur continuent (commun/vues.ts). L'adresse
   change comme pour une vraie page, et le bouton Retour du navigateur
   ramène à la vue d'avant. Le bouton NO NAME reste où il est ; sur un
   téléphone, il glisse en haut pendant que les infos apparaissent en
   fondu (infos.css). Sans mouvement (réglage du système), la vue change
   d'un coup. Le lien d'évitement mène aux infos et y pose le clavier. */

import { adresseDeLaVue, autreVue, OU_MENE_LE_NOM, TITRE_DE_LA_VUE, vueDeLAdresse, type Vue } from "../commun/vues.ts";
import { RACINE_DU_SITE } from "./racine.ts";

function vueAffichee(): Vue {
  return document.documentElement.dataset["vue"] === "infos" ? "infos" : "accueil";
}

/** Un clic simple sur un lien vers l'une des deux vues ; les clics avec une touche (nouvel onglet…) restent au navigateur. */
function lienVersUneVue(evenement: MouseEvent): { readonly lien: HTMLAnchorElement; readonly vue: Vue } | undefined {
  if (evenement.defaultPrevented || evenement.button !== 0) return undefined;
  if (evenement.metaKey || evenement.ctrlKey || evenement.shiftKey || evenement.altKey) return undefined;
  const lien = evenement.target instanceof Element ? evenement.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (lien === null || lien.origin !== location.origin || lien.target !== "") return undefined;
  const vue = vueDeLAdresse(lien.pathname, RACINE_DU_SITE);
  return vue === undefined ? undefined : { lien, vue };
}

/** `apres` : ce qui doit suivre chaque changement de vue, dans la même image (le calage des blocs, puis leur mélange : la première image de la transition le montre déjà). */
export function initVues(apres: (vue: Vue) => void): void {
  const racine = document.documentElement;
  const nom = document.querySelector<HTMLAnchorElement>("a.nom");
  const destination = nom?.querySelector<HTMLElement>(".nom__destination") ?? null;
  const contenu = document.getElementById("contenu");
  const annonce = document.getElementById("annonce-vue");
  const sansMouvement = window.matchMedia("(prefers-reduced-motion: reduce)");
  history.scrollRestoration = "manual";

  function appliquer(vue: Vue): void {
    racine.dataset["vue"] = vue;
    document.title = TITRE_DE_LA_VUE[vue];
    if (nom !== null) nom.href = adresseDeLaVue(autreVue(vue), RACINE_DU_SITE);
    if (destination !== null) destination.textContent = OU_MENE_LE_NOM[vue];
    if (annonce !== null) annonce.textContent = TITRE_DE_LA_VUE[vue];
    window.scrollTo(0, 0);
    /* Le clavier ne doit pas rester sur un bloc qui vient de disparaître. */
    if (vue === "accueil" && contenu?.contains(document.activeElement) === true && document.activeElement !== nom) nom?.focus();
    apres(vue);
  }

  function montrer(vue: Vue): void {
    if (vue === vueAffichee()) return;
    if (typeof document.startViewTransition !== "function" || sansMouvement.matches) {
      appliquer(vue);
      return;
    }
    document.startViewTransition(() => appliquer(vue)).updateCallbackDone.catch((erreur: unknown) => {
      /* La transition a échoué : la vue change quand même, d'un coup. */
      if (vueAffichee() !== vue) appliquer(vue);
      reportError(erreur);
    });
  }

  document.addEventListener("click", (evenement) => {
    const cible = lienVersUneVue(evenement);
    if (cible === undefined) return;
    evenement.preventDefault();
    if (cible.vue !== vueAffichee()) history.pushState(null, "", adresseDeLaVue(cible.vue, RACINE_DU_SITE));
    montrer(cible.vue);
    if (cible.lien.hash === "#contenu") contenu?.focus({ preventScroll: true });
  });
  window.addEventListener("popstate", () => montrer(vueDeLAdresse(location.pathname, RACINE_DU_SITE) ?? "accueil"));
}
