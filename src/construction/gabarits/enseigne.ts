/* L'enseigne « +21 », écrite en boules allumées sur un morceau du mur du
   club (demande d'Eliott du 16.12.2026 : « cette partie aussi doit être plus
   travaillée ») : la règle d'entrée se lit avant tout le reste. Une boule a
   la même matière que celles du mur (navigateur/lumieres/boules.ts) ; les
   boules allumées prennent le rose du site (pratique.css). Le
   dessin est caché aux lecteurs d'écran : le texte d'à côté dit l'âge. */

/** Les signes, boule par boule : « # » allumée, « . » éteinte. */
const SIGNES: Readonly<Record<string, readonly string[]>> = {
  "+": ["...", "...", ".#.", "###", ".#.", "...", "..."],
  "1": [".#.", "##.", ".#.", ".#.", ".#.", ".#.", "###"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
};

/** La case d'une boule, aux proportions du mur : un peu plus large que haute ; la boule y est un cercle parfait (21.12.2026). */
const CASE = { largeur: 100, hauteur: 94 } as const;
/** Une rangée de boules éteintes autour des signes, toujours visible. */
const MARGE = 1;
/** Le mur continue hors du cadre, pour remplir sa place quelle que soit sa forme. */
const DEBORD = 6;

interface Place {
  readonly colonne: number;
  readonly rangee: number;
}

/** Les boules allumées d'un mot, et le nombre de colonnes qu'il occupe. */
function composer(mot: string): { readonly allumees: readonly Place[]; readonly colonnes: number; readonly rangees: number } {
  const allumees: Place[] = [];
  let depart = 0;
  let rangees = 0;
  for (const lettre of mot) {
    const signe = SIGNES[lettre];
    if (signe === undefined) throw new Error(`L'enseigne ne sait pas écrire « ${lettre} ».`);
    signe.forEach((ligne, rangee) => [...ligne].forEach((point, colonne) => {
      if (point === "#") allumees.push({ colonne: depart + colonne, rangee });
    }));
    depart += (signe[0]?.length ?? 0) + 1;
    rangees = Math.max(rangees, signe.length);
  }
  return { allumees, colonnes: depart - 1, rangees };
}

/* Le verre des boules, éteintes et allumées, avec le rebord clair et le reflet
   en haut à droite : le dessin d'avant le 21.12.2026, remis à la demande
   d'Anaïs du même jour, mais aux ombres plus douces (bords moins noirs,
   comme les boules du mur). */
const MATIERE = `<defs>
<radialGradient id="enseigne-eteinte" cx="0.46" cy="0.4" r="0.55"><stop offset="0" stop-color="#23262c"/><stop offset="0.72" stop-color="#121418"/><stop offset="1" stop-color="#0e1013"/></radialGradient>
<radialGradient id="enseigne-allumee" cx="0.52" cy="0.42" r="0.6"><stop class="enseigne__coeur" offset="0"/><stop class="enseigne__coeur" offset="0.5"/><stop class="enseigne__flanc" offset="0.8"/><stop class="enseigne__bord" offset="1"/></radialGradient>
<linearGradient id="enseigne-rebord" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1e9dc" stop-opacity="0.45"/><stop offset="0.3" stop-color="#f1e9dc" stop-opacity="0"/></linearGradient>
<radialGradient id="enseigne-reflet"><stop offset="0" stop-color="#fcfcfc" stop-opacity="0.38"/><stop offset="0.5" stop-color="#fcfcfc" stop-opacity="0.16"/><stop offset="1" stop-color="#fcfcfc" stop-opacity="0"/></radialGradient>
<g id="enseigne-reflets"><circle cx="50" cy="47" r="44" fill="none" stroke="url(#enseigne-rebord)" stroke-width="1.6"/><ellipse rx="16" ry="8.8" transform="translate(66 25) rotate(36)" fill="url(#enseigne-reflet)"/></g>
<pattern id="enseigne-mur" width="${CASE.largeur}" height="${CASE.hauteur}" patternUnits="userSpaceOnUse"><circle cx="50" cy="47" r="44" fill="url(#enseigne-eteinte)"/><use href="#enseigne-reflets"/></pattern>
<g id="enseigne-boule"><circle cx="50" cy="47" r="44" fill="url(#enseigne-allumee)"/><use href="#enseigne-reflets"/></g>
</defs>`;

export function gabaritEnseigne(mot: string): string {
  const { allumees, colonnes, rangees } = composer(mot);
  const largeur = (colonnes + 2 * MARGE) * CASE.largeur;
  const hauteur = (rangees + 2 * MARGE) * CASE.hauteur;
  const mur = `<rect x="${-DEBORD * CASE.largeur}" y="${-DEBORD * CASE.hauteur}" width="${largeur + 2 * DEBORD * CASE.largeur}" height="${hauteur + 2 * DEBORD * CASE.hauteur}" fill="url(#enseigne-mur)"/>`;
  const boules = allumees.map(({ colonne, rangee }) => `<use href="#enseigne-boule" x="${(colonne + MARGE) * CASE.largeur}" y="${(rangee + MARGE) * CASE.hauteur}"/>`).join("");
  return `<svg class="enseigne" viewBox="0 0 ${largeur} ${hauteur}" aria-hidden="true" focusable="false">${MATIERE}${mur}${boules}</svg>`;
}
