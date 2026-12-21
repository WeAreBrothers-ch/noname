/* La construction du site avec une musique préparée (npm run musique) :
   le bouton Son sur les deux pages, la musique copiée, et les refus. */

import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { construire } from "../src/construction/construire.ts";
import { serialiserPiste } from "../src/outils/musique.ts";
import { CONTENU, MAINTENANT } from "./aides/contenu.ts";
import { pisteDeSynthese } from "./aides/piste.ts";

describe("construction du site avec sa musique", () => {
  let dossier = "";
  const SON = Buffer.from("son de test");

  /** Construit le site avec une musique préparée ; `rythme` remplace piste.json, `avecSon` retire le fichier son. */
  async function construireAvecMusique(nom: string, rythme?: string, avecSon = true): Promise<{ rapport: string; sortie: string }> {
    const musique = join(dossier, nom);
    await mkdir(musique);
    await writeFile(join(musique, "piste.json"), rythme ?? serialiserPiste(pisteDeSynthese({ bpm: 120, duree: 60 })));
    if (avecSon) await writeFile(join(musique, "piste.m4a"), SON);
    const sortie = join(dossier, `dist-${nom}`);
    const rapport = await construire({ maintenant: MAINTENANT, env: {}, dossierContenu: join(dossier, "contenu"), dossierMusique: musique, dossierExemples: join(dossier, "sans-exemples"), sortie });
    return { rapport, sortie };
  }

  before(async () => {
    dossier = await mkdtemp(join(tmpdir(), "noname-musique-"));
    await mkdir(join(dossier, "contenu"));
    await Promise.all(Object.entries(CONTENU).map(([nom, valeur]) => writeFile(join(dossier, "contenu", nom), JSON.stringify(valeur))));
  });

  after(async () => {
    await rm(dossier, { recursive: true, force: true });
  });

  it("met le bouton Son sur les deux pages, éteint jusqu'au départ de la musique, la musique liée depuis la racine", async () => {
    const { rapport, sortie } = await construireAvecMusique("valide");
    for (const chemin of ["index.html", join("infos", "index.html")]) {
      const page = await readFile(join(sortie, chemin), "utf8");
      assert.match(page, /<button class="pastille" type="button" aria-pressed="false">/, "la pastille rose / vert est en haut à gauche");
      assert.match(page, /<button class="son teinte-5" type="button" aria-pressed="false" data-son="\/musique\/piste\.m4a" data-rythme="\/musique\/piste\.json"><span class="son__boule"><svg [^>]+>(<circle[^>]*\/>){6}<\/svg><\/span><span class="son__mot">Son<\/span><\/button>/);
    }
    assert.match(rapport, /avec la musique : Batterie, « Essai »/);
  });

  it("copie la musique dans le site", async () => {
    const { sortie } = await construireAvecMusique("copie");
    assert.deepEqual(await readFile(join(sortie, "musique", "piste.m4a")), SON);
    assert.match(await readFile(join(sortie, "musique", "piste.json"), "utf8"), /"battements":\[0\.5,/);
  });

  it("refuse un rythme abîmé, en disant comment le refaire", async () => {
    await assert.rejects(construireAvecMusique("abime", "{\"version\":1}"), /musique\/piste\.json est abîmé .*npm run musique/);
  });

  it("refuse une musique sans son fichier son", async () => {
    await assert.rejects(construireAvecMusique("sans-son", undefined, false), /musique\/piste\.m4a manque/);
  });
});
