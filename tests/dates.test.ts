import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dateChiffres, dateLausanne, dateLongue, jourEtMois, estDateLocale, estHeure, finDeNuit, heureClub,
  instantLausanne, jourSemaine, plageHoraire,
} from "../src/commun/dates.ts";

describe("dates à l'heure de Lausanne", () => {
  it("refuse les dates qui n'existent pas", () => {
    assert.equal(estDateLocale("2026-02-29"), false);
    assert.equal(estDateLocale("2028-02-29"), true);
    assert.equal(estDateLocale("2026-13-01"), false);
    assert.equal(estDateLocale("3.12.2026"), false);
  });

  it("refuse les heures mal écrites", () => {
    assert.equal(estHeure("22:00"), true);
    assert.equal(estHeure("24:00"), false);
    assert.equal(estHeure("9:00"), false);
  });

  it("place une heure de Lausanne au bon instant, hiver comme été", () => {
    assert.equal(instantLausanne("2026-12-03", "22:00").toISOString(), "2026-12-03T21:00:00.000Z");
    assert.equal(instantLausanne("2026-07-03", "22:00").toISOString(), "2026-07-03T20:00:00.000Z");
  });

  it("donne la date de Lausanne, pas celle du serveur", () => {
    assert.equal(dateLausanne(new Date("2026-12-03T23:30:00Z")), "2026-12-04");
    assert.equal(dateLausanne(new Date("2026-12-03T22:59:00Z")), "2026-12-03");
  });

  it("connaît le jour de la semaine (lundi = 1)", () => {
    assert.equal(jourSemaine("2026-12-03"), 4);
    assert.equal(jourSemaine("2026-12-06"), 7);
  });
});

describe("fin de nuit", () => {
  it("une nuit 22h–04h finit le lendemain", () => {
    assert.equal(finDeNuit("2026-12-03", "22:00", "04:00").toISOString(), "2026-12-04T03:00:00.000Z");
  });

  it("une soirée 20h30–23h finit le jour même", () => {
    assert.equal(finDeNuit("2026-12-10", "20:30", "23:00").toISOString(), "2026-12-10T22:00:00.000Z");
  });

  it("sans fermeture, la nuit finit à 5h le lendemain", () => {
    assert.equal(finDeNuit("2026-12-04", "22:00", undefined).toISOString(), "2026-12-05T04:00:00.000Z");
  });

  it("traverse le passage à l'heure d'hiver", () => {
    assert.equal(finDeNuit("2026-10-24", "22:00", "05:00").toISOString(), "2026-10-25T04:00:00.000Z");
  });
});

describe("dates écrites comme le club", () => {
  it("écrit la date en grand de la prochaine nuit", () => {
    assert.equal(jourEtMois("2026-12-03"), "03.12");
  });

  it("écrit la date longue, avec « 1er »", () => {
    assert.equal(dateLongue("2026-12-03"), "jeudi 3 décembre");
    assert.equal(dateLongue("2027-01-01"), "vendredi 1er janvier");
  });

  it("écrit la date en chiffres", () => {
    assert.equal(dateChiffres("2026-12-03"), "03.12.2026");
  });

  it("écrit les heures et les plages", () => {
    assert.equal(heureClub("00:00"), "00h");
    assert.equal(heureClub("20:30"), "20h30");
    assert.equal(plageHoraire("22:00", "04:00"), "22h–04h");
    assert.equal(plageHoraire("22:00", undefined), "dès 22h");
  });
});
