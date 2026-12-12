/* Le cœur du mur, au début de la visite (demande d'Eliott du 07.12.2026 :
   « au début, un cœur qui explose et la musique commence »). Un cœur rose
   bat au milieu du mur sombre, boum-boum, avant toute musique. Quand le
   navigateur accepte de la lancer (au premier clic ou toucher, ou de
   lui-même après quelques battements, musique/son.ts), il se gonfle ; quand
   le son part, il explose (coeur-lumiere.ts). Le mur reste sombre un
   instant, puis repart sur un temps de la musique. Le cœur n'explose
   qu'une fois le mur allumé, jamais en retard (mur hors de l'écran), et ne
   revient plus de la visite. Si la musique renonce (coupée avant de
   partir, illisible), il s'éteint. Sans mouvement (réglage du système), il
   reste immobile et disparaît d'un coup quand la musique part. */

import { allumageDeLaBoule, finDeLAllumage } from "./allumage.ts";
import { DEHORS, formeDuCoeur, type FormeCoeur } from "./coeur-forme.ts";
import { battre, eclater, eteindre, gonfler, PERIODE_COEUR } from "./coeur-lumiere.ts";
import type { Source } from "./rayons.ts";
import type { AppelMusique, BouleMur, Cadence, GrilleMur, Sortie } from "./types.ts";

/** L'explosion dure au moins ce temps, puis le mur repart au temps suivant de la musique (secondes). */
export const DUREE_ECLAT_MIN = 1;
/** Sans rythme connu, l'explosion dure ce temps ; elle ne dure jamais plus que le maximum (secondes). */
const DUREE_ECLAT_LIBRE = 1.3;
const DUREE_ECLAT_MAX = 2;
/** Le cœur qui s'éteint sans musique (secondes). */
const DUREE_EXTINCTION = 0.5;
/** Les battements qu'on voit avant que la musique parte d'elle-même, quand le navigateur le permet. */
export const BATTEMENTS_AVANT_LA_MUSIQUE = 2;
/** Passé ce délai après le départ du son sans que le mur soit dessiné, le cœur n'explose plus (secondes). */
const RETARD_MAX = 1;

type Phase = "absent" | "bat" | "gonfle" | "eclate" | "eteint";

export interface Coeur {
  commencer(maintenant: number, grille: GrilleMur): void;
  appeler(appel: AppelMusique, maintenant: number): void;
  /** La cadence de la musique (null sans rythme connu, ou à l'arrêt) : l'explosion finit sur un de ses temps. */
  suivre(cadence: Cadence | null): void;
  /** Où est le bouton NO NAME : le cœur se pose autour de lui à sa première image, et quand le mur change de taille. */
  viser(source: Source | null): void;
  /** Fait avancer le cœur ; vrai tant qu'il tient le mur. */
  avancer(maintenant: number, grille: GrilleMur): boolean;
  /** Le temps (ms) qu'il doit encore battre avant que la musique parte d'elle-même, sur un de ses coups ; 0 s'il ne bat pas. */
  attente(maintenant: number): number;
  tient(): boolean;
  etat(boule: BouleMur, maintenant: number, sortie: Sortie): void;
}

export function creerCoeur(sansMouvement: () => boolean): Coeur {
  let phase: Phase = "absent";
  /** Le cœur a explosé ou s'est éteint, ou la musique est partie sans lui : il ne revient plus. */
  let fini = false;
  let depuis = 0;
  let debut = 0;
  let finAllumage = 0;
  /** L'instant où le son est parti, pendant que le cœur gonflé attend la fin de l'allumage. */
  let sonParti: number | null = null;
  let cadence: Cadence | null = null;
  let tempsVu = Number.NaN;
  let forme: FormeCoeur | null = null;
  let grilleVue: GrilleMur | null = null;
  let centre: Source = { x: 0, y: 0 };

  const passer = (suivante: Phase, maintenant: number): void => {
    phase = suivante;
    depuis = maintenant;
    if (suivante === "eclate" || suivante === "eteint") fini = true;
  };
  const age = (maintenant: number): number => (maintenant - depuis) / 1000;
  /** Le temps de la musique qui vient de tomber, ou NaN sans musique rythmée. */
  const temps = (maintenant: number): number => (cadence?.musicale === true ? Math.floor(cadence.battement(maintenant)) : Number.NaN);

  /** L'explosion finit sur un temps de la musique, passé le minimum ; sans rythme, après un temps fixe. */
  function finirLExplosion(maintenant: number): void {
    const n = temps(maintenant);
    const surUnTemps = n > tempsVu;
    tempsVu = n;
    const duree = age(maintenant);
    const rythmee = cadence?.musicale === true;
    if ((rythmee && duree >= DUREE_ECLAT_MIN && surUnTemps) || (!rythmee && duree >= DUREE_ECLAT_LIBRE) || duree >= DUREE_ECLAT_MAX) {
      passer("absent", maintenant);
    }
  }

  /** L'instant du premier battement : il ne bat qu'une fois le mur allumé. */
  const premierCoup = (): number => Math.max(depuis, finAllumage);

  /** Secondes depuis le dernier battement du cœur, ou null. */
  function coup(maintenant: number): number | null {
    const depart = premierCoup();
    if (sansMouvement() || maintenant < depart) return null;
    return ((maintenant - depart) / 1000) % PERIODE_COEUR;
  }

  /** Le son est parti : le cœur explose, sauf si le mur n'a pas été dessiné depuis trop longtemps (personne ne l'aurait vu). */
  function exploser(maintenant: number): void {
    if (maintenant - Math.max(sonParti ?? maintenant, finAllumage) > RETARD_MAX * 1000) {
      passer("absent", maintenant);
      fini = true;
      return;
    }
    passer("eclate", maintenant);
    tempsVu = temps(maintenant);
  }

  return {
    commencer(maintenant, grille) {
      debut = maintenant;
      finAllumage = maintenant + finDeLAllumage(grille.distanceMax) * 1000;
    },

    appeler(appel, maintenant) {
      if (fini) return;
      const present = phase === "bat" || phase === "gonfle";
      if (appel === "attend" && phase !== "bat") {
        sonParti = null;
        passer("bat", maintenant);
      } else if (appel === "arrive" && phase === "bat") passer("gonfle", maintenant);
      else if (appel === "joue" && present) {
        if (phase === "bat") passer("gonfle", maintenant);
        sonParti = maintenant;
      } else if (appel === "renonce" && present) passer("eteint", maintenant);
      else if (appel === "joue" || appel === "renonce") fini = true;
    },

    suivre(nouvelle) {
      cadence = nouvelle;
    },

    viser(source) {
      if (source !== null) centre = source;
    },

    avancer(maintenant, grille) {
      if (grille !== grilleVue) {
        forme = formeDuCoeur(grille, centre);
        grilleVue = grille;
      }
      if (phase === "gonfle" && sonParti !== null && (sansMouvement() || maintenant >= finAllumage)) exploser(maintenant);
      if ((phase === "eclate" || phase === "eteint") && sansMouvement()) passer("absent", maintenant);
      if (phase === "eclate") finirLExplosion(maintenant);
      if (phase === "eteint" && age(maintenant) >= DUREE_EXTINCTION) passer("absent", maintenant);
      return phase !== "absent";
    },

    tient: () => phase !== "absent",

    attente(maintenant) {
      if (phase !== "bat") return 0;
      const depart = sansMouvement() ? depuis : premierCoup();
      return Math.max(0, depart + BATTEMENTS_AVANT_LA_MUSIQUE * PERIODE_COEUR * 1000 - maintenant);
    },

    etat(boule, maintenant, sortie) {
      const role = forme?.roles[boule.index] ?? DEHORS;
      if (phase === "bat") battre(role, coup(maintenant), sortie);
      else if (phase === "gonfle") gonfler(role, sortie);
      else if (phase === "eclate" && forme !== null) eclater(role, boule, forme, age(maintenant), sortie);
      else eteindre(role, age(maintenant), DUREE_EXTINCTION, sortie);
      /* Le cœur apparaît avec le mur, dans la vague de l'allumage. */
      const reveil = sansMouvement() ? 1 : allumageDeLaBoule(boule, (maintenant - debut) / 1000);
      sortie.niveau *= reveil;
      sortie.blanc *= reveil;
    },
  };
}
