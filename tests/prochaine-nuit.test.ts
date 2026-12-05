import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { prochaineNuit } from "../src/commun/calendrier.ts";
import { libelleDeNuit, phraseProchaineNuit } from "../src/commun/prochaine-nuit.ts";

describe("la prochaine nuit en mots", () => {
  it("dit la soirée, ou à défaut que le club est ouvert", () => {
    const horaires = [{ jour: 5, ouverture: "22:00", fermeture: "05:00" }] as const;
    const maintenant = new Date("2026-11-29T12:00:00Z");
    assert.equal(phraseProchaineNuit(prochaineNuit(horaires, [], maintenant)), "Ouvert vendredi 4 décembre, 22h–05h.");
    const soiree = { id: "a", nom: "Disco d'hiver", date: "2026-12-03", ouverture: "22:00", fermeture: "04:00" };
    assert.equal(phraseProchaineNuit(prochaineNuit(horaires, [soiree], maintenant)), "Jeudi 3 décembre : Disco d’hiver, 22h–04h.");
    assert.equal(phraseProchaineNuit(undefined), "Pas d’ouverture annoncée pour l’instant.");
  });

  it("nomme les nuits proches : ce soir, cette nuit après minuit, demain", () => {
    const vendrediMidi = new Date("2026-12-04T11:00:00Z");
    assert.equal(libelleDeNuit("2026-12-04", vendrediMidi), "Ce soir");
    assert.equal(libelleDeNuit("2026-12-05", vendrediMidi), "Demain");
    assert.equal(libelleDeNuit("2026-12-11", vendrediMidi), "");
    assert.equal(libelleDeNuit("2026-12-04", new Date("2026-12-05T01:00:00Z")), "Cette nuit");
  });
});
