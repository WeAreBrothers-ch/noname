/* Les six tableaux d'origine du mur, ceux qu'il joue seul à 120 battements
   par minute : la lumière y glisse, tourne ou court, et le coup de lumière
   tombe un battement sur deux (le 1 et le 3 de la mesure). Jamais plus de
   trois éclats par seconde sur une zone du mur (WCAG 2.3.1 ; retour
   d'Eliott du 30.11.2026, « trop épileptique… ça fait mal à la tête ») :
   tests/lumieres-eclats.test.ts le vérifie image par image. */

import { borner, ecartAngle, ecrire, frac, hasard, lisser, type Tableau } from "./motifs.ts";

/** Tout le mur dans une teinte. */
export const uni: Tableau = (_boule, _instant, a, b, sortie) => ecrire(sortie, a, b, 0, 1, 0);

/** Des bandes en diagonale qui glissent d'une boule par battement. */
export const bandes: Tableau = (boule, { t, coup }, a, b, sortie) => {
  const vague = Math.sin(((boule.x + boule.y) * 0.5 - t) * (Math.PI / 3));
  ecrire(sortie, a, b, lisser(borner(0.5 + vague * 1.6)), 0.82 + 0.18 * coup, 0);
};

/** Des anneaux qui partent du centre, deux teintes en alternance. */
export const anneaux: Tableau = (boule, { t, coup }, a, b, sortie) => {
  const vague = Math.sin((boule.d - t * 0.75) * (Math.PI / 2));
  ecrire(sortie, a, b, lisser(borner(0.5 + vague * 1.6)), 0.7 + 0.3 * coup, 0);
};

/** Deux colonnes qui courent l'une vers l'autre sur le mur à demi éteint, une traversée par mesure. */
export const chenillard: Tableau = (boule, { t }, a, b, sortie, grille) => {
  const tete = frac(t / 4) * (grille.colonnes + 4) - 2;
  const trainee = (e: number): number => (e >= 0 && e < 4 ? 1 - e / 4 : 0);
  const v = Math.max(trainee(tete - boule.col), trainee(tete - (grille.colonnes - 1 - boule.col)));
  ecrire(sortie, a, b, v, 0.5 + 0.5 * v, v > 0.85 ? 0.35 : 0);
};

/** Un damier qui s'inverse sur chaque battement, avec un éclat au temps. */
export const damier: Tableau = (boule, { t, coup }, a, b, sortie) => {
  const pair = (boule.col + boule.rang + Math.floor(t)) % 2 === 0;
  ecrire(sortie, a, b, pair ? 0 : 1, 0.5 + 0.5 * coup, 0);
};

/** Des paillettes : à chaque coup, une boule sur sept éclate en blanc et une sur huit passe à l'autre teinte. */
export const paillettes: Tableau = (boule, { t, coup }, a, b, sortie) => {
  const tirage = hasard(boule.index * 7.31 + Math.floor(t / 2) * 1.97);
  const eclat = tirage < 0.14 ? coup : 0;
  const couleur = tirage > 0.875 ? 1 - frac(t / 2) * 0.6 : 0;
  ecrire(sortie, a, b, couleur, 0.6 + 0.2 * coup, eclat);
};

/** Deux faisceaux de projecteur qui tournent autour du centre. */
export const phares: Tableau = (boule, { t }, a, b, sortie) => {
  const angle = t * (Math.PI / 4);
  const ecart = Math.min(ecartAngle(boule.angle, angle), ecartAngle(boule.angle, angle + Math.PI));
  const faisceau = lisser(borner((0.75 - ecart) / 0.45));
  ecrire(sortie, a, b, faisceau, 0.5 + 0.5 * faisceau, faisceau * faisceau * 0.5);
};
