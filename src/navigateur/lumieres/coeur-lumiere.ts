/* Ce que le cœur fait à chaque boule, phase par phase (coeur.ts) : le mur
   sombre en rose (plus de violet, 21.12.2026), le cœur en rose vif. Chaque boule s'allume au
   plus une fois par battement de cœur (le cœur au premier coup, son bord
   au second), puis une fois dans l'explosion, et ne fait ensuite que
   retomber : jamais plus de trois éclats par seconde (WCAG 2.3.1). */

import { BORD, DEDANS, type FormeCoeur } from "./coeur-forme.ts";
import { borner, ecrire, hasard } from "./motifs.ts";
import type { BouleMur, Sortie } from "./types.ts";

/** Les teintes du cœur, en rangs dans TEINTES : le mur sombre et le cœur. */
export const TEINTE_MUR = 0;
export const TEINTE_COEUR = 0;
/** Un cœur au repos : 64 battements par minute, soit un peu moins d'une seconde. */
export const PERIODE_COEUR = 60 / 64;
/** Le mur autour du cœur, à peine allumé. */
const REPOS = 0.14;
const NIVEAU_COEUR = 0.74;
const NIVEAU_BORD = 0.62;
/** Le second coup du battement, sur le bord, suit le premier de ce délai (secondes). */
const ECART_DOUBLE = 0.2;
/** L'onde de l'explosion atteint les bords du mur en ce temps, en ralentissant (secondes). */
const DUREE_ONDE = 0.5;
/** La part des boules qui éclatent en étincelles blanches au passage de l'onde. */
const PART_ETINCELLES = 0.25;

function poser(sortie: Sortie, rose: number, niveau: number, blanc: number): void {
  ecrire(sortie, TEINTE_MUR, TEINTE_COEUR, rose, niveau, blanc);
}

/** Le cœur qui bat. `coup` : secondes depuis le dernier battement, ou null s'il ne bat pas encore (ou pas du tout, sans mouvement). */
export function battre(role: number, coup: number | null, sortie: Sortie): void {
  if (role === DEDANS) {
    const v = coup === null ? 0 : Math.exp(-coup / 0.12);
    poser(sortie, 1, NIVEAU_COEUR + (1 - NIVEAU_COEUR) * v, 0.35 * v);
  } else if (role === BORD) {
    const v = coup === null || coup < ECART_DOUBLE ? 0 : Math.exp(-(coup - ECART_DOUBLE) / 0.15);
    poser(sortie, borner(v * 1.5), REPOS + (NIVEAU_BORD - REPOS) * v, 0);
  } else poser(sortie, 0, REPOS, 0);
}

/** Le cœur gonflé, au premier geste : il retient son souffle jusqu'au son. */
export function gonfler(role: number, sortie: Sortie): void {
  if (role === DEDANS) poser(sortie, 1, 1, 0.2);
  else if (role === BORD) poser(sortie, 1, NIVEAU_BORD, 0);
  else poser(sortie, 0, REPOS, 0);
}

/**
 * L'explosion, `age` secondes après son départ : le cœur blanchit d'un coup
 * et se consume ; une onde rose part de son centre et court jusqu'aux bords
 * en ralentissant, sombre derrière elle ; sur son passage, des boules
 * éclatent en blanc et s'éteignent plus lentement, comme des étincelles.
 */
export function eclater(role: number, boule: BouleMur, forme: FormeCoeur, age: number, sortie: Sortie): void {
  if (role === DEDANS) {
    poser(sortie, 1, REPOS + (1 - REPOS) * Math.exp(-age / 0.3), Math.exp(-age / 0.2));
    return;
  }
  const distance = Math.min(1, Math.hypot(boule.x - forme.x, boule.y - forme.y) / forme.portee);
  const atteinte = DUREE_ONDE * (1 - Math.sqrt(1 - distance));
  if (age < atteinte) {
    poser(sortie, 0, REPOS, 0);
    return;
  }
  const depuis = age - atteinte;
  const etincelle = hasard(boule.index * 7.31) < PART_ETINCELLES;
  const force = 1 - 0.45 * distance;
  const lueur = Math.exp(-depuis / (etincelle ? 0.5 : 0.12));
  const blanc = (etincelle ? 0.95 : 0.5 * force) * Math.exp(-depuis / (etincelle ? 0.3 : 0.06));
  poser(sortie, borner(lueur * 2), REPOS + (1 - REPOS) * force * lueur, blanc);
}

/** Le cœur qui s'éteint sans musique, `age` secondes après qu'elle a renoncé. */
export function eteindre(role: number, age: number, duree: number, sortie: Sortie): void {
  const v = Math.max(0, 1 - age / duree);
  if (role === DEDANS) poser(sortie, 1, REPOS + (NIVEAU_COEUR - REPOS) * v, 0);
  else poser(sortie, 0, REPOS, 0);
}
