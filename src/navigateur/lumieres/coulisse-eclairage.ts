/* Ce que montre chaque boule du menu, sans rien dessiner : les couleurs
   d'une lettre (toutes les trois secondes, chaque mot passe à la couleur
   suivante, lettre après lettre), l'éclat du mot visé qui monte doucement
   pendant que les autres baissent, et la très faible vague qui traverse le
   mur hors des mots. Sans mouvement, tout est fixe et immédiat. */

import { allumage } from "./spectacle.ts";
import { TEINTES } from "./teintes.ts";
import type { Sortie } from "./types.ts";
import type { Lettre } from "./coulisse-grille.ts";

/** Retard de l'allumage d'une lettre sur la précédente, en secondes. */
const PAS_LETTRE = 0.018;
const PERIODE_COULEURS = 3;
const PAS_FONDU = 0.04;
const DUREE_FONDU = 0.3;
/** Temps de réponse de l'éclat au survol, en secondes. */
const APPROCHE = 0.09;
const NIVEAU_VAGUE = 0.12;

const borner = (v: number): number => Math.min(1, Math.max(0, v));

/** Les deux couleurs d'une lettre et leur mélange, pendant le passage de l'une à l'autre. */
export function couleursDeLettre(mot: number, place: number, t: number, sansMouvement: boolean): readonly [number, number, number] {
  const n = TEINTES.length;
  if (sansMouvement) return [mot % n, mot % n, 0];
  const periode = Math.floor(t / PERIODE_COULEURS);
  const local = t - periode * PERIODE_COULEURS;
  return [(mot + Math.max(0, periode - 1)) % n, (mot + periode) % n, borner((local - place * PAS_FONDU) / DUREE_FONDU)];
}

/** Rapproche l'éclat de chaque mot de sa cible (1 pour le mot visé, 0 sinon) ; `dt` en secondes. */
export function approcherEclats(eclats: number[], vise: number, dt: number, sansMouvement: boolean): void {
  const part = sansMouvement ? 1 : 1 - Math.exp(-dt / APPROCHE);
  eclats.forEach((eclat, numero) => {
    eclats[numero] = eclat + ((vise === numero ? 1 : 0) - eclat) * part;
  });
}

/** Hors des mots, une très faible vague bleue traverse le mur. */
export function eclairerFond(col: number, rang: number, t: number, sansMouvement: boolean, sortie: Sortie): void {
  const vague = sansMouvement ? 0 : Math.max(0, Math.sin((col + rang) * 0.45 - t * 1.3));
  sortie.a = 0;
  sortie.b = 0;
  sortie.melange = 0;
  sortie.niveau = NIVEAU_VAGUE * vague;
  sortie.blanc = 0;
}

/**
 * Une lettre : allumée à son tour à l'ouverture, plus forte si son mot est
 * visé, plus faible si un autre l'est. Renvoie l'opacité du caractère.
 */
export function eclairerLettre(lettre: Lettre, t: number, eclats: readonly number[], sansMouvement: boolean, sortie: Sortie): number {
  const lampe = sansMouvement ? 1 : allumage(t - lettre.ordre * PAS_LETTRE);
  const eclat = eclats[lettre.mot] ?? 0;
  const tenue = 1 - 0.4 * (Math.max(0, ...eclats) - eclat);
  const [a, b, melange] = couleursDeLettre(lettre.mot, lettre.place, t, sansMouvement);
  sortie.a = a;
  sortie.b = b;
  sortie.melange = melange;
  sortie.niveau = lampe * tenue;
  sortie.blanc = 0.22 * eclat * lampe;
  return lampe * (0.7 + 0.3 * tenue);
}
