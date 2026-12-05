/* Point d'entrée du navigateur. Chaque module est indépendant : si l'un
   échoue, l'erreur est signalée et les autres continuent. */

import { initFraicheur } from "./fraicheur.ts";
import { demarrerMur } from "./lumieres/mur.ts";
import { initMenu } from "./menu.ts";

function lancer(nom: string, tache: () => void | Promise<void>): void {
  try {
    Promise.resolve(tache()).catch((erreur: unknown) => reportError(new Error(`${nom} : ${String(erreur)}`, { cause: erreur })));
  } catch (erreur) {
    reportError(new Error(`${nom} : ${String(erreur)}`, { cause: erreur }));
  }
}

function initMur(): void {
  const mur = document.querySelector<HTMLElement>(".feuille .grand-mur");
  if (mur === null) return;
  /* Sans toile, le mur en CSS s'allume tout de suite. */
  if (!demarrerMur(mur, document.querySelector<HTMLElement>(".barre"))) document.documentElement.classList.remove("mur-a-allumer");
}

lancer("mur de lumières", initMur);
lancer("menu", initMenu);
lancer("fraîcheur du programme", () => initFraicheur(new Date()));
