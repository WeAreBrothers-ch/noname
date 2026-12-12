/* Les anneaux du bouton NO NAME suivent la gélule (demandes d'Eliott du
   09.12.2026) : sous elle, rien ne s'allume ; le premier anneau la touche
   tout autour, avec les boules à moitié cachées au-dessus et au-dessous
   d'elle, et ses coins sont coupés comme ses bouts sont ronds. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";
import { anneauDuBouton } from "../src/navigateur/lumieres/rayons.ts";
import type { BouleMur } from "../src/navigateur/lumieres/types.ts";

const GRILLE = construireGrille(1440, 900, 1);
const MILIEU = { x: 0, y: 0 };

/** La boule à `x` colonnes et `y` rangées de la boule du milieu du mur. */
function boule(x: number, y: number): BouleMur {
  const trouvee = GRILLE.boules.find((b) => Math.abs(b.x - x) < 1e-6 && Math.abs(b.y - y) < 1e-6);
  assert.ok(trouvee !== undefined, `pas de boule en ${x}, ${y}`);
  return trouvee;
}

const anneau = (x: number, y: number, source = MILIEU): number => anneauDuBouton(boule(x, y), source);

describe("les anneaux du bouton NO NAME", () => {
  it("n'allument aucune des cinq boules que la gélule couvre en entier", () => {
    for (let x = -2; x <= 2; x += 1) assert.ok(anneau(x, 0) < 0, `boule ${x}, 0 allumée sous le bouton`);
  });

  it("touchent la gélule tout autour au premier anneau, boules à moitié cachées comprises", () => {
    const autour = [[3, 0], [-3, 0], [0, 1], [0, -1], [2, 1], [-2, -1], [3, 1], [-3, -1]] as const;
    for (const [x, y] of autour) assert.equal(anneau(x, y), 0, `boule ${x}, ${y}`);
  });

  it("arrondissent leurs coins : la boule en diagonale du coin passe à l'anneau d'après", () => {
    for (const [x, y] of [[0, 2], [4, 0], [3, 2], [4, 1], [-4, -1]] as const) assert.equal(anneau(x, y), 1, `boule ${x}, ${y}`);
    assert.equal(anneau(4, 2), 2);
  });

  it("allument pareil les boules à moitié cachées au-dessus et au-dessous, même un peu à côté du milieu", () => {
    for (const decalage of [-0.05, -0.01, 0, 0.01, 0.05]) {
      const source = { x: decalage, y: decalage };
      for (const x of [-2, -1, 0, 1, 2]) {
        assert.equal(anneau(x, -1, source), 0, `boule ${x}, -1 à ${decalage}`);
        assert.equal(anneau(x, 1, source), 0, `boule ${x}, 1 à ${decalage}`);
      }
    }
  });

  it("suivent le bouton quand la page défile", () => {
    assert.equal(anneau(0, -3, { x: 0, y: -2 }), 0);
    assert.ok(anneau(0, -2, { x: 0, y: -2 }) < 0);
  });
});
