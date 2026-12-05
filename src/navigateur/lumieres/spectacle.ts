/* Le spectacle du mur : à l'arrivée, il s'allume en vague depuis le centre
   (« Le mur s'allume », choix d'Eliott du 04.12.2026), puis ses tableaux
   s'enchaînent en rythme, à 120 battements par minute. Toucher le mur le
   repeint : un anneau part du doigt, avec une crête blanche, et décale
   toutes ses teintes. Un toucher par seconde au plus : plus rapprochés, les
   anneaux feraient clignoter l'écran (WCAG 2.3.1). Sans mouvement (réglage
   du système), le mur reste allumé d'une seule teinte et le toucher la
   change. Rien ici ne touche à la page : le temps est donné en paramètre. */

import { DUREE_TABLEAU, jouerSpectacle, teintesDuTableau, uni } from "./tableaux.ts";
import type { BouleMur, GrilleMur, Sortie } from "./types.ts";

const BATTEMENTS_PAR_SECONDE = 2;
/** Vitesse de l'anneau du toucher, en boules par seconde. */
const VITESSE_ANNEAU = 9;
const DECALAGE_TOUCHER = 1;
/** Écart minimal entre deux touchers pris en compte, en millisecondes. */
export const INTERVALLE_TOUCHER_MS = 1000;
const ATTENTE_ALLUMAGE = 0.25;
/** Retard de l'allumage par boule de distance au centre, en secondes. */
const PAS_ALLUMAGE = 0.095;
const DUREE_LAMPE = 0.32;

/** Le sursaut d'une lampe qui s'allume : pleine, un creux, puis pleine. `age` en secondes. */
export function allumage(age: number): number {
  const p = age / DUREE_LAMPE;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (p < 0.35) return p / 0.35;
  if (p < 0.55) return 1 - ((p - 0.35) / 0.2) * 0.55;
  return 0.45 + ((p - 0.55) / 0.45) * 0.55;
}

interface Anneau {
  readonly x: number;
  readonly y: number;
  /** Départ, en secondes depuis le début du spectacle. */
  readonly depuis: number;
}

export interface Spectacle {
  /** Le spectacle commence à cet instant (millisecondes, horloge de performance.now). */
  commencer(maintenant: number, grille: GrilleMur): void;
  immobile(): boolean;
  regler(sansMouvement: boolean): void;
  avancer(maintenant: number, grille: GrilleMur): void;
  /** Un toucher en (x, y), en boules depuis le centre. Renvoie faux s'il arrive trop tôt après le précédent. */
  toucher(x: number, y: number, maintenant: number): boolean;
  /** La teinte principale du moment (rang dans TEINTES), que la barre reprend. */
  teinte(maintenant: number): number;
  etat(boule: BouleMur, maintenant: number, sortie: Sortie, grille: GrilleMur): void;
}

export function creerSpectacle(baseDepart: number, sansMouvementDepart: boolean): Spectacle {
  let base = baseDepart;
  let sansMouvement = sansMouvementDepart;
  let debut = 0;
  let finIntro = 0;
  let anneau: Anneau | null = null;
  let dernierToucher = Number.NEGATIVE_INFINITY;

  const secondes = (maintenant: number): number => (maintenant - debut) / 1000;
  const battements = (maintenant: number): number => (secondes(maintenant) - finIntro) * BATTEMENTS_PAR_SECONDE;

  /** L'anneau a fini de passer : son décalage devient celui de tout le mur. */
  function valider(): void {
    if (anneau !== null) base += DECALAGE_TOUCHER;
    anneau = null;
  }

  return {
    commencer(maintenant, grille) {
      debut = maintenant;
      finIntro = ATTENTE_ALLUMAGE + (grille.distanceMax + 1.4) * PAS_ALLUMAGE + DUREE_LAMPE;
    },

    immobile: () => sansMouvement,

    regler(reduit) {
      sansMouvement = reduit;
      valider();
    },

    avancer(maintenant, grille) {
      if (anneau === null) return;
      const rayon = (secondes(maintenant) - anneau.depuis) * VITESSE_ANNEAU;
      if (rayon > grille.distanceMax * 2 + 2) valider();
    },

    toucher(x, y, maintenant) {
      if (maintenant - dernierToucher < INTERVALLE_TOUCHER_MS) return false;
      dernierToucher = maintenant;
      valider();
      if (sansMouvement) base += DECALAGE_TOUCHER;
      else anneau = { x, y, depuis: secondes(maintenant) };
      return true;
    },

    teinte(maintenant) {
      const decalage = anneau === null ? 0 : DECALAGE_TOUCHER;
      const avantLesTableaux = sansMouvement || battements(maintenant) < 0;
      const k = avantLesTableaux ? 0 : Math.floor(battements(maintenant) / DUREE_TABLEAU);
      return teintesDuTableau(k, base + decalage)[0];
    },

    etat(boule, maintenant, sortie, grille) {
      const s = secondes(maintenant);
      let baseIci = base;
      let crete = 0;
      if (anneau !== null) {
        const rayon = (s - anneau.depuis) * VITESSE_ANNEAU;
        const distance = Math.hypot(boule.x - anneau.x, boule.y - anneau.y);
        if (distance < rayon) baseIci += DECALAGE_TOUCHER;
        crete = Math.max(0, 1 - Math.abs(distance - rayon));
      }
      const [a, b] = teintesDuTableau(0, baseIci);
      if (sansMouvement) uni(boule, 0, a, b, sortie, grille);
      else if (s < finIntro) {
        uni(boule, 0, a, b, sortie, grille);
        sortie.niveau = allumage(s - ATTENTE_ALLUMAGE - boule.dIntro * PAS_ALLUMAGE);
      } else jouerSpectacle(battements(maintenant), baseIci, boule, sortie, grille);
      if (crete > 0) {
        sortie.blanc = Math.max(sortie.blanc, crete * 0.9);
        sortie.niveau = Math.max(sortie.niveau, crete);
      }
    },
  };
}
