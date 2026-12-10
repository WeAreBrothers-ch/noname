/* Le spectacle du mur : il s'allume en vague depuis le centre (choix
   d'Eliott du 04.12.2026), puis ses tableaux s'enchaînent à 120 battements
   par minute, ou sur la musique quand elle joue (07.12.2026). Toucher le
   mur le repeint : un anneau part du doigt et décale ses teintes. Quand la
   musique part ou s'arrête, un anneau part du centre et le mur prend la
   nouvelle cadence derrière lui (anneau.ts) ; au premier départ,
   l'explosion du cœur en tient lieu (scene.ts). Sur la musique, un toucher
   attend le temps suivant, et le bouton NO NAME envoie ses rayons à chaque
   temps (rayons.ts). Un anneau par seconde au plus (WCAG 2.3.1). Sans
   mouvement, le mur reste d'une seule teinte et le toucher la change. Le
   temps et la place du bouton sont donnés en paramètre. */

import { allumageDeLaBoule, finDeLAllumage } from "./allumage.ts";
import { anneauFini, creerAnneau, passageVide, passer, viderPassage, type Anneau } from "./anneau.ts";
import { cadenceLibre } from "./cadence.ts";
import { instantNul } from "./motifs.ts";
import { DUREE_TABLEAU, eclatDeFront, jouerSpectacle, poulsSurLaMusique, teintesDuTableau } from "./programme.ts";
import { creerVisee, type Source } from "./rayons.ts";
import { uni } from "./tableaux.ts";
import { suivreLesTemps } from "./temps.ts";
import type { BouleMur, Cadence, GrilleMur, Sortie } from "./types.ts";

const DECALAGE_TOUCHER = 1;
/** Écart minimal entre deux anneaux, en millisecondes. */
export const INTERVALLE_TOUCHER_MS = 1000;
/** Un toucher sur la musique part au plus tard après ce délai, même si aucun temps ne tombe (musique qui attend le réseau). */
const ATTENTE_TOUCHER_MS = 1000;
export interface Spectacle {
  /** Le spectacle commence à cet instant (millisecondes, horloge de performance.now). */
  commencer(maintenant: number, grille: GrilleMur): void;
  immobile(): boolean;
  regler(sansMouvement: boolean): void;
  avancer(maintenant: number, grille: GrilleMur): void;
  /** Un toucher en (x, y), en boules depuis le centre. Renvoie faux s'il arrive trop tôt après le précédent anneau. */
  toucher(x: number, y: number, maintenant: number): boolean;
  /** Le mur suit cette cadence (la musique), ou reprend la sienne (null), derrière un anneau parti du centre, ou aussitôt. */
  suivre(cadence: Cadence | null, maintenant: number, aussitot?: boolean): void;
  /** La teinte principale du moment (rang dans TEINTES), que le bouton NO NAME reprend. */
  teinte(maintenant: number): number;
  /** Le battement du bouton NO NAME sur la musique, de 0 (sans musique, sans mouvement) à 1. */
  pouls(maintenant: number): number;
  /** Le bouton NO NAME est là, en boules depuis le centre du mur, ou nulle part. */
  viser(source: Source | null): void;
  etat(boule: BouleMur, maintenant: number, sortie: Sortie, grille: GrilleMur): void;
}

const INSTANT_FIXE = instantNul();

export function creerSpectacle(baseDepart: number, sansMouvementDepart: boolean): Spectacle {
  let base = baseDepart;
  let sansMouvement = sansMouvementDepart;
  let debut = 0;
  let finIntro = 0;
  /** La cadence propre du mur, qui court depuis la fin de l'allumage, musique ou pas. */
  let libre = cadenceLibre(0);
  let cadence = libre;
  /** Une cadence demandée qui attend que le prochain anneau puisse partir. */
  let enAttente: Cadence | null = null;
  /** Un toucher sur la musique, qui attend le temps suivant. */
  let toucherEnAttente: { readonly x: number; readonly y: number; readonly depuis: number } | null = null;
  let anneau: Anneau | null = null;
  let dernierAnneau = Number.NEGATIVE_INFINITY;
  const suivi = suivreLesTemps();
  const ici = passageVide();
  const visee = creerVisee();

  const secondes = (maintenant: number): number => (maintenant - debut) / 1000;
  /** Ce vers quoi va le mur : la cadence demandée, celle de l'anneau qui passe, ou la sienne. */
  const cible = (): Cadence => enAttente ?? anneau?.cadence ?? cadence;

  /** L'anneau a fini de passer, ou s'efface devant le suivant : ses teintes et sa cadence deviennent celles de tout le mur. */
  function valider(): void {
    if (anneau !== null) {
      base += anneau.decalage;
      cadence = anneau.cadence;
    }
    anneau = null;
  }

  function lancerAnneau(x: number, y: number, maintenant: number, decalage: number, suivante: Cadence): void {
    valider();
    dernierAnneau = maintenant;
    enAttente = null;
    if (sansMouvement) {
      base += decalage;
      cadence = suivante;
      return;
    }
    anneau = creerAnneau(x, y, maintenant, decalage, suivante);
  }

  /** Le toucher qui attendait part au temps qui tombe, ou tout de suite si le mur ne va plus vers la musique. */
  function lancerLeToucher(maintenant: number, auTemps: boolean): void {
    if (toucherEnAttente === null) return;
    if (!auTemps && cible().musicale && maintenant - toucherEnAttente.depuis < ATTENTE_TOUCHER_MS) return;
    const { x, y } = toucherEnAttente;
    toucherEnAttente = null;
    lancerAnneau(x, y, maintenant, DECALAGE_TOUCHER, cible());
  }

  /**
   * La cadence en attente part quand le dernier anneau date d'une seconde.
   * Vers la musique : à un temps, quand aucun anneau ne passe et que le mur
   * est allumé. Vers la cadence du mur : tout de suite, sauf derrière un
   * anneau continu, qu'elle laisse finir.
   */
  function lancerSiPossible(maintenant: number, auTemps: boolean): void {
    if (enAttente === null || maintenant - dernierAnneau < INTERVALLE_TOUCHER_MS) return;
    if (enAttente.musicale ? !auTemps || anneau !== null || secondes(maintenant) < finIntro : anneau?.auTemps === false) return;
    lancerAnneau(0, 0, maintenant, 0, enAttente);
  }

  return {
    commencer(maintenant, grille) {
      debut = maintenant;
      finIntro = finDeLAllumage(grille.distanceMax);
      libre = cadenceLibre(maintenant + finIntro * 1000);
      cadence = libre;
    },

    immobile: () => sansMouvement,
    regler(reduit) {
      sansMouvement = reduit;
      valider();
      if (!reduit) return;
      if (toucherEnAttente !== null) base += DECALAGE_TOUCHER;
      toucherEnAttente = null;
      cadence = enAttente ?? cadence;
      enAttente = null;
    },

    avancer(maintenant, grille) {
      const musique = [anneau?.cadence, enAttente, cadence].find((c) => c?.musicale === true) ?? null;
      const auTemps = suivi.regarder(musique, maintenant);
      if (auTemps) visee.retenir();
      if (anneau !== null && anneauFini(anneau, maintenant, suivi.temps, grille.distanceMax)) valider();
      lancerLeToucher(maintenant, auTemps);
      lancerSiPossible(maintenant, auTemps);
    },

    toucher(x, y, maintenant) {
      if (maintenant - dernierAnneau < INTERVALLE_TOUCHER_MS) return false;
      if (!sansMouvement && cible().musicale) {
        dernierAnneau = maintenant;
        toucherEnAttente = { x, y, depuis: maintenant };
        return true;
      }
      lancerAnneau(x, y, maintenant, DECALAGE_TOUCHER, cible());
      return true;
    },

    suivre(nouvelle, maintenant, aussitot = false) {
      const voulue = nouvelle ?? libre;
      enAttente = voulue === (anneau?.cadence ?? cadence) ? null : voulue;
      if ((sansMouvement || aussitot) && enAttente !== null) {
        valider();
        cadence = enAttente;
        enAttente = null;
        return;
      }
      lancerSiPossible(maintenant, false);
    },

    teinte(maintenant) {
      const decalage = anneau?.decalage ?? 0;
      const avantLesTableaux = sansMouvement || secondes(maintenant) < finIntro;
      const k = avantLesTableaux ? 0 : Math.floor(cadence.battement(maintenant) / DUREE_TABLEAU);
      return teintesDuTableau(k, base + decalage)[0];
    },

    pouls(maintenant) {
      if (sansMouvement || !cadence.musicale || secondes(maintenant) < finIntro) return 0;
      return poulsSurLaMusique(cadence.battement(maintenant), cadence);
    },

    viser: (source) => visee.viser(source),
    etat(boule, maintenant, sortie, grille) {
      const s = secondes(maintenant);
      if (anneau !== null) passer(anneau, boule.x, boule.y, maintenant, suivi.temps, ici);
      else viderPassage(ici);
      const baseIci = ici.derriere && anneau !== null ? base + anneau.decalage : base;
      const cadenceIci = ici.derriere && anneau !== null ? anneau.cadence : cadence;
      const [a, b] = teintesDuTableau(0, baseIci);
      if (sansMouvement) uni(boule, INSTANT_FIXE, a, b, sortie, grille);
      else if (s < finIntro) {
        uni(boule, INSTANT_FIXE, a, b, sortie, grille);
        sortie.niveau = allumageDeLaBoule(boule, s);
      } else {
        const t = cadenceIci.battement(maintenant);
        jouerSpectacle(t, baseIci, boule, sortie, grille, cadenceIci, visee.source());
        if (ici.front) eclatDeFront(t, sortie);
      }
      if (ici.crete > 0) {
        sortie.blanc = Math.max(sortie.blanc, ici.crete * 0.9);
        sortie.niveau = Math.max(sortie.niveau, ici.crete);
      }
    },
  };
}
