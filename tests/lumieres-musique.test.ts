/* Le mur sur la musique : l'anneau qui l'y emmène avance d'un bond à
   chaque temps, et un toucher attend le temps suivant. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";
import { teintesDuTableau } from "../src/navigateur/lumieres/programme.ts";
import { creerSpectacle } from "../src/navigateur/lumieres/spectacle.ts";
import { sortieEteinte, type Cadence } from "../src/navigateur/lumieres/types.ts";

/** Une musique à 120 battements par minute qui compte les boules qui la suivent ; à 9 s, elle est au battement 38, dans le troisième tableau. */
function espion(): { readonly cadence: Cadence; readonly suivies: () => number } {
  let suivies = 0;
  const cadence: Cadence = {
    musicale: true,
    battement: (maintenant) => {
      suivies += 1;
      return 20 + maintenant / 500;
    },
    tableau: (k) => k,
    energie: () => 1,
    frappe: () => 1,
    claque: () => 1,
  };
  return { cadence, suivies: () => suivies };
}

describe("le mur sur la musique", () => {
  const grille = construireGrille(1440, 820, 1);
  const centre = grille.boules.find((b) => b.x === 0 && b.y === 0);
  const coin = grille.boules[0];
  const sortie = sortieEteinte();
  assert.ok(centre !== undefined && coin !== undefined);

  /** Vrai si la boule suit la cadence espionnée à cet instant. */
  function suit(spectacle: ReturnType<typeof creerSpectacle>, boule: typeof centre, maintenant: number, { suivies }: ReturnType<typeof espion>): boolean {
    const avant = suivies();
    if (boule !== undefined) spectacle.etat(boule, maintenant, sortie, grille);
    return suivies() > avant;
  }

  /** Fait tourner le mur image par image, de `depuis` à `jusqua` (ms). */
  function tourner(spectacle: ReturnType<typeof creerSpectacle>, depuis: number, jusqua: number): void {
    for (let maintenant = depuis; maintenant <= jusqua; maintenant += 1000 / 60) spectacle.avancer(maintenant, grille);
  }

  it("prend la musique sur un temps, derrière un anneau parti du centre qui avance d'un bond à chaque temps, sans changer les teintes", () => {
    const spectacle = creerSpectacle(0, false);
    const musique = espion();
    spectacle.commencer(0, grille);
    spectacle.suivre(musique.cadence, 6000);
    tourner(spectacle, 6000, 6490);
    assert.ok(!suit(spectacle, centre, 6490, musique), "pas avant le premier temps");
    tourner(spectacle, 6490, 7010);
    assert.ok(suit(spectacle, centre, 7010, musique), "le centre au deuxième temps");
    assert.ok(!suit(spectacle, coin, 7010, musique), "le coin plus tard");
    tourner(spectacle, 7010, 9010);
    assert.ok(suit(spectacle, coin, 9010, musique));
    assert.equal(spectacle.teinte(9010), teintesDuTableau(2, 0)[0]);
  });

  it("allume en blanc, sur le temps, les boules que l'anneau vient d'atteindre", () => {
    const spectacle = creerSpectacle(0, false);
    const musique = espion();
    spectacle.commencer(0, grille);
    spectacle.suivre(musique.cadence, 6000);
    tourner(spectacle, 6000, 7010);
    if (centre !== undefined) spectacle.etat(centre, 7010, sortie, grille);
    assert.ok(sortie.blanc > 0.8, `blanc ${sortie.blanc}`);
    tourner(spectacle, 7010, 7400);
    if (centre !== undefined) spectacle.etat(centre, 7400, sortie, grille);
    assert.ok(sortie.blanc < 0.3, `blanc ${sortie.blanc}`);
  });

  it("sur la musique, fait attendre le temps suivant à un toucher", () => {
    const spectacle = creerSpectacle(0, false);
    const musique = espion();
    spectacle.commencer(0, grille);
    spectacle.suivre(musique.cadence, 6000);
    tourner(spectacle, 6000, 12_200);
    const avant = spectacle.teinte(12_200);
    assert.ok(spectacle.toucher(2, 1, 12_200));
    tourner(spectacle, 12_210, 12_480);
    assert.equal(spectacle.teinte(12_480), avant, "rien ne change avant le temps");
    tourner(spectacle, 12_480, 12_520);
    assert.notEqual(spectacle.teinte(12_520), avant, "l'anneau part au temps");
    assert.ok(!spectacle.toucher(0, 0, 12_600), "un anneau par seconde au plus");
  });

  it("attend la fin de l'anneau d'un toucher, et une seconde au moins, avant de lancer celui de la musique", () => {
    const spectacle = creerSpectacle(0, false);
    const musique = espion();
    spectacle.commencer(0, grille);
    spectacle.toucher(0, 0, 6000);
    spectacle.suivre(musique.cadence, 6200);
    tourner(spectacle, 6200, 8600);
    assert.ok(!suit(spectacle, centre, 8600, musique));
    tourner(spectacle, 8600, 9100);
    assert.ok(suit(spectacle, centre, 9100, musique));
    assert.ok(!suit(spectacle, coin, 9100, musique));
  });

  it("ne lance aucun anneau si la musique s'arrête avant que le sien parte", () => {
    const spectacle = creerSpectacle(0, false);
    const musique = espion();
    spectacle.commencer(0, grille);
    spectacle.toucher(0, 0, 6000);
    spectacle.suivre(musique.cadence, 6200);
    spectacle.suivre(null, 6400);
    tourner(spectacle, 6400, 12_000);
    assert.ok(!suit(spectacle, centre, 12_000, musique));
  });

  it("reprend sa cadence quand la musique s'arrête, même au milieu d'un anneau qui attend les temps", () => {
    const spectacle = creerSpectacle(0, false);
    const musique = espion();
    spectacle.commencer(0, grille);
    spectacle.suivre(musique.cadence, 6000);
    tourner(spectacle, 6000, 7600);
    spectacle.suivre(null, 7600);
    tourner(spectacle, 7600, 11_000);
    assert.ok(!suit(spectacle, centre, 11_000, musique));
    assert.ok(!suit(spectacle, coin, 11_000, musique));
  });

  it("prend la musique tout de suite sans mouvement", () => {
    const spectacle = creerSpectacle(0, true);
    const musique = espion();
    spectacle.commencer(0, grille);
    spectacle.suivre(musique.cadence, 6000);
    assert.equal(spectacle.teinte(6000), teintesDuTableau(0, 0)[0]);
  });
});
