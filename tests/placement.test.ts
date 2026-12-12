/* L'escalier de la page des infos (demande d'Eliott du 10.12.2026, d'après
   counterarchiving.xyz) : chaque bloc part d'une colonne de boules du mur,
   décalée selon une suite fixe, jamais la même que celle du bloc d'avant
   quand la place le permet (navigateur/placement.ts). */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { retraitsEnEscalier, type BlocAPlacer } from "../src/navigateur/placement.ts";

/** Des blocs dans l'ordre de la page, chacun à son rang. */
const enRang = (largeurs: readonly number[]): BlocAPlacer[] => largeurs.map((largeur, rang) => ({ largeur, rang }));

describe("l'escalier des infos", () => {
  it("garde chaque bloc dans la zone", () => {
    for (let colonnes = 5; colonnes <= 11; colonnes += 1) {
      for (let largeur = 1; largeur <= colonnes; largeur += 1) {
        const retraits = retraitsEnEscalier(enRang(Array.from({ length: 12 }, () => largeur)), colonnes, false);
        retraits.forEach((retrait, rang) => {
          assert.ok(retrait >= 0 && retrait + largeur <= colonnes, `zone ${colonnes}, largeur ${largeur}, bloc ${rang} : ${retrait}`);
        });
      }
    }
  });

  it("ne pose jamais deux blocs voisins sur la même colonne quand la place le permet", () => {
    const retraits = retraitsEnEscalier(enRang([5, 5, 5, 5, 5, 5, 5, 5]), 11, false);
    retraits.slice(1).forEach((retrait, rang) => assert.notEqual(retrait, retraits[rang], `blocs ${rang} et ${rang + 1}`));
  });

  it("suit le nombre d'or : un escalier irrégulier", () => {
    assert.deepEqual(retraitsEnEscalier(enRang([5, 5, 5, 5, 5, 5, 5, 5]), 11, false), [3, 1, 4, 2, 6, 4, 1, 5]);
  });

  it("ne bouge pas d'une fois à l'autre", () => {
    const largeurs = [6, 5, 5, 3, 5, 6, 6, 5, 6];
    assert.deepEqual(retraitsEnEscalier(enRang(largeurs), 11, false), retraitsEnEscalier(enRang(largeurs), 11, false));
  });

  it("reste à une boule de retrait au plus sur un téléphone, en alternant", () => {
    const retraits = retraitsEnEscalier(enRang([4, 4, 4, 4, 4]), 5, true);
    assert.ok(retraits.every((retrait) => retrait === 0 || retrait === 1), retraits.join(", "));
    retraits.slice(1).forEach((retrait, rang) => assert.notEqual(retrait, retraits[rang]));
  });

  it("colle au bord un bloc aussi large que la zone, ou plus large", () => {
    assert.deepEqual(retraitsEnEscalier(enRang([11]), 11, false), [0]);
    assert.deepEqual(retraitsEnEscalier(enRang([9, 9]), 9, false), [0, 0]);
    assert.deepEqual(retraitsEnEscalier(enRang([7]), 5, true), [0]);
  });

  it("ne fait bouger aucun autre bloc quand une soirée passée est cachée", () => {
    const tous = retraitsEnEscalier(enRang([5, 5, 5, 5, 5, 5, 5, 5]), 11, false);
    const sansLeTroisieme = enRang([5, 5, 5, 5, 5, 5, 5, 5]).filter((bloc) => bloc.rang !== 2);
    assert.deepEqual(retraitsEnEscalier(sansLeTroisieme, 11, false), tous.filter((_, rang) => rang !== 2));
  });

  it("écarte d'une colonne deux blocs que le retrait d'un bloc caché rapproche", () => {
    const voisins = [{ largeur: 5, rang: 1 }, { largeur: 5, rang: 6 }];
    assert.deepEqual(retraitsEnEscalier(voisins, 11, false), [1, 2]);
  });

  it("ne rend rien pour une page sans bloc", () => {
    assert.deepEqual(retraitsEnEscalier(enRang([]), 11, false), []);
  });
});
