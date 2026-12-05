/* Le mur ne clignote jamais plus de trois fois par seconde (WCAG 2.3.1,
   seuil général des éclats ; retour d'Eliott du 30.11.2026, « trop
   épileptique… ça fait mal à la tête »). On rejoue le spectacle image par
   image, on calcule la luminance de chaque boule comme le navigateur la
   compose, puis on compte les sursauts : un éclat est une paire de
   changements opposés de 10 % de la luminance ou plus. On compte boule par
   boule (plus sévère que la règle, une boule étant plus petite que la zone
   qu'elle vise), puis par blocs de 2 × 2 et 3 × 3 boules, qui couvrent le
   quart d'un champ de vision de 10° à distance d'écran ou plus. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";
import { creerSpectacle, INTERVALLE_TOUCHER_MS } from "../src/navigateur/lumieres/spectacle.ts";
import { BLANCHE, PANNEAU, TEINTES, teinteAuRang } from "../src/navigateur/lumieres/teintes.ts";
import { sortieEteinte, type Sortie } from "../src/navigateur/lumieres/types.ts";

const IMAGES_PAR_SECONDE = 60;
const SEUIL = 0.1;
/** Un éclat = deux changements opposés : plus de trois éclats, c'est huit changements ou plus dans une seconde. */
const CHANGEMENTS_PERMIS = 7;

/** Luminance relative approchée d'une couleur OKLCH : le cube de sa clarté. */
const luminance = (clarte: number): number => clarte ** 3;
const encoder = (y: number): number => y ** (1 / 2.2);
const CLARTE_PANNEAU = Number(/oklch\(([\d.]+)/.exec(PANNEAU)?.[1] ?? "0");

/** Les couches posées comme poserBoule les pose, composées comme sur une toile (valeurs encodées). */
function luminanceDeBoule(sortie: Sortie): number {
  const partB = sortie.niveau * sortie.melange;
  const partA = sortie.melange > 0.999 ? 0 : (sortie.niveau * (1 - sortie.melange)) / (1 - partB);
  const poser = (dessous: number, clarte: number, opacite: number): number => {
    const alpha = Math.min(1, Math.max(0, opacite));
    return dessous * (1 - alpha) + encoder(luminance(clarte)) * alpha;
  };
  let valeur = encoder(luminance(CLARTE_PANNEAU));
  valeur = poser(valeur, teinteAuRang(sortie.a).clarte, partA);
  valeur = poser(valeur, teinteAuRang(sortie.b).clarte, partB);
  valeur = poser(valeur, BLANCHE.clarte, sortie.blanc);
  return valeur ** 2.2;
}

/** Les instants (en images) où la luminance change de sens d'au moins SEUIL. */
function changements(serie: readonly number[]): number[] {
  const instants: number[] = [];
  let bas = serie[0] ?? 0;
  let haut = bas;
  let sens = 0;
  serie.forEach((y, image) => {
    bas = Math.min(bas, y);
    haut = Math.max(haut, y);
    if (sens !== 1 && y - bas >= SEUIL) {
      instants.push(image);
      sens = 1;
      bas = y;
      haut = y;
    } else if (sens !== -1 && haut - y >= SEUIL) {
      instants.push(image);
      sens = -1;
      bas = y;
      haut = y;
    }
  });
  return instants;
}

/** Le plus grand nombre de changements dans une même seconde. */
function pireSeconde(instants: readonly number[]): number {
  let pire = 0;
  let debut = 0;
  instants.forEach((instant, fin) => {
    while ((instants[debut] ?? instant) <= instant - IMAGES_PAR_SECONDE) debut += 1;
    pire = Math.max(pire, fin - debut + 1);
  });
  return pire;
}

/** Rejoue le mur et renvoie la luminance de chaque boule, image par image. */
function rejouer(secondes: number, touchers: readonly number[] = []): { series: number[][]; colonnes: number; rangees: number } {
  const grille = construireGrille(1440, 820, 1);
  const spectacle = creerSpectacle(0, false);
  const sortie = sortieEteinte();
  const series = grille.boules.map(() => [] as number[]);
  spectacle.commencer(0, grille);
  const aToucher = [...touchers];
  for (let image = 0; image < secondes * IMAGES_PAR_SECONDE; image += 1) {
    const maintenant = (image / IMAGES_PAR_SECONDE) * 1000;
    while ((aToucher[0] ?? Number.POSITIVE_INFINITY) <= maintenant) {
      spectacle.toucher(0, 0, aToucher.shift() ?? maintenant);
    }
    spectacle.avancer(maintenant, grille);
    grille.boules.forEach((boule, rang) => {
      spectacle.etat(boule, maintenant, sortie, grille);
      series[rang]?.push(luminanceDeBoule(sortie));
    });
  }
  return { series, colonnes: grille.colonnes, rangees: grille.rangees };
}

function pireBoule(series: readonly number[][]): number {
  return Math.max(...series.map((serie) => pireSeconde(changements(serie))));
}

function pireBloc({ series, colonnes, rangees }: ReturnType<typeof rejouer>, taille: number): number {
  const cote = Array.from({ length: taille }, (_, n) => n);
  let pire = 0;
  for (let rang = 0; rang + taille <= rangees; rang += 1) {
    for (let col = 0; col + taille <= colonnes; col += 1) {
      const membres = cote.flatMap((dy) => cote.map((dx) => series[(rang + dy) * colonnes + col + dx] ?? []));
      const moyenne = (membres[0] ?? []).map((_, image) => membres.reduce((somme, serie) => somme + (serie[image] ?? 0), 0) / membres.length);
      pire = Math.max(pire, pireSeconde(changements(moyenne)));
    }
  }
  return pire;
}

/* Le programme complet : l'allumage, puis les six tableaux de seize battements (48 s), et le retour au premier. */
const DUREE_PROGRAMME = 3 + (TEINTES.length * 16) / 2 + 2;

describe("le mur ne clignote jamais plus de trois fois par seconde", () => {
  const spectacle = rejouer(DUREE_PROGRAMME);

  it("sur une boule, de l'allumage à la fin du programme", () => {
    assert.ok(pireBoule(spectacle.series) <= CHANGEMENTS_PERMIS, `${pireBoule(spectacle.series)} changements dans une seconde`);
  });

  it("sur un bloc de 2 × 2 ou de 3 × 3 boules", () => {
    for (const taille of [2, 3]) {
      const pire = pireBloc(spectacle, taille);
      assert.ok(pire <= CHANGEMENTS_PERMIS, `${pire} changements dans une seconde, blocs de ${taille}`);
    }
  });

  it("même quand on touche le mur aussi vite que possible", () => {
    const touchers = Array.from({ length: 40 }, (_, n) => 2000 + n * 250);
    const touche = rejouer(14, touchers);
    assert.ok(pireBoule(touche.series) <= CHANGEMENTS_PERMIS, `${pireBoule(touche.series)} changements dans une seconde`);
    for (const taille of [2, 3]) assert.ok(pireBloc(touche, taille) <= CHANGEMENTS_PERMIS, `${pireBloc(touche, taille)} changements, blocs de ${taille}`);
    assert.equal(INTERVALLE_TOUCHER_MS, 1000);
  });
});
