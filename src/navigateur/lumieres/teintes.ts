/* Les couleurs du mur : un entre-deux entre les couleurs de fête d'Eliott
   (04.12.2026 : bleu électrique, rose vif, magenta, turquoise, rouge, vert)
   et les boules irisées pastel d'Anaïs (12.12.2026), à sa demande du
   14.12.2026 : « calmons un peu les couleurs », trois couleurs en
   tout, une seule par boule à la fois (boules.ts). « classe » est la
   teinte du site (teinte-N, jetons.css) que reprennent les signes posés sur
   les infos et le bouton Son. */

export interface Teinte {
  readonly nom: string;
  readonly teinte: number;
  readonly clarte: number;
  readonly chroma: number;
  readonly classe: number;
}

export const TEINTES: readonly Teinte[] = [
  /* Trois couleurs seulement, le rose, le jaune et le vert : plus de violet
     (demande d'Anaïs du 21.12.2026). Le rose et le vert sont ceux du site
     (--rose #e85dc8, --vert #3fd47e, jetons.css). Clartés assez voisines
     (0,69 à 0,88) : une boule qui change de couleur ne change presque pas de
     lumière (WCAG 2.3.1, tests/lumieres-eclats.test.ts). Le rose vient en
     premier : c'est la couleur dans laquelle le mur s'allume. */
  { nom: "rose", teinte: 337.7, clarte: 0.69, chroma: 0.208, classe: 5 },
  /* Un jaune pétant à la place de l'ambre (demande d'Anaïs du 21.12.2026). */
  { nom: "jaune", teinte: 104, clarte: 0.88, chroma: 0.19, classe: 6 },
  { nom: "vert", teinte: 153.4, clarte: 0.772, chroma: 0.175, classe: 0 },
];

/** La boule blanche des éclats, un blanc chaud d'ampoule. */
export const BLANCHE: Teinte = { nom: "blanc", teinte: 95, clarte: 0.93, chroma: 0.012, classe: -1 };

/** Le panneau noir bleuté qui porte les boules : le site est toujours sombre (14.12.2026). */
export const PANNEAU = "oklch(0.12 0.02 265)";

/** La teinte au rang donné, en tournant si le rang dépasse. */
export function teinteAuRang(rang: number): Teinte {
  const n = TEINTES.length;
  return TEINTES[((rang % n) + n) % n] ?? BLANCHE;
}
