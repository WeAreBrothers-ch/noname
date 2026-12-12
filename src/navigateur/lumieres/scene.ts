/* Ce que le grand mur montre : le cœur tant que la musique l'attend
   (coeur.ts), puis le spectacle (spectacle.ts). Pendant que le cœur tient
   le mur, un toucher ne repeint rien (le premier lance la musique,
   musique/son.ts), et quand le son part, le spectacle prend aussitôt sa
   cadence, sans anneau : l'explosion du cœur en tient lieu. Le bouton NO
   NAME ne bat pas tant que le cœur tient le mur. */

import { creerCoeur } from "./coeur.ts";
import { TEINTE_COEUR } from "./coeur-lumiere.ts";
import { creerSpectacle } from "./spectacle.ts";
import type { AppelMusique, Spectacle } from "./types.ts";

export interface Scene extends Spectacle {
  /** Où en est la musique au départ : le cœur bat, se gonfle, explose ou s'éteint. */
  appeler(appel: AppelMusique, maintenant: number): void;
  /** Le temps (ms) que le cœur doit encore battre avant que la musique parte d'elle-même ; 0 sans cœur. */
  attenteDuCoeur(maintenant: number): number;
}

export function creerScene(baseDepart: number, sansMouvementDepart: boolean): Scene {
  const spectacle = creerSpectacle(baseDepart, sansMouvementDepart);
  const coeur = creerCoeur(() => spectacle.immobile());
  let occupe = false;

  return {
    commencer(maintenant, grille) {
      spectacle.commencer(maintenant, grille);
      coeur.commencer(maintenant, grille);
    },
    immobile: () => spectacle.immobile(),
    regler: (reduit) => spectacle.regler(reduit),
    avancer(maintenant, grille) {
      spectacle.avancer(maintenant, grille);
      occupe = coeur.avancer(maintenant, grille);
    },
    toucher: (x, y, maintenant) => !occupe && spectacle.toucher(x, y, maintenant),
    suivre(cadence, maintenant) {
      coeur.suivre(cadence);
      spectacle.suivre(cadence, maintenant, coeur.tient());
    },
    teinte: (maintenant) => (occupe ? TEINTE_COEUR : spectacle.teinte(maintenant)),
    pouls: (maintenant) => (occupe ? 0 : spectacle.pouls(maintenant)),
    battement: (maintenant) => spectacle.battement(maintenant),
    viser(source) {
      coeur.viser(source);
      spectacle.viser(source);
    },
    etat(boule, maintenant, sortie, grille) {
      if (occupe) coeur.etat(boule, maintenant, sortie);
      else spectacle.etat(boule, maintenant, sortie, grille);
    },
    appeler(appel, maintenant) {
      coeur.appeler(appel, maintenant);
      occupe = coeur.tient();
    },
    attenteDuCoeur: (maintenant) => coeur.attente(maintenant),
  };
}
