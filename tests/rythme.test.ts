/* L'analyse du rythme (npm run musique), sur des batteries de synthèse dont
   on connaît chaque battement : grosse caisse sur chaque temps, clap sur le
   2 et le 4, charleston entre les temps. Et le service d'une partie de
   fichier par l'aperçu local, dont un lecteur audio a besoin. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { plageDemandee } from "../src/construction/plage.ts";
import { analyserMorceau } from "../src/outils/rythme/analyser.ts";
import { regulariser } from "../src/outils/rythme/battements.ts";
import { transformer } from "../src/outils/rythme/spectre.ts";
import { hasard } from "./aides/piste.ts";

const FREQUENCE = 22_050;

function frapper(signal: Float32Array, instant: number, duree: number, son: (n: number) => number): void {
  const debut = Math.round(instant * FREQUENCE);
  for (let n = 0; n < duree * FREQUENCE && debut + n < signal.length; n += 1) signal[debut + n] = (signal[debut + n] ?? 0) + son(n);
}

/** Une minute de batterie disco au tempo donné ; le premier battement tombe à `depart` secondes. */
function batterie(bpm: number, depart: number): Float32Array {
  const signal = new Float32Array(FREQUENCE * 60);
  const periode = 60 / bpm;
  for (let rang = 0; depart + rang * periode < 59.5; rang += 1) {
    const temps = depart + rang * periode;
    frapper(signal, temps, 0.3, (n) => 0.6 * Math.sin((2 * Math.PI * (50 + 60 * Math.exp(-n / (FREQUENCE * 0.01))) * n) / FREQUENCE) * Math.exp(-n / (FREQUENCE * 0.06)));
    if (rang % 2 === 1) frapper(signal, temps, 0.2, (n) => 0.25 * (hasard(n + rang * 7919) * 2 - 1) * Math.exp(-n / (FREQUENCE * 0.03)));
    for (const quart of [0.25, 0.5, 0.75]) {
      frapper(signal, temps + periode * quart, 0.05, (n) => (quart === 0.5 ? 0.12 : 0.05) * (hasard(n * 3 + rang) * 2 - 1) * Math.exp(-n / (FREQUENCE * 0.01)));
    }
  }
  return signal;
}

describe("l'analyse du rythme", () => {
  for (const [bpm, depart] of [[96, 1.1], [112, 0.37], [128, 0.05]] as const) {
    it(`trouve chaque battement d'une batterie à ${bpm} battements par minute, à 10 ms près`, () => {
      const periode = 60 / bpm;
      const analyse = analyserMorceau(batterie(bpm, depart), FREQUENCE);
      assert.ok(Math.abs(analyse.tempo - bpm) < 0.5, `tempo ${analyse.tempo}`);
      assert.ok(analyse.battements.length >= Math.floor((59.5 - depart) / periode) - 2);
      for (const instant of analyse.battements) {
        const ecart = instant - (depart + Math.round((instant - depart) / periode) * periode);
        assert.ok(Math.abs(ecart) < 0.01, `battement à ${instant.toFixed(3)} s, écart de ${(ecart * 1000).toFixed(1)} ms`);
      }
    });

    it(`ouvre les phrases sur un premier temps, sans clap, à ${bpm} battements par minute`, () => {
      const analyse = analyserMorceau(batterie(bpm, depart), FREQUENCE);
      const rangDuPremier = Math.round(((analyse.battements[0] ?? 0) - depart) / (60 / bpm));
      assert.equal((rangDuPremier + analyse.phrase) % 2, 0);
    });
  }

  it("range l'énergie et la grosse caisse entre 0 et 1, une valeur par battement", () => {
    const analyse = analyserMorceau(batterie(112, 0.37), FREQUENCE);
    assert.equal(analyse.energie.length, analyse.battements.length);
    assert.equal(analyse.frappe.length, analyse.battements.length);
    assert.ok([...analyse.energie, ...analyse.frappe].every((v) => v >= 0 && v <= 1));
  });

  it("refuse un morceau sans rythme", () => {
    const bruit = Float32Array.from({ length: FREQUENCE * 20 }, (_, n) => 0.1 * Math.sin(n / 40));
    assert.throws(() => analyserMorceau(bruit, FREQUENCE), /battements|tempo/);
  });

  it("remet sur la grille un battement qu'une syncope a tiré, et retire une levée irrégulière", () => {
    const grille = Array.from({ length: 20 }, (_, rang) => 10 + rang * 0.5);
    const tires = grille.map((b, rang) => (rang % 2 === 1 ? b + 0.03 : b));
    const avecLevee = [9.2, ...tires];
    const lisses = regulariser(avecLevee);
    assert.equal(lisses.length, grille.length);
    lisses.slice(4, -4).forEach((b, rang) => assert.ok(Math.abs(b - (grille[rang + 4] ?? 0) - 0.015) < 0.01, `${b}`));
  });

  it("calcule le spectre d'un son pur à sa fréquence", () => {
    const re = Float64Array.from({ length: 64 }, (_, n) => Math.cos((2 * Math.PI * 5 * n) / 64));
    const im = new Float64Array(64);
    transformer(re, im);
    const amplitudes = Array.from(re, (r, k) => Math.hypot(r, im[k] ?? 0));
    assert.ok(Math.abs((amplitudes[5] ?? 0) - 32) < 1e-9);
    assert.ok((amplitudes[7] ?? 1) < 1e-9);
  });
});

describe("une partie de fichier pour l'aperçu local", () => {
  it("sert la plage demandée, la fin d'un fichier, ou tout le fichier", () => {
    assert.deepEqual(plageDemandee("bytes=0-1", 100), { debut: 0, fin: 1 });
    assert.deepEqual(plageDemandee("bytes=50-", 100), { debut: 50, fin: 99 });
    assert.deepEqual(plageDemandee("bytes=-10", 100), { debut: 90, fin: 99 });
    assert.deepEqual(plageDemandee("bytes=90-500", 100), { debut: 90, fin: 99 });
    assert.equal(plageDemandee(undefined, 100), undefined);
    assert.equal(plageDemandee("bytes=0-1,5-9", 100), undefined);
  });

  it("refuse une plage hors du fichier", () => {
    assert.equal(plageDemandee("bytes=100-", 100), "hors du fichier");
    assert.equal(plageDemandee("bytes=9-3", 100), "hors du fichier");
    assert.equal(plageDemandee("bytes=-0", 100), "hors du fichier");
  });
});
