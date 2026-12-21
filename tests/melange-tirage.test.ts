/* Le tirage du mélange (demande d'Eliott du 10.12.2026, d'après
   counterarchiving.xyz : « brouillé puis net ») : sur chaque lettre, zéro,
   une ou deux frappes de machine à écrire, dans les teintes du mur, qui
   s'effacent avant la fin du mélange. Puis, le 11.12.2026 : « que certains
   caractères restent […] et les caractères y changent tout seuls » : une
   lettre sur cinq environ garde une frappe, hors des liens, et change de signe et de
   couleur sur les temps du mur (navigateur/melange/tirage.ts). */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aChanger, DUREE_DU_MELANGE, NOMBRE_DE_TEINTES, refrapper, SIGNES, tirerLesFrappes, type Frappe, type LettreATirer } from "../src/navigateur/melange/tirage.ts";

/** Un hasard qu'on peut rejouer : le même nombre de départ donne la même suite (mulberry32). */
function hasardAGraine(graine: number): () => number {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Des lettres, toutes hors des liens sauf indication contraire. */
function aTirer(texte: string, gardable = true): LettreATirer[] {
  return [...texte].map((caractere) => ({ caractere, gardable }));
}

const LETTRES = aTirer("Ce jeudi 11.12, 22h–04h. Réserver : 077 410 19 91 ".repeat(40));

function frappesParLettre(frappes: readonly Frappe[], total: number): number[] {
  const nombres = Array.from({ length: total }, () => 0);
  frappes.forEach((frappe) => {
    nombres[frappe.lettre] = (nombres[frappe.lettre] ?? 0) + 1;
  });
  return nombres;
}

describe("le tirage du mélange", () => {
  it("ne frappe jamais un espace, même insécable ou fine", () => {
    const caracteres = aTirer("a \u00a0\u202f\nb");
    const frappes = tirerLesFrappes(caracteres, hasardAGraine(1));
    assert.ok(frappes.every((frappe) => frappe.lettre === 0 || frappe.lettre === 5), JSON.stringify(frappes.map((f) => f.lettre)));
  });

  it("frappe chaque lettre zéro, une ou deux fois, et en laisse environ une sur cinq", () => {
    const pleines = LETTRES.map(({ caractere }, rang) => (/\s/.test(caractere) ? -1 : rang)).filter((rang) => rang >= 0);
    const nombres = frappesParLettre(tirerLesFrappes(LETTRES, hasardAGraine(7)), LETTRES.length);
    assert.ok(pleines.every((rang) => [0, 1, 2].includes(nombres[rang] ?? -1)));
    const sansFrappe = pleines.filter((rang) => nombres[rang] === 0).length / pleines.length;
    assert.ok(sansFrappe > 0.15 && sansFrappe < 0.25, `part sans frappe : ${sansFrappe.toFixed(3)}`);
  });

  it("prend ses signes dans la machine à écrire du club, et ses teintes dans le mur", () => {
    assert.deepEqual([...SIGNES], ["!", "?", "#", "*", "/", "«", "»", "-"]);
    assert.equal(NOMBRE_DE_TEINTES, 3);
    const frappes = tirerLesFrappes(LETTRES, hasardAGraine(3));
    assert.ok(frappes.length > 0);
    for (const frappe of frappes) {
      assert.ok(SIGNES.includes(frappe.signe), frappe.signe);
      assert.ok(Number.isInteger(frappe.teinte) && frappe.teinte >= 0 && frappe.teinte < NOMBRE_DE_TEINTES, String(frappe.teinte));
    }
  });

  it("efface chaque frappe entre 120 ms et la fin du mélange, à 900 ms", () => {
    assert.equal(DUREE_DU_MELANGE, 900);
    for (const frappe of tirerLesFrappes(LETTRES, hasardAGraine(11))) {
      assert.ok(frappe.efface >= 120 && frappe.efface <= DUREE_DU_MELANGE, String(frappe.efface));
    }
  });

  it("décale chaque frappe de 6 % de la taille du texte au plus, comme une frappe imprécise", () => {
    for (const frappe of tirerLesFrappes(LETTRES, hasardAGraine(5))) {
      assert.ok(Math.abs(frappe.dx) <= 0.06 && Math.abs(frappe.dy) <= 0.06, `${frappe.dx}, ${frappe.dy}`);
    }
  });

  it("ne donne jamais la même teinte aux deux frappes d'une même lettre", () => {
    const frappes = tirerLesFrappes(LETTRES, hasardAGraine(9));
    const parLettre = new Map<number, number[]>();
    frappes.forEach((frappe) => parLettre.set(frappe.lettre, [...(parLettre.get(frappe.lettre) ?? []), frappe.teinte]));
    const doubles = [...parLettre.values()].filter((teintes) => teintes.length === 2);
    assert.ok(doubles.length > 0);
    assert.ok(doubles.every(([a, b]) => a !== b));
  });

  it("donne le même mélange pour le même hasard", () => {
    assert.deepEqual(tirerLesFrappes(LETTRES, hasardAGraine(42)), tirerLesFrappes(LETTRES, hasardAGraine(42)));
  });

  it("ne rend rien sans lettre", () => {
    assert.deepEqual(tirerLesFrappes([], hasardAGraine(1)), []);
  });

  it("garde une frappe sur environ une lettre sur cinq, une seule par lettre, jamais dans un lien", () => {
    const melees = [...aTirer("Réserver au ".repeat(60)), ...aTirer("077 410 19 91 ".repeat(60), false)];
    const frappes = tirerLesFrappes(melees, hasardAGraine(13));
    const restent = frappes.filter((frappe) => frappe.reste);
    const lettresPleines = melees.filter(({ caractere, gardable }) => gardable && !/\s/.test(caractere)).length;
    const part = restent.length / lettresPleines;
    assert.ok(part > 0.15 && part < 0.25, `part qui reste : ${part.toFixed(3)}`);
    assert.ok(restent.every((frappe) => melees[frappe.lettre]?.gardable === true));
    assert.equal(new Set(restent.map((frappe) => frappe.lettre)).size, restent.length);
  });

  it("refrappe une trace : un autre signe, une autre teinte, à la même place", () => {
    const hasard = hasardAGraine(21);
    for (const frappe of tirerLesFrappes(LETTRES, hasardAGraine(17)).filter((f) => f.reste)) {
      const nouvelle = refrapper(frappe, hasard);
      assert.notEqual(nouvelle.signe, frappe.signe);
      assert.notEqual(nouvelle.teinte, frappe.teinte);
      assert.ok(SIGNES.includes(nouvelle.signe));
      assert.ok(nouvelle.teinte >= 0 && nouvelle.teinte < NOMBRE_DE_TEINTES);
      assert.deepEqual({ ...nouvelle, signe: frappe.signe, teinte: frappe.teinte }, frappe);
    }
  });

  it("change environ un tiers des traces à chaque temps, chacune au plus une fois", () => {
    const hasard = hasardAGraine(4);
    let total = 0;
    for (let temps = 0; temps < 200; temps += 1) {
      const rangs = aChanger(30, hasard);
      assert.equal(new Set(rangs).size, rangs.length);
      assert.ok(rangs.every((rang) => Number.isInteger(rang) && rang >= 0 && rang < 30));
      total += rangs.length;
    }
    const part = total / (200 * 30);
    assert.ok(part > 0.28 && part < 0.39, `part changée : ${part.toFixed(3)}`);
    assert.deepEqual(aChanger(0, hasard), []);
  });
});
