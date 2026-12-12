import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bouleSousLePoint, construireGrille } from "../src/navigateur/lumieres/grille.ts";
import { allumage } from "../src/navigateur/lumieres/allumage.ts";
import { creerSpectacle } from "../src/navigateur/lumieres/spectacle.ts";
import { teintesDuTableau } from "../src/navigateur/lumieres/programme.ts";
import { sortieEteinte } from "../src/navigateur/lumieres/types.ts";

describe("la grille du grand mur", () => {
  it("met quatorze boules sur la largeur d'un écran moyen, et couvre tout le mur", () => {
    const grille = construireGrille(1440, 820, 1);
    assert.ok(Math.abs(grille.cote - 1440 / 14) < 1e-9);
    assert.ok(grille.origineX <= 0 && grille.origineX + grille.colonnes * grille.cote >= 1440);
    assert.ok(grille.origineY <= 0 && grille.origineY + grille.rangees * grille.haut >= 820);
  });

  it("garde des boules de 64 à 128 pixels, du téléphone au très grand écran", () => {
    assert.equal(construireGrille(390, 780, 1).cote, 64);
    assert.equal(construireGrille(2560, 1300, 1).cote, 128);
  });

  it("pose toujours une boule au centre exact, comme le mur dessiné en CSS", () => {
    for (const [largeur, hauteur] of [[390, 780], [1440, 820], [1366, 700], [2560, 1300]] as const) {
      const grille = construireGrille(largeur, hauteur, 1);
      assert.equal(grille.colonnes % 2, 1);
      assert.equal(grille.rangees % 2, 1);
      const centre = bouleSousLePoint(grille, largeur / 2, hauteur / 2);
      assert.deepEqual([centre.x, centre.y], [0, 0]);
    }
  });

  it("place la toile moins finement que l'écran, pour le flou d'une image vidéo", () => {
    const fine = construireGrille(1440, 820, 1);
    const floue = construireGrille(1440, 820, 0.8);
    assert.equal(floue.boules[5]?.px, (fine.boules[5]?.px ?? 0) * 0.8);
  });
});

describe("le spectacle du mur", () => {
  const grille = construireGrille(1440, 820, 1);

  it("allume chaque lampe avec un sursaut : pleine, un creux, puis pleine", () => {
    assert.equal(allumage(0), 0);
    assert.equal(allumage(0.32 * 0.35), 1);
    assert.ok(allumage(0.32 * 0.55) < 0.5);
    assert.equal(allumage(1), 1);
  });

  it("commence éteint et finit allumé, du centre vers les bords", () => {
    const spectacle = creerSpectacle(0, false);
    const sortie = sortieEteinte();
    spectacle.commencer(0, grille);
    const centre = grille.boules.find((b) => b.x === 0 && b.y === 0);
    const coin = grille.boules[0];
    assert.ok(centre !== undefined && coin !== undefined);
    spectacle.etat(centre, 0, sortie, grille);
    assert.equal(sortie.niveau, 0);
    spectacle.etat(centre, 700, sortie, grille);
    const niveauCentre = sortie.niveau;
    spectacle.etat(coin, 700, sortie, grille);
    assert.ok(niveauCentre > 0 && sortie.niveau === 0);
  });

  it("change de teinte à chaque toucher sans mouvement, mais pas plus d'une fois par seconde", () => {
    const spectacle = creerSpectacle(0, true);
    spectacle.commencer(0, grille);
    const depart = spectacle.teinte(0);
    assert.equal(spectacle.toucher(0, 0, 5000), true);
    assert.notEqual(spectacle.teinte(5000), depart);
    assert.equal(spectacle.toucher(0, 0, 5400), false);
    assert.equal(spectacle.toucher(0, 0, 6000), true);
    assert.equal(spectacle.teinte(6000), teintesDuTableau(0, 2)[0]);
  });

  it("repeint le mur derrière l'anneau du toucher, qui part du doigt et finit par couvrir tout le mur", () => {
    const spectacle = creerSpectacle(0, false);
    const sortie = sortieEteinte();
    const centre = grille.boules.find((b) => b.x === 0 && b.y === 0);
    const coin = grille.boules[0];
    assert.ok(centre !== undefined && coin !== undefined);
    spectacle.commencer(0, grille);
    spectacle.toucher(0, 0, 6000);
    spectacle.etat(centre, 6100, sortie, grille);
    assert.equal(sortie.a, teintesDuTableau(0, 1)[0]);
    spectacle.etat(coin, 6100, sortie, grille);
    assert.equal(sortie.a, teintesDuTableau(0, 0)[0]);
    spectacle.avancer(9000, grille);
    spectacle.etat(coin, 9000, sortie, grille);
    assert.equal(sortie.a, teintesDuTableau(0, 1)[0]);
  });
});

