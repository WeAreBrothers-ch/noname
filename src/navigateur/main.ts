/* Point d'entrée du navigateur. Chaque module est indépendant : si l'un
   échoue, l'erreur est signalée et les autres continuent. La musique
   prévient le mur quand elle attend le visiteur (le cœur bat), quand elle
   part (il explose) et quand elle s'arrête ; sans mur, elle joue seule. */

import { initFraicheur } from "./fraicheur.ts";
import { demarrerMur, type MurAllume } from "./lumieres/mur.ts";
import { initMenu } from "./menu.ts";
import { initSon } from "./musique/son.ts";

function signaler(nom: string, erreur: unknown): void {
  reportError(new Error(`${nom} : ${String(erreur)}`, { cause: erreur }));
}

function lancer(nom: string, tache: () => void | Promise<void>): void {
  try {
    Promise.resolve(tache()).catch((erreur: unknown) => signaler(nom, erreur));
  } catch (erreur) {
    signaler(nom, erreur);
  }
}

function initMur(): MurAllume | null {
  const mur = document.querySelector<HTMLElement>(".feuille .grand-mur");
  if (mur === null) return null;
  const allume = demarrerMur(mur, document.querySelector<HTMLElement>(".barre"));
  /* Sans toile, le mur en CSS s'allume tout de suite. */
  if (allume === null) document.documentElement.classList.remove("mur-a-allumer");
  return allume;
}

let mur: MurAllume | null = null;
lancer("mur de lumières", () => {
  mur = initMur();
});
lancer("menu", initMenu);
lancer("musique", () =>
  initSon({
    suivre: (cadence) => mur?.suivre(cadence),
    appeler: (appel) => mur?.appeler(appel),
  }),
);
lancer("fraîcheur du programme", () => initFraicheur(new Date()));
