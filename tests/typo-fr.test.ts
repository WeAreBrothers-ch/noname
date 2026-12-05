import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { typographier } from "../src/commun/typo-fr.ts";

const FINE = " ";

describe("typographie française romande", () => {
  it("pose l'apostrophe typographique", () => {
    assert.equal(typographier("l'instant d'après"), "l’instant d’après");
  });

  it("pose les guillemets français avec des espaces fines", () => {
    assert.equal(typographier('la soirée "Disco"'), `la soirée «${FINE}Disco${FINE}»`);
  });

  it("pose une espace fine avant ; : ! ?", () => {
    assert.equal(typographier("Prochaine ouverture : jeudi"), `Prochaine ouverture${FINE}: jeudi`);
    assert.equal(typographier("Vraiment ?"), `Vraiment${FINE}?`);
    assert.equal(typographier("Enfin!"), `Enfin${FINE}!`);
  });

  it("ne touche ni aux heures ni aux adresses web", () => {
    assert.equal(typographier("22:00"), "22:00");
    assert.equal(typographier("https://chauderon18.ch/"), "https://chauderon18.ch/");
  });

  it("ne double pas les espaces déjà posées", () => {
    const une = typographier("Instagram : @club");
    assert.equal(typographier(une), une);
  });
});
