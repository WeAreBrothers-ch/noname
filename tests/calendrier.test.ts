import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  joursOuverture, lireFrequence, nuitsDuProgramme, prochaineNuit, prochaineOccurrence, regleEnFrancais, soireesAVenir, soireesPassees,
} from "../src/commun/calendrier.ts";
import type { Horaire, Soiree } from "../src/commun/types.ts";

const HORAIRES: Horaire[] = [
  { jour: 4, ouverture: "22:00", fermeture: "04:00" },
  { jour: 5, ouverture: "22:00", fermeture: "05:00" },
  { jour: 6, ouverture: "22:00", fermeture: "05:00" },
];

function soiree(id: string, date: string, ouverture = "22:00", fermeture?: string): Soiree {
  return { id, nom: `Soirée ${id}`, date, ouverture, ...(fermeture === undefined ? {} : { fermeture }) };
}

describe("prochaine nuit", () => {
  it("un dimanche, annonce le jeudi suivant", () => {
    const nuit = prochaineNuit(HORAIRES, [], new Date("2026-11-29T12:00:00Z"));
    assert.equal(nuit?.date, "2026-12-03");
    assert.equal(nuit?.soiree, undefined);
  });

  it("pendant la nuit de vendredi, à 2h du matin, reste sur vendredi", () => {
    const nuit = prochaineNuit(HORAIRES, [], new Date("2026-12-05T01:00:00Z"));
    assert.equal(nuit?.date, "2026-12-04");
  });

  it("à 5h01 le samedi matin, passe au samedi soir", () => {
    const nuit = prochaineNuit(HORAIRES, [], new Date("2026-12-05T04:01:00Z"));
    assert.equal(nuit?.date, "2026-12-05");
  });

  it("une soirée annoncée un mercredi passe avant le jeudi habituel", () => {
    const nuit = prochaineNuit(HORAIRES, [soiree("a", "2026-12-02")], new Date("2026-11-29T12:00:00Z"));
    assert.equal(nuit?.date, "2026-12-02");
    assert.equal(nuit?.soiree?.id, "a");
  });

  it("une soirée un jour d'ouverture remplace la nuit habituelle", () => {
    const nuit = prochaineNuit(HORAIRES, [soiree("b", "2026-12-03", "23:00", "05:00")], new Date("2026-11-29T12:00:00Z"));
    assert.equal(nuit?.soiree?.id, "b");
    assert.equal(nuit?.ouverture, "23:00");
  });

  it("sans horaires ni soirée, ne promet rien", () => {
    assert.equal(prochaineNuit([], [], new Date("2026-11-29T12:00:00Z")), undefined);
  });
});

describe("soirées à venir et passées", () => {
  const liste = [soiree("tard", "2026-12-12"), soiree("tot", "2026-12-04"), soiree("finie", "2026-11-27", "22:00", "04:00")];
  const maintenant = new Date("2026-11-29T12:00:00Z");

  it("garde les soirées à venir, de la plus proche à la plus lointaine", () => {
    assert.deepEqual(soireesAVenir(liste, maintenant).map((s) => s.id), ["tot", "tard"]);
  });

  it("garde une soirée jusqu'à sa fermeture", () => {
    const pendant = new Date("2026-11-28T02:00:00Z");
    assert.deepEqual(soireesAVenir(liste, pendant).map((s) => s.id), ["finie", "tot", "tard"]);
  });

  it("range les soirées passées de la plus récente à la plus ancienne", () => {
    assert.deepEqual(soireesPassees(liste, new Date("2026-12-20T12:00:00Z")).map((s) => s.id), ["tard", "tot", "finie"]);
  });
});

describe("règles écrites en français", () => {
  it("écrit les fréquences", () => {
    assert.equal(regleEnFrancais({ type: "hebdomadaire", jour: 5 }), "chaque vendredi");
    assert.equal(regleEnFrancais({ type: "mensuelle", rang: 2, jour: 4 }), "le 2e jeudi du mois");
    assert.equal(regleEnFrancais({ type: "mensuelle", rang: 1, jour: 6 }), "le 1er samedi du mois");
    assert.equal(regleEnFrancais({ type: "mensuelle", rang: "dernier", jour: 5 }), "le dernier vendredi du mois");
  });

  it("regroupe les jours d'ouverture", () => {
    assert.equal(joursOuverture(HORAIRES), "jeudi, vendredi et samedi");
    assert.equal(joursOuverture([HORAIRES[1] as Horaire]), "vendredi");
  });
});

describe("nuits du programme", () => {
  it("liste les soirs habituels des deux prochaines semaines, une soirée prenant la place du soir habituel", () => {
    const nuits = nuitsDuProgramme(HORAIRES, [soiree("b", "2026-12-03", "23:00", "05:00")], new Date("2026-11-29T12:00:00Z"));
    assert.deepEqual(nuits.map((n) => n.date), ["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-10", "2026-12-11", "2026-12-12"]);
    assert.equal(nuits[0]?.soiree?.id, "b");
  });

  it("garde une soirée annoncée plus loin que deux semaines", () => {
    const nuits = nuitsDuProgramme([], [soiree("loin", "2027-02-12")], new Date("2026-11-29T12:00:00Z"));
    assert.deepEqual(nuits.map((n) => n.date), ["2027-02-12"]);
  });

  it("garde la nuit en cours après minuit", () => {
    const nuits = nuitsDuProgramme(HORAIRES, [], new Date("2026-12-05T01:00:00Z"));
    assert.equal(nuits[0]?.date, "2026-12-04");
  });
});

describe("prochaine date d'un rendez-vous", () => {
  const salsa = { frequence: { type: "mensuelle", rang: 2, jour: 4 }, ouverture: "20:30", fermeture: "00:00" } as const;

  it("trouve le 2e jeudi du mois", () => {
    assert.equal(prochaineOccurrence(salsa, new Date("2026-11-29T12:00:00Z")), "2026-12-10");
  });

  it("le garde jusqu'à sa fin, puis passe au mois suivant", () => {
    assert.equal(prochaineOccurrence(salsa, new Date("2026-12-10T22:30:00Z")), "2026-12-10");
    assert.equal(prochaineOccurrence(salsa, new Date("2026-12-10T23:30:00Z")), "2027-01-14");
  });

  it("trouve le dernier vendredi du mois", () => {
    const comedie = { frequence: { type: "mensuelle", rang: "dernier", jour: 5 }, ouverture: "20:00" } as const;
    assert.equal(prochaineOccurrence(comedie, new Date("2026-11-29T12:00:00Z")), "2026-12-25");
  });

  it("relit une règle venue de la page, et refuse ce qui n'en est pas une", () => {
    assert.deepEqual(lireFrequence({ type: "hebdomadaire", jour: 5 }), { type: "hebdomadaire", jour: 5 });
    assert.deepEqual(lireFrequence({ type: "mensuelle", rang: "dernier", jour: 1 }), { type: "mensuelle", rang: "dernier", jour: 1 });
    for (const faux of [null, "jeudi", { type: "hebdomadaire", jour: 8 }, { type: "mensuelle", rang: 5, jour: 4 }, { type: "annuelle", jour: 4 }]) {
      assert.equal(lireFrequence(faux), undefined);
    }
  });
});
