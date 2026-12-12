/* Les couleurs de fête du mur, choisies par Eliott le 04.12.2026 (« enlève
   le orange, mets des couleurs plus festives ») : ni orange ni jaune, qui
   viraient au brun dans le grain. Elles sont prises dans les teintes du mur
   (jetons.css) et poussées au plus vif. « classe » est la teinte du site
   (teinte-N) que reprennent le bouton NO NAME et le bouton Son. */

export interface Teinte {
  readonly nom: string;
  readonly teinte: number;
  readonly clarte: number;
  readonly chroma: number;
  readonly classe: number;
}

export const TEINTES: readonly Teinte[] = [
  { nom: "bleu électrique", teinte: 266.5, clarte: 0.42, chroma: 0.2, classe: 3 },
  { nom: "rose vif", teinte: 354.1, clarte: 0.6, chroma: 0.24, classe: 5 },
  { nom: "magenta", teinte: 325, clarte: 0.55, chroma: 0.26, classe: 4 },
  { nom: "turquoise", teinte: 200, clarte: 0.72, chroma: 0.14, classe: 1 },
  { nom: "rouge", teinte: 22.7, clarte: 0.56, chroma: 0.22, classe: 6 },
  { nom: "vert émeraude", teinte: 152.6, clarte: 0.64, chroma: 0.19, classe: 0 },
];

/** La boule blanche des éclats, un blanc chaud d'ampoule. */
export const BLANCHE: Teinte = { nom: "blanc", teinte: 95, clarte: 0.93, chroma: 0.012, classe: -1 };

/** Le panneau noir bleuté qui porte les boules. */
export const PANNEAU = "oklch(0.12 0.02 265)";

/** La teinte au rang donné, en tournant si le rang dépasse. */
export function teinteAuRang(rang: number): Teinte {
  const n = TEINTES.length;
  return TEINTES[((rang % n) + n) % n] ?? BLANCHE;
}
