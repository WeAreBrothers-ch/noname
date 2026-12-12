/* La musique du site, côté navigateur : la piste lue et vérifiée, la
   position dans le morceau, la cadence que le mur en tire, et l'horloge
   lissée. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validerPiste } from "../src/commun/piste.ts";
import { DUREE_TABLEAU } from "../src/navigateur/lumieres/programme.ts";
import { TABLEAUX_CALMES, TABLEAUX_VIFS } from "../src/navigateur/lumieres/tableaux-musique.ts";
import { cadenceMusicale, moyenneGlissante, positionDansLaPiste, tableauxDesPhrases, TEMPO_MAX, valeurA } from "../src/navigateur/musique/cadence-musicale.ts";
import { creerHorloge } from "../src/navigateur/musique/horloge.ts";
import { serialiserPiste } from "../src/outils/musique.ts";
import { pisteDeSynthese } from "./aides/piste.ts";

const piste = pisteDeSynthese({ bpm: 120, duree: 60, premier: 1, phrase: 3, energie: (rang) => (rang < 64 ? 0.2 : 0.9), frappe: (rang) => (rang % 4 === 3 ? 1 : 0) });

describe("la piste de musique", () => {
  it("se relit telle qu'elle a été écrite", () => {
    const relue = validerPiste(JSON.parse(serialiserPiste(piste)));
    assert.deepEqual(relue, piste);
  });

  it("refuse des battements dans le désordre, en disant lequel", () => {
    const battements = [...piste.battements];
    battements[10] = 0.2;
    assert.throws(() => validerPiste({ ...JSON.parse(serialiserPiste(piste)), battements }), /battements\[10\]/);
  });

  it("refuse un fichier son pris dans un autre dossier", () => {
    for (const fichier of ["../secret.m4a", "/piste.m4a", "piste.exe", "https://exemple.ch/a.mp3"]) {
      assert.throws(() => validerPiste({ ...JSON.parse(serialiserPiste(piste)), fichier }), /fichier/);
    }
  });

  it("refuse une énergie ou des claps qui n'ont pas une valeur par battement", () => {
    assert.throws(() => validerPiste({ ...JSON.parse(serialiserPiste(piste)), energie: [0.5] }), /energie/);
    assert.throws(() => validerPiste({ ...JSON.parse(serialiserPiste(piste)), claque: [0.5] }), /claque/);
  });

  it("refuse une piste préparée par une ancienne version, en disant de la refaire", () => {
    assert.throws(() => validerPiste({ ...JSON.parse(serialiserPiste(piste)), version: 1 }), /version doit valoir 2 : relancer npm run musique/);
  });
});

describe("la position dans le morceau", () => {
  it("avance en ligne droite d'un battement à l'autre", () => {
    assert.equal(positionDansLaPiste(piste.battements, 1), 0);
    assert.equal(positionDansLaPiste(piste.battements, 1.25), 0.5);
    assert.ok(Math.abs(positionDansLaPiste(piste.battements, 31.1) - 60.2) < 1e-9);
  });

  it("continue au tempo du bord avant le premier battement et après le dernier", () => {
    assert.equal(positionDansLaPiste(piste.battements, 0), -2);
    const dernier = piste.battements.at(-1) ?? 0;
    assert.ok(Math.abs(positionDansLaPiste(piste.battements, dernier + 1) - (piste.battements.length + 1)) < 1e-9);
  });

  it("lit une valeur entre deux battements, bornée aux deux bouts", () => {
    assert.equal(valeurA([0, 1], 0.25), 0.25);
    assert.equal(valeurA([0, 1], -3), 0);
    assert.equal(valeurA([0, 1], 9), 1);
  });

  it("lisse l'énergie sur une mesure, et sur ce qui reste aux deux bouts", () => {
    assert.deepEqual(moyenneGlissante([0, 1, 0, 1, 0, 1], 4), [0.5, 1 / 3, 0.5, 0.5, 0.5, 2 / 3]);
  });
});

describe("la cadence du mur sur la musique", () => {
  const cadence = cadenceMusicale(piste, (maintenant) => maintenant / 1000);
  const instantDuBattement = (rang: number): number => ((piste.battements[rang] ?? 0) * 1000);

  it("commence un tableau avec chaque phrase de la musique", () => {
    assert.equal(cadence.battement(instantDuBattement(piste.phrase)), DUREE_TABLEAU);
    assert.equal(cadence.battement(instantDuBattement(piste.phrase + 16)), DUREE_TABLEAU * 2);
  });

  it("donne aux phrases calmes les tableaux clairsemés, aux phrases pleines ceux qui allument le plus de boules", () => {
    assert.deepEqual(
      tableauxDesPhrases([0.1, 0.9, 0.2, 0.8, 0.15, 0.7]),
      [TABLEAUX_CALMES[0], TABLEAUX_VIFS[0], TABLEAUX_CALMES[1], TABLEAUX_VIFS[1], TABLEAUX_CALMES[2], TABLEAUX_VIFS[2]],
    );
    assert.ok(TABLEAUX_CALMES.includes(cadence.tableau(1)));
    assert.ok(TABLEAUX_VIFS.includes(cadence.tableau(6)));
    assert.ok(cadence.musicale);
  });

  it("donne à chaque temps l'énergie de la mesure qui l'entoure", () => {
    assert.ok(cadence.energie(DUREE_TABLEAU + 8) < 0.3);
    assert.ok(cadence.energie(DUREE_TABLEAU * 6) > 0.85);
  });

  it("donne à chaque temps la force de sa grosse caisse et de ses claps", () => {
    /* La phrase commence au battement 3 de la piste, où frappent la grosse caisse et le clap ; au 4, ni l'un ni l'autre. */
    assert.deepEqual([cadence.frappe(DUREE_TABLEAU), cadence.frappe(DUREE_TABLEAU + 1), cadence.frappe(DUREE_TABLEAU + 4)], [1, 0, 1]);
    assert.deepEqual([cadence.claque(DUREE_TABLEAU), cadence.claque(DUREE_TABLEAU + 1)], [1, 0]);
  });

  it(`compte un battement sur deux au-delà de ${TEMPO_MAX} battements par minute`, () => {
    const rapide = pisteDeSynthese({ bpm: 170, duree: 30 });
    const lente = cadenceMusicale(rapide, (maintenant) => maintenant / 1000);
    const parSeconde = lente.battement(11_000) - lente.battement(10_000);
    assert.ok(Math.abs(parSeconde - 170 / 120) < 1e-6, `${parSeconde} battements par seconde`);
  });
});

describe("l'horloge de la musique", () => {
  it("avance au pas de l'écran entre deux instants de lecture", () => {
    const horloge = creerHorloge();
    horloge.lire(10, 0, true);
    assert.ok(Math.abs(horloge.lire(10, 100, true) - 10.09) < 1e-9);
  });

  it("saute d'un coup quand le morceau reprend au début", () => {
    const horloge = creerHorloge();
    horloge.lire(507, 0, true);
    assert.equal(horloge.lire(0.01, 16, true), 0.01);
  });

  it("s'arrête avec la musique", () => {
    const horloge = creerHorloge();
    horloge.lire(10, 0, true);
    assert.equal(horloge.lire(10, 500, false), 10);
  });
});
