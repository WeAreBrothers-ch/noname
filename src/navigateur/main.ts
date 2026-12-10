/* Point d'entrée du navigateur. Chaque module est indépendant : si l'un
   échoue, l'erreur est signalée et les autres continuent. Les carrés se
   calent sur le mur à chaque changement de vue ; le bouton NO NAME envoie
   ses vagues dans le mur ; la musique prévient le mur quand elle attend
   (le cœur bat), quand elle part (il explose) et quand elle s'arrête ;
   sans mur, elle n'attend aucun cœur. */

import { initCarres, type Carres } from "./carres.ts";
import { initFraicheur } from "./fraicheur.ts";
import { demarrerMur, type MurAllume } from "./lumieres/mur.ts";
import { initSon } from "./musique/son.ts";
import { initNom } from "./nom.ts";
import { initVues } from "./vues.ts";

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
  const mur = document.querySelector<HTMLElement>(".grand-mur");
  if (mur === null) return null;
  /* Le bouton Son et la grille des cases prennent la teinte du mur, comme le bouton NO NAME. */
  const autres = [".son", ".carres"].map((selecteur) => document.querySelector<HTMLElement>(selecteur)).filter((element) => element !== null);
  const allume = demarrerMur(mur, { nom: document.querySelector<HTMLElement>(".nom"), autres });
  /* Sans toile, le mur en CSS s'allume tout de suite. */
  if (allume === null) document.documentElement.classList.remove("mur-a-allumer");
  return allume;
}

let carres: Carres | null = null;
let mur: MurAllume | null = null;
const recaler = (): void => carres?.recaler();

lancer("calage des carrés", () => {
  carres = initCarres();
});
lancer("vues", () => initVues(recaler));
lancer("mur de lumières", () => {
  mur = initMur();
});
lancer("bouton NO NAME", () => initNom((x, y) => mur?.envoyer(x, y)));
lancer("musique", () =>
  initSon({
    suivre: (cadence) => mur?.suivre(cadence),
    appeler: (appel) => mur?.appeler(appel),
    attenteDuCoeur: () => mur?.attenteDuCoeur() ?? 0,
  }),
);
lancer("fraîcheur du programme", () => initFraicheur(new Date(), recaler));
