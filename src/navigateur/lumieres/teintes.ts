/* Les couleurs du mur : un entre-deux entre les couleurs de fête d'Eliott
   (04.12.2026 : bleu électrique, rose vif, magenta, turquoise, rouge, vert)
   et les boules irisées pastel d'Anaïs (12.12.2026), à sa demande du
   14.12.2026 : « calmons un peu les couleurs », trois ou quatre couleurs en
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
  /* Le rose et le vert du site (--rose #e85dc8, --vert #3fd47e, jetons.css), avec un violet et un ambre qui s'accordent (demande d'Anaïs du 16.12.2026). Clartés voisines (0,68 à 0,78) : une boule qui change de couleur ne change presque pas de lumière (WCAG 2.3.1, tests/lumieres-eclats.test.ts). */
  { nom: "violet", teinte: 295, clarte: 0.68, chroma: 0.19, classe: 3 },
  { nom: "rose", teinte: 337.7, clarte: 0.69, chroma: 0.208, classe: 5 },
  { nom: "ambre", teinte: 65, clarte: 0.78, chroma: 0.16, classe: 6 },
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
