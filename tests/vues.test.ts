import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADRESSE_DE_LA_VUE, adresseDeLaVue, autreVue, OU_MENE_LE_NOM, TITRE_DE_LA_VUE, vueDeLAdresse } from "../src/commun/vues.ts";

describe("les deux vues du site", () => {
  it("reconnaît l'adresse de chaque vue, avec ou sans barre finale, et rien d'autre", () => {
    assert.equal(vueDeLAdresse("/"), "accueil");
    assert.equal(vueDeLAdresse("/index.html"), "accueil");
    assert.equal(vueDeLAdresse("/infos/"), "infos");
    assert.equal(vueDeLAdresse("/infos"), "infos");
    assert.equal(vueDeLAdresse("/infos/index.html"), "infos");
    assert.equal(vueDeLAdresse("/404.html"), undefined);
    assert.equal(vueDeLAdresse("/musique/piste.json"), undefined);
    assert.equal(vueDeLAdresse(ADRESSE_DE_LA_VUE.infos), "infos");
  });

  it("garde ses deux vues quand le site est publié dans un dossier (GitHub Pages)", () => {
    assert.equal(adresseDeLaVue("accueil"), "/");
    assert.equal(adresseDeLaVue("infos"), "/infos/");
    assert.equal(adresseDeLaVue("accueil", "/noname/"), "/noname/");
    assert.equal(adresseDeLaVue("infos", "/noname/"), "/noname/infos/");
    assert.equal(vueDeLAdresse("/noname/", "/noname/"), "accueil");
    assert.equal(vueDeLAdresse("/noname", "/noname/"), "accueil");
    assert.equal(vueDeLAdresse("/noname/index.html", "/noname/"), "accueil");
    assert.equal(vueDeLAdresse("/noname/infos/", "/noname/"), "infos");
    assert.equal(vueDeLAdresse("/noname/infos", "/noname/"), "infos");
    assert.equal(vueDeLAdresse("/infos/", "/noname/"), undefined);
    assert.equal(vueDeLAdresse("/", "/noname/"), undefined);
    assert.equal(vueDeLAdresse("/autre/infos/", "/noname/"), undefined);
  });

  it("fait mener le bouton NO NAME à l'autre vue, en le disant", () => {
    assert.equal(autreVue("accueil"), "infos");
    assert.equal(autreVue("infos"), "accueil");
    assert.notEqual(OU_MENE_LE_NOM.accueil, OU_MENE_LE_NOM.infos);
    assert.notEqual(TITRE_DE_LA_VUE.accueil, TITRE_DE_LA_VUE.infos);
  });
});
