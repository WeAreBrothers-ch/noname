/* Les cases de la page des infos se posent sur des boules entières du
   mur, sous le bouton NO NAME ; sur l'accueil, le bouton reste sur la
   boule du milieu de l'écran (navigateur/calage.ts, lumieres/grille.ts). */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calerSurLeMur,
  colonneDesCases,
  colonneDuNom,
  colonnesDesCases,
  hauteurDuCarre,
  largeurDuCarre,
  largeurDuNom,
  rangDesCases,
  rangDuNom,
} from "../src/navigateur/calage.ts";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";

/** Des écrans de bureau et de téléphone : largeur, hauteur barres dépliées, hauteur barres repliées. */
const ECRANS = [[1440, 900, 900], [1425, 780, 780], [2560, 1300, 1300], [390, 664, 750], [430, 740, 830], [768, 1024, 1024]] as const;

const presque = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
const entier = (v: number): boolean => presque(v, Math.round(v));

describe("le calage des carrés sur le mur", () => {
  it("pose les colonnes et les rangées des carrés sur celles des boules du mur", () => {
    for (const [largeur, visible, hauteur] of ECRANS) {
      const calage = calerSurLeMur(largeur, visible);
      const grille = construireGrille(largeur, hauteur, 1, visible / 2);
      assert.ok(presque(calage.cote, grille.cote) && presque(calage.haut, grille.haut));
      assert.ok(entier((calage.gauche - grille.origineX) / grille.cote), `colonnes décalées à ${largeur} px`);
      assert.ok(entier((calage.dessus - grille.origineY) / grille.haut), `rangées décalées à ${largeur} × ${visible} px`);
      assert.ok(calage.gauche >= 0 && calage.gauche < calage.cote && calage.dessus >= 0 && calage.dessus < calage.haut);
      assert.ok(calage.gauche + calage.colonnes * calage.cote <= largeur + 1e-6, "les colonnes entières tiennent dans l'écran");
    }
  });

  it("garde le bouton NO NAME sur la boule du milieu de l'écran visible", () => {
    for (const [largeur, visible] of ECRANS) {
      const calage = calerSurLeMur(largeur, visible);
      const centreX = calage.gauche + (colonneDuNom(calage) - 1 + largeurDuNom(calage) / 2) * calage.cote;
      const centreY = calage.dessus + (rangDuNom(calage, false) - 1 + 1.5) * calage.haut;
      assert.ok(presque(centreX, largeur / 2) && presque(centreY, visible / 2), `bouton décentré à ${largeur} × ${visible} px`);
    }
  });

  it("monte le bouton en haut de la page des infos, et range les cases dessous après une rangée de mur", () => {
    const telephone = calerSurLeMur(390, 664);
    assert.equal(telephone.colonnes, 5);
    assert.equal(telephone.telephone, true);
    const bureau = calerSurLeMur(1440, 900);
    assert.equal(bureau.colonnes, 13);
    assert.equal(bureau.telephone, false);
    for (const calage of [telephone, bureau]) {
      assert.equal(rangDuNom(calage, true), 2);
      assert.equal(rangDuNom(calage, false), calage.rangsAuDessus);
      /* Une rangée de mur, la gélule sur trois rangées, une rangée de mur : les cases commencent à la sixième. */
      assert.equal(rangDesCases(calage), 6);
    }
  });

  it("range les cases sur onze colonnes au plus, centrées sous le bouton", () => {
    const zones = [[390, 5, 1], [768, 11, 1], [1440, 11, 2], [2560, 11, 5]] as const;
    for (const [largeur, colonnes, premiere] of zones) {
      const calage = calerSurLeMur(largeur, 900);
      assert.equal(colonnesDesCases(calage), colonnes, `zone à ${largeur} px`);
      assert.equal(colonneDesCases(calage), premiere, `première colonne à ${largeur} px`);
      const centreDesCases = colonneDesCases(calage) - 1 + colonnesDesCases(calage) / 2;
      const centreDuNom = colonneDuNom(calage) - 1 + largeurDuNom(calage) / 2;
      assert.equal(centreDesCases, centreDuNom, `cases décentrées à ${largeur} px`);
    }
  });

  it("couche la gélule NO NAME sur cinq boules, ou sur toutes celles d'un écran trop étroit", () => {
    assert.equal(largeurDuNom(calerSurLeMur(1440, 900)), 5);
    assert.equal(largeurDuNom(calerSurLeMur(390, 664)), 5);
    const etroit = calerSurLeMur(280, 560);
    assert.equal(etroit.colonnes, 3);
    assert.equal(largeurDuNom(etroit), 3);
    assert.equal(colonneDuNom(etroit), 1);
  });

  it("garde les largeurs voulues sur onze colonnes, et donne toute la largeur d'un téléphone à une case de texte", () => {
    const bureau = calerSurLeMur(1440, 900);
    assert.deepEqual([6, 5, 3].map((voulue) => largeurDuCarre(voulue, bureau)), [6, 5, 3]);
    const telephone = calerSurLeMur(390, 664);
    assert.deepEqual([6, 5, 3].map((voulue) => largeurDuCarre(voulue, telephone)), [5, 5, 5]);
    assert.equal(largeurDuCarre(2, telephone, true), 2, "une affiche garde sa largeur");
  });

  it("réduit les largeurs dans la même proportion sur une zone plus étroite : deux voisines le restent", () => {
    const etroit = calerSurLeMur(600, 800);
    assert.equal(colonnesDesCases(etroit), 9);
    assert.equal(etroit.telephone, false);
    assert.equal(largeurDuCarre(6, etroit) + largeurDuCarre(5, etroit), 9);
    assert.equal(largeurDuCarre(3, etroit), 3, "jamais moins de trois boules");
  });

  it("agrandit une case dont le texte déborde, jeu compris, sans compter un pixel d'arrondi", () => {
    const calage = calerSurLeMur(1440, 900);
    const deuxRangs = calage.haut * 2 - calage.jeu;
    assert.ok(calage.jeu > 0);
    assert.equal(hauteurDuCarre(2, deuxRangs, calage), 2);
    assert.equal(hauteurDuCarre(2, Math.ceil(deuxRangs), calage), 2);
    assert.equal(hauteurDuCarre(2, deuxRangs + 12, calage), 3);
    assert.equal(hauteurDuCarre(3, 40, calage), 3);
  });
});
