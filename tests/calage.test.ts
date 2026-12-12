/* Les blocs de la page des infos se posent sur des boules entières du
   mur, sous le bouton NO NAME ; sur l'accueil, le bouton reste sur la
   boule du milieu de l'écran (navigateur/calage.ts, lumieres/grille.ts). */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calerSurLeMur,
  colonneDesBlocs,
  colonneDuNom,
  colonnesDesBlocs,
  hauteurDuBloc,
  margeDuBord,
  largeurDuBloc,
  largeurDuNom,
  rangDesBlocs,
  rangDuNom,
} from "../src/navigateur/calage.ts";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";

/** Des écrans de bureau et de téléphone : largeur, hauteur barres dépliées, hauteur barres repliées. */
const ECRANS = [[1440, 900, 900], [1425, 780, 780], [2560, 1300, 1300], [390, 664, 750], [430, 740, 830], [768, 1024, 1024]] as const;

const presque = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
const entier = (v: number): boolean => presque(v, Math.round(v));

describe("le calage des blocs sur le mur", () => {
  it("pose les colonnes et les rangées des blocs sur celles des boules du mur", () => {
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

  it("monte le bouton en haut de la page des infos, et pose les blocs dessous après une rangée de mur", () => {
    const telephone = calerSurLeMur(390, 664);
    assert.equal(telephone.colonnes, 5);
    assert.equal(telephone.telephone, true);
    const bureau = calerSurLeMur(1440, 900);
    assert.equal(bureau.colonnes, 13);
    assert.equal(bureau.telephone, false);
    for (const calage of [telephone, bureau]) {
      assert.equal(rangDuNom(calage, true), 2);
      assert.equal(rangDuNom(calage, false), calage.rangsAuDessus);
      /* Une rangée de mur, la gélule sur trois rangées, une rangée de mur : les blocs commencent à la sixième. */
      assert.equal(rangDesBlocs(calage), 6);
    }
  });

  it("pose les blocs sur onze colonnes au plus, centrées sous le bouton", () => {
    const zones = [[390, 5, 1], [768, 11, 1], [1440, 11, 2], [2560, 11, 5]] as const;
    for (const [largeur, colonnes, premiere] of zones) {
      const calage = calerSurLeMur(largeur, 900);
      assert.equal(colonnesDesBlocs(calage), colonnes, `zone à ${largeur} px`);
      assert.equal(colonneDesBlocs(calage), premiere, `première colonne à ${largeur} px`);
      const centreDesBlocs = colonneDesBlocs(calage) - 1 + colonnesDesBlocs(calage) / 2;
      const centreDuNom = colonneDuNom(calage) - 1 + largeurDuNom(calage) / 2;
      assert.equal(centreDesBlocs, centreDuNom, `blocs décentrés à ${largeur} px`);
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

  it("garde les largeurs voulues sur onze colonnes, et laisse sur un téléphone une boule pour le retrait", () => {
    const bureau = calerSurLeMur(1440, 900);
    assert.deepEqual([6, 5, 3].map((voulue) => largeurDuBloc(voulue, bureau)), [6, 5, 3]);
    const telephone = calerSurLeMur(390, 664);
    assert.deepEqual([6, 5, 3].map((voulue) => largeurDuBloc(voulue, telephone)), [4, 4, 4]);
    assert.equal(largeurDuBloc(2, telephone, true), 2, "une affiche garde sa largeur");
    assert.equal(largeurDuBloc(4, calerSurLeMur(280, 560)), 3, "un écran de trois colonnes : toute la largeur");
  });

  it("réduit les largeurs dans la même proportion sur une zone plus étroite, jamais sous trois boules", () => {
    const etroit = calerSurLeMur(600, 800);
    assert.equal(colonnesDesBlocs(etroit), 9);
    assert.equal(etroit.telephone, false);
    assert.deepEqual([6, 5, 3].map((voulue) => largeurDuBloc(voulue, etroit)), [5, 4, 3]);
  });

  it("compte les rangées d'un bloc sur son texte, sans compter un pixel d'arrondi", () => {
    const calage = calerSurLeMur(1440, 900);
    assert.equal(hauteurDuBloc(1, calage.haut * 2, calage), 2);
    assert.equal(hauteurDuBloc(1, Math.ceil(calage.haut * 2), calage), 2);
    assert.equal(hauteurDuBloc(1, calage.haut * 2 + 12, calage), 3);
    assert.equal(hauteurDuBloc(1, 10, calage), 1);
    assert.equal(hauteurDuBloc(3, 40, calage), 3, "une image garde ses rangées");
  });

  it("n'a plus de jeu autour des blocs : ils sont posés sur le mur, sans cadre", () => {
    assert.equal("jeu" in calerSurLeMur(1440, 900), false);
  });

  it("ne colle jamais le texte au bord de l'écran : un rem de marge au moins, mur compris", () => {
    assert.equal(margeDuBord(calerSurLeMur(320, 700)), 16);
    for (let largeur = 280; largeur <= 1600; largeur += 1) {
      const calage = calerSurLeMur(largeur, 800);
      const toucheLeBord = colonnesDesBlocs(calage) === calage.colonnes;
      const marge = margeDuBord(calage);
      assert.ok(marge >= 0, `${largeur} px : ${marge}`);
      if (toucheLeBord) assert.ok(calage.gauche + marge >= 16 - 1e-9, `${largeur} px : bord ${calage.gauche} + marge ${marge}`);
      else assert.equal(marge, 0, `${largeur} px : la zone ne touche pas le bord`);
    }
  });
});
