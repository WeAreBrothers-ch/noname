/* Le rangement des cases de la page des infos (navigateur/rangement.ts) :
   dans l'ordre de lecture, côte à côte quand elles tiennent, sans trou ni
   chevauchement, les images à leur taille. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rangerLesCases, type Place, type Taille } from "../src/navigateur/rangement.ts";

const t = (largeur: number, hauteur: number, fixe = false): Taille => ({ largeur, hauteur, fixe });

/** Les boules couvertes par chaque case : aucune ne doit l'être deux fois, ni sortir de la zone. */
function couvertes(places: readonly Place[], colonnes: number): Map<string, number> {
  const prises = new Map<string, number>();
  places.forEach((p, rang) => {
    assert.ok(p.colonne >= 0 && p.colonne + p.largeur <= colonnes, `case ${rang} hors de la zone`);
    for (let r = p.rang; r < p.rang + p.hauteur; r += 1) {
      for (let c = p.colonne; c < p.colonne + p.largeur; c += 1) {
        const cle = `${r},${c}`;
        assert.ok(!prises.has(cle), `cases ${prises.get(cle)} et ${rang} l'une sur l'autre en ${cle}`);
        prises.set(cle, rang);
      }
    }
  });
  return prises;
}

/** Un générateur pseudo-aléatoire fixe : les mêmes pages à chaque passage. */
function hasard(graine: number): () => number {
  let etat = graine;
  return () => {
    etat = (etat * 1103515245 + 12345) % 2147483648;
    return etat / 2147483648;
  };
}

describe("le rangement des cases", () => {
  it("pose la prochaine nuit, puis Réserver et Instagram l'une sur l'autre à côté d'elle", () => {
    const places = rangerLesCases([t(6, 4), t(5, 2), t(5, 2)], 11);
    assert.deepEqual(places, [
      { colonne: 0, rang: 0, largeur: 6, hauteur: 4 },
      { colonne: 6, rang: 0, largeur: 5, hauteur: 2 },
      { colonne: 6, rang: 2, largeur: 5, hauteur: 2 },
    ]);
  });

  it("met côte à côte deux cases qui tiennent sur la rangée, et passe à la suivante sinon", () => {
    const places = rangerLesCases([t(5, 3), t(6, 3), t(5, 2)], 11);
    assert.deepEqual(places.map((p) => [p.colonne, p.rang]), [[0, 0], [5, 0], [0, 3]]);
  });

  it("élargit une case qui reste seule au bout de sa rangée jusqu'au bord", () => {
    const [nuit, suivante] = rangerLesCases([t(6, 4), t(6, 2)], 11);
    assert.deepEqual(nuit, { colonne: 0, rang: 0, largeur: 11, hauteur: 4 });
    assert.deepEqual(suivante, { colonne: 0, rang: 4, largeur: 11, hauteur: 2 });
  });

  it("descend une case moins haute que sa voisine jusqu'au bas de celle-ci", () => {
    const [courte, haute, dessous] = rangerLesCases([t(5, 3), t(6, 4), t(6, 2)], 11);
    assert.equal(courte?.hauteur, 4);
    assert.equal(haute?.hauteur, 4);
    assert.equal(dessous?.rang, 4);
  });

  it("ne glisse pas une case sous sa voisine si elle dépasse le bas de la bande : elle passe dessous, et la voisine descend", () => {
    const [salsa, minutes, comedie] = rangerLesCases([t(5, 4), t(6, 3), t(5, 4)], 11);
    assert.deepEqual(comedie && [comedie.colonne, comedie.rang], [0, 4]);
    assert.equal(minutes?.hauteur, 4, "la voisine moins haute descend jusqu'au bas de la bande");
    assert.equal(salsa?.hauteur, 4, "la plus haute ne bouge pas");
  });

  it("n'élargit ni n'allonge jamais une image", () => {
    const [texte, affiche] = rangerLesCases([t(5, 3), t(2, 4, true), t(6, 2)], 11);
    assert.deepEqual(affiche, { colonne: 5, rang: 0, largeur: 2, hauteur: 4 });
    assert.equal(texte?.hauteur, 4, "le texte descend jusqu'au bas de l'affiche");
  });

  it("donne toute la largeur d'un téléphone à chaque case, l'une sous l'autre", () => {
    const places = rangerLesCases([t(5, 4), t(5, 2), t(5, 3)], 5);
    assert.deepEqual(places.map((p) => [p.colonne, p.rang, p.largeur]), [[0, 0, 5], [0, 4, 5], [0, 6, 5]]);
  });

  it("ne pose jamais deux cases l'une sur l'autre, ni hors de la zone, et garde l'ordre de lecture", () => {
    const tirage = hasard(18);
    for (let page = 0; page < 200; page += 1) {
      const colonnes = [5, 9, 11][page % 3] ?? 11;
      const tailles = Array.from({ length: 4 + Math.floor(tirage() * 10) }, () => t(2 + Math.floor(tirage() * 5), 2 + Math.floor(tirage() * 3), tirage() < 0.15));
      const places = rangerLesCases(tailles, colonnes);
      couvertes(places, colonnes);
      places.forEach((p, rang) => {
        const taille = tailles[rang];
        assert.ok(taille !== undefined && p.largeur >= Math.min(taille.largeur, colonnes) && p.hauteur >= taille.hauteur, "une case ne rétrécit jamais");
        const precedente = places[rang - 1];
        if (precedente === undefined) return;
        const apres = p.rang > precedente.rang || (p.rang === precedente.rang && p.colonne > precedente.colonne);
        assert.ok(apres, `la case ${rang} passe avant la précédente`);
      });
    }
  });

  it("ne laisse aucun trou sur une page faite de cases de cinq et six boules", () => {
    const page = [t(6, 4), t(5, 2), t(5, 2), t(5, 4), t(6, 5), t(5, 5), t(6, 2), t(6, 3), t(5, 2), t(6, 2)];
    const places = rangerLesCases(page, 11);
    const fond = Math.max(...places.map((p) => p.rang + p.hauteur));
    assert.equal(couvertes(places, 11).size, fond * 11);
  });
});
