/* Les temps du mur, que la page reprend : les signes posés sur les infos
   changent sur eux, jamais entre deux (demande d'Eliott du 11.12.2026 :
   « les caractères y changent tout seuls »). */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";
import { creerScene } from "../src/navigateur/lumieres/scene.ts";
import { creerSpectacle } from "../src/navigateur/lumieres/spectacle.ts";
import { suivreLeMur } from "../src/navigateur/lumieres/suiveurs.ts";
import type { Cadence } from "../src/navigateur/lumieres/types.ts";

const musique: Cadence = {
  musicale: true,
  battement: (maintenant) => 7 + maintenant / 400,
  tableau: (k) => k,
  energie: () => 1,
  frappe: () => 1,
  claque: () => 1,
};

describe("les temps du mur", () => {
  it("compte les battements de sa propre cadence, deux par seconde", () => {
    const scene = creerScene(0, false);
    scene.commencer(0, construireGrille(1440, 820, 1));
    assert.equal(scene.battement(11_000) - scene.battement(10_000), 2);
  });

  it("prend les battements de la musique quand il la suit", () => {
    const spectacle = creerSpectacle(0, true);
    spectacle.commencer(0, construireGrille(1440, 820, 1));
    spectacle.suivre(musique, 1000, true);
    assert.equal(spectacle.battement(2000), musique.battement(2000));
  });

  it("prévient la page à chaque nouveau temps, jamais entre deux", () => {
    const temps: number[] = [];
    const suivi = suivreLeMur({ nom: null, autres: [], surLeTemps: (battement) => temps.push(battement) });
    for (const battement of [3.2, 3.5, 3.99, 4, 4.4, 6.1, 6.2]) suivi.afficher(0, 0, battement);
    assert.deepEqual(temps, [4, 6]);
  });
});
