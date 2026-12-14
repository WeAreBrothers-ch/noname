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
  /* Bleu, rose, jaune, vert (demande d'Anaïs du 14.12.2026). Clartés voisines (0,68 à 0,80 ; le jaune ne peut pas monter plus haut sans faire clignoter le mur) : une boule qui change de couleur ne change presque pas de lumière (WCAG 2.3.1, tests/lumieres-eclats.test.ts). */
  { nom: "bleu", teinte: 250, clarte: 0.68, chroma: 0.16, classe: 3 },
  { nom: "rose", teinte: 355, clarte: 0.72, chroma: 0.16, classe: 5 },
  { nom: "jaune", teinte: 100, clarte: 0.8, chroma: 0.16, classe: 4 },
  { nom: "vert", teinte: 150, clarte: 0.72, chroma: 0.17, classe: 0 },
];

/** La boule blanche des éclats, un blanc chaud d'ampoule. */
export const BLANCHE: Teinte = { nom: "blanc", teinte: 95, clarte: 0.93, chroma: 0.012, classe: -1 };

/** Le panneau noir bleuté qui porte les boules (mode sombre, et les tests des éclats). */
export const PANNEAU = "oklch(0.12 0.02 265)";
/** En mode clair (la pastille, theme.ts), le panneau est le papier du site. */
export const PANNEAU_CLAIR = "oklch(1 0 0)";

/** Le mode de la page : le mur se redessine quand il change (mur.ts). */
export function modeClair(): boolean {
  return document.documentElement.dataset["theme"] !== "sombre";
}

export function panneau(): string {
  return modeClair() ? PANNEAU_CLAIR : PANNEAU;
}

/** La teinte au rang donné, en tournant si le rang dépasse. */
export function teinteAuRang(rang: number): Teinte {
  const n = TEINTES.length;
  return TEINTES[((rang % n) + n) % n] ?? BLANCHE;
}
