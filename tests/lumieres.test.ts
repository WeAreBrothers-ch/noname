import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { approcherEclats, couleursDeLettre, eclairerLettre } from "../src/navigateur/lumieres/coulisse-eclairage.ts";
import { construireCoulisse, ecartEntreMots } from "../src/navigateur/lumieres/coulisse-grille.ts";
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

describe("le menu écrit dans le mur", () => {
  const MOTS = ["PROGRAMME", "RENDEZ-VOUS", "VENIR", "RÉSERVER"];

  it("écrit une lettre par boule, un mot par rangée, à partir de la deuxième colonne", () => {
    const grille = construireCoulisse(390, 780, MOTS, 370);
    const lettres = grille.boules.filter((b) => b.lettre !== null);
    assert.equal(lettres.length, MOTS.join("").length);
    MOTS.forEach((mot, numero) => {
      const place = grille.places[numero];
      assert.ok(place !== undefined);
      const ecrit = lettres.filter((b) => b.lettre?.mot === numero).sort((a, b) => a.col - b.col);
      assert.equal(ecrit.map((b) => b.lettre?.caractere).join(""), mot);
      assert.ok(ecrit.every((b) => b.rang === place.rang));
      assert.equal(ecrit[0]?.col, 1);
    });
  });

  it("fait tenir le mot le plus long dans la partie du mur que la page découvre", () => {
    for (const [largeur, decouverte] of [[390, 370], [1440, 1036.8]] as const) {
      const grille = construireCoulisse(largeur, 800, MOTS, decouverte);
      const fin = grille.origineX + (1 + "RENDEZ-VOUS".length) * grille.cote;
      assert.ok(fin <= decouverte, `${fin} > ${decouverte}`);
    }
  });

  it("laisse des rangées vides entre les mots quand l'écran est haut, aucune s'il est très bas", () => {
    assert.equal(ecartEntreMots(4, 20), 3);
    assert.equal(ecartEntreMots(4, 10), 2);
    assert.equal(ecartEntreMots(4, 6), 1);
    assert.equal(ecartEntreMots(4, 3), 1);
  });

  it("change la couleur des mots lettre après lettre, sauf sans mouvement", () => {
    assert.deepEqual(couleursDeLettre(1, 0, 3.5, true), [1, 1, 0]);
    const [a, b] = couleursDeLettre(0, 0, 3.05, false);
    assert.notEqual(a, b);
    assert.ok((couleursDeLettre(0, 0, 3.1, false)[2]) > (couleursDeLettre(0, 5, 3.1, false)[2]));
  });

  it("éclaire le mot visé et baisse les autres", () => {
    const eclats = [0, 0, 0];
    approcherEclats(eclats, 1, 1, false);
    assert.ok((eclats[1] ?? 0) > 0.99 && eclats[0] === 0);
    const sortie = sortieEteinte();
    const lettre = (mot: number) => ({ mot, place: 0, caractere: "A", ordre: 0 });
    eclairerLettre(lettre(1), 5, eclats, false, sortie);
    const vise = sortie.niveau;
    eclairerLettre(lettre(0), 5, eclats, false, sortie);
    assert.ok(vise > sortie.niveau);
  });
});
