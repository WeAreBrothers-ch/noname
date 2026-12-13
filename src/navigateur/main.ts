/* Point d'entrée du navigateur. Chaque module est indépendant : si l'un
   échoue, l'erreur est signalée et les autres continuent. Les blocs
   d'infos se calent sur le mur à chaque changement de vue, et arrivent
   mélangés sur la page des infos ; leurs traces changent sur les temps
   du mur ; le bouton NO NAME envoie
   ses vagues dans le mur ; la musique prévient le mur quand elle attend
   (le cœur bat), quand elle part (il explose) et quand elle s'arrête ;
   sans mur, elle n'attend aucun cœur. */

import { initFraicheur } from "./fraicheur.ts";
import { initMelange, type Melange } from "./melange/melange.ts";
import { demarrerMur, type MurAllume } from "./lumieres/mur.ts";
import { initSon } from "./musique/son.ts";
import { initNom } from "./nom.ts";
import type { Vue } from "../commun/vues.ts";
import { initTheme } from "./theme.ts";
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
  /* Le bouton Son et la page des infos prennent la teinte du mur, comme le bouton NO NAME. */
  const autres = [".son", ".infos"].map((selecteur) => document.querySelector<HTMLElement>(selecteur)).filter((element) => element !== null);
  const allume = demarrerMur(mur, { nom: document.querySelector<HTMLElement>(".nom"), autres, surLeTemps: () => melange?.temps() });
  /* Sans toile, le mur en CSS s'allume tout de suite. */
  if (allume === null) document.documentElement.classList.remove("mur-a-allumer");
  return allume;
}

let melange: Melange | null = null;
let mur: MurAllume | null = null;
/* Les infos suivent le texte de la page (arrivee.css) : quand il bouge, les signes se replacent sur les lettres. */
const recaler = (): void => melange?.placer();

/** Après chaque changement de vue, dans la même image : les blocs se calent, puis se mélangent s'ils arrivent. */
function apresLeChangement(vue: Vue): void {
  recaler();
  if (vue === "infos") melange?.jouer();
  else melange?.arreter();
}

lancer("signes à replacer", () => {
  let attente = 0;
  window.addEventListener("resize", () => {
    if (attente !== 0) return;
    attente = requestAnimationFrame(() => {
      attente = 0;
      recaler();
    });
  });
  document.fonts.ready.then(recaler).catch((erreur: unknown) => reportError(erreur));
});
lancer("signes des infos", () => {
  const page = document.querySelector<HTMLElement>(".infos");
  if (page === null) return;
  melange = initMelange(page);
  melange.placer();
});
lancer("vues", () => initVues(apresLeChangement));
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
lancer("pastille clair / sombre", initTheme);
lancer("fraîcheur du programme", () => initFraicheur(new Date(), recaler));
