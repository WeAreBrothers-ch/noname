/* Les tableaux du mur sur la musique (demande d'Eliott du 07.12.2026 :
   « beaucoup plus spectaculaire… quelques lumières tout d'un coup »). Le
   mur reste presque noir, dans la plus sombre de ses deux teintes, et la
   lumière tombe sur les temps : des boules s'allument d'un coup dans la
   teinte vive, parfois avec un cœur blanc, puis retombent avant le temps
   suivant. La grosse caisse donne la force et la taille des éclats, les
   claps les boules blanches, l'énergie du passage leur nombre.
   Rien ne s'allume entre deux temps : chaque boule s'allume au plus une
   fois par temps et ne fait ensuite que retomber. Jusqu'à TEMPO_MAX, cela
   fait au plus trois éclats par seconde (WCAG 2.3.1) ;
   tests/lumieres-eclats.test.ts le vérifie image par image. */

import { borner, ecrire, frac, hasard, lisser, type Instant, type Tableau } from "./motifs.ts";
import type { GrilleMur, Sortie } from "./types.ts";

/** Le mur entre deux éclats : la teinte sombre, à peine allumée, un peu plus quand la musique est pleine. */
function repos(energie: number): number {
  return 0.12 + 0.12 * energie;
}

/** La boule allumée à v (0 à 1) dans la teinte vive b, sur le repos dans la teinte sombre a. */
function allumer(sortie: Sortie, a: number, b: number, v: number, blanc: number, energie: number): void {
  const bas = repos(energie);
  ecrire(sortie, a, b, borner(v * 1.6), bas + (1 - bas) * v, blanc);
}

/** L'éclat d'un temps : plein au temps, à la force de la grosse caisse, puis retombe. */
const eclat = ({ sursaut, force, energie }: Instant): number => sursaut * (0.6 + 0.25 * force + 0.15 * energie);

/** La partie du mur qu'on voit : sans la rangée et la colonne qui débordent de chaque côté. */
const largeurVue = (grille: GrilleMur): number => grille.colonnes - 2;
const hauteurVue = (grille: GrilleMur): number => grille.rangees - 2;

/** Le temps dans la mesure (0 à 3), et le sens de la mesure : aller (vrai) ou retour. */
const tempsDeLaMesure = (t: number): number => Math.floor(t) % 4;
const allerDeLaMesure = (t: number): boolean => Math.floor(t / 4) % 2 === 0;

/** Des boules prises au hasard s'allument d'un coup à chaque temps, plus nombreuses quand la musique est pleine ; sur les claps, certaines éclatent en blanc. */
export const etincelles: Tableau = (boule, instant, a, b, sortie) => {
  const { n, force, claque, energie } = instant;
  const tirage = hasard(boule.index * 3.17 + n * 11.31);
  const part = 0.05 + 0.2 * force * (0.4 + 0.6 * energie);
  const v = tirage < part ? eclat(instant) : 0;
  allumer(sortie, a, b, v, tirage < part * claque * 0.5 ? v : 0, energie);
};

/** Un anneau autour du centre s'allume à chaque temps, un pas plus loin à chaque temps de la mesure : vers le bord, puis vers le centre. */
export const ondes: Tableau = (boule, instant, a, b, sortie, grille) => {
  const temps = tempsDeLaMesure(instant.t);
  const pas = allerDeLaMesure(instant.t) ? temps : 3 - temps;
  const largeur = Math.hypot(largeurVue(grille), hauteurVue(grille)) / 8;
  const dedans = boule.d >= pas * largeur && (boule.d < (pas + 1) * largeur || pas === 3);
  const v = dedans ? eclat(instant) : 0;
  allumer(sortie, a, b, v, dedans && boule.d < pas * largeur + 1 ? v * 0.35 : 0, instant.energie);
};

/** Le mur coupé en quatre bandes en diagonale : à chaque temps la suivante s'allume, d'un coin à l'autre, puis en revenant. */
export const balayage: Tableau = (boule, instant, a, b, sortie, grille) => {
  const temps = tempsDeLaMesure(instant.t);
  const allumee = allerDeLaMesure(instant.t) ? temps : 3 - temps;
  const bande = Math.min(3, Math.max(0, Math.floor((((boule.x + boule.y) * 0.7) / grille.etendue + 1) * 2)));
  const v = bande === allumee ? eclat(instant) : 0;
  allumer(sortie, a, b, v, v * instant.claque * 0.6, instant.energie);
};

/** Tout le mur s'allume sur le premier temps de la mesure, une moitié sur le troisième, et les claps font éclater des boules blanches entre les deux. */
export const coups: Tableau = (boule, instant, a, b, sortie) => {
  const { t, n, claque, energie } = instant;
  const temps = tempsDeLaMesure(t);
  const moitie = (boule.x < 0) === allerDeLaMesure(t);
  const clap = temps % 2 === 1 && hasard(boule.index * 5.71 + n * 2.33) < 0.04 + 0.16 * claque;
  const v = temps === 0 || (temps === 2 && moitie) || clap ? eclat(instant) : 0;
  allumer(sortie, a, b, v, clap ? v : 0, energie);
};

/** À chaque temps, deux à quatre bouquets de boules s'allument autour de points pris au hasard, plus larges quand la grosse caisse tape fort, blancs au cœur. */
export const grappes: Tableau = (boule, instant, a, b, sortie, grille) => {
  const { n, force, energie } = instant;
  const rayon = 2 + 2.5 * force;
  let proche = 0;
  for (let j = 0; j < 2 + Math.round(2 * energie); j += 1) {
    const x = (hasard(n * 7.13 + j * 1.37) - 0.5) * largeurVue(grille);
    const y = (hasard(n * 5.29 + j * 2.91 + 0.5) - 0.5) * hauteurVue(grille);
    proche = Math.max(proche, 1 - Math.hypot(boule.x - x, boule.y - y) / rayon);
  }
  const v = lisser(borner(proche)) * eclat(instant);
  allumer(sortie, a, b, v, proche > 0.7 ? v : 0, energie);
};

/** Chaque colonne s'allume d'un coup du milieu vers le haut et le bas, sur une hauteur tirée au hasard, puis redescend avant le temps suivant ; sa boule la plus haute reste blanche un instant. */
export const colonnes: Tableau = (boule, instant, a, b, sortie, grille) => {
  const { t, n, sursaut, force, energie } = instant;
  const tirage = hasard(boule.col * 1.71 + n * 3.37);
  const demi = (0.2 + 0.8 * tirage * (0.5 + 0.5 * force)) * (0.6 + 0.4 * energie) * (hauteurVue(grille) / 2 + 0.5);
  const ecart = Math.abs(boule.y);
  const v = ecart < demi * (1 - 0.75 * frac(t)) ? eclat(instant) : 0;
  allumer(sortie, a, b, v, ecart < demi && ecart >= demi - 1 ? sursaut : 0, energie);
};

/** Le dernier temps d'une phrase : plus rien ne s'allume, le mur s'éteint presque, il retient son souffle. */
export const souffle: Tableau = (_boule, { t, energie }, a, b, sortie) => {
  ecrire(sortie, a, b, 0, repos(energie) * (1 - frac(t)), 0);
};

/** Le premier temps d'une phrase : tout le mur s'allume d'un coup, blanc au plus fort. */
export const ouverture: Tableau = (_boule, instant, a, b, sortie) => {
  const v = eclat(instant);
  allumer(sortie, a, b, v, v * v * 0.6, instant.energie);
};

/** Les tableaux de la musique ; les phrases calmes prennent les premiers, les phrases pleines les suivants. */
export const PROGRAMME_MUSICAL: readonly Tableau[] = [etincelles, ondes, balayage, coups, grappes, colonnes];
export const TABLEAUX_CALMES: readonly number[] = [0, 1, 2];
export const TABLEAUX_VIFS: readonly number[] = [3, 4, 5];
