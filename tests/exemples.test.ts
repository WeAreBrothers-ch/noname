import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import type { RendezVous } from "../src/commun/types.ts";
import { avecExemples, chargerExemples, publierExemples } from "../src/construction/exemples.ts";

const SALSA: RendezVous = { id: "salsa", nom: "Salsa Night", frequence: { type: "mensuelle", rang: 2, jour: 4 }, ouverture: "20:30" };
const PHOTO_DU_CLUB = { url: "images/comedy.jpg", largeur: 1600, hauteur: 1068, texteAlternatif: "La salle.", genre: "photo" } as const;
const COMEDY: RendezVous = { ...SALSA, id: "comedy", photo: PHOTO_DU_CLUB };
const MANQUANTES = new Map([["salsa", "images/salsa.jpg"]]);

function exemple(id: string): Readonly<Record<string, unknown>> {
  return { url: `exemples/${id}.jpg`, largeur: 736, hauteur: 920, texteAlternatif: "Affiche d'exemple." };
}

describe("images d'exemple des rendez-vous", () => {
  let dossier = "";
  let exemples = "";
  before(async () => {
    dossier = await mkdtemp(join(tmpdir(), "noname-exemples-"));
    exemples = join(dossier, "exemples");
    await mkdir(exemples);
    await writeFile(join(exemples, "salsa.jpg"), "salsa");
    await writeFile(join(exemples, "comedy.jpg"), "comedy");
  });
  after(() => rm(dossier, { recursive: true, force: true }));

  it("prend la place d'une photo manquante, jamais celle d'une photo du club", async () => {
    await writeFile(join(exemples, "images.json"), JSON.stringify({ salsa: exemple("salsa"), comedy: exemple("comedy") }));
    const charges = await chargerExemples(exemples);
    const photos = avecExemples({ rendezVous: [SALSA, COMEDY], manquantes: MANQUANTES }, charges);
    assert.deepEqual(photos.rendezVous.map((rdv) => [rdv.photo?.url, rdv.photo?.genre]), [["exemples/salsa.jpg", "affiche"], ["images/comedy.jpg", "photo"]]);
    assert.deepEqual([...photos.manquantes.keys()], ["salsa"]);

    const sortie = join(dossier, "dist");
    assert.deepEqual(await publierExemples(photos, charges, sortie), ["exemples/salsa.jpg"]);
    assert.equal(await readFile(join(sortie, "exemples", "salsa.jpg"), "utf8"), "salsa");
    await assert.rejects(access(join(sortie, "exemples", "comedy.jpg")));
  });

  it("ne change rien quand le dossier n'existe pas", async () => {
    const aucun = await chargerExemples(join(dossier, "absent"));
    const photos = avecExemples({ rendezVous: [SALSA], manquantes: MANQUANTES }, aucun);
    assert.deepEqual(photos.rendezVous, [SALSA]);
    assert.deepEqual(await publierExemples(photos, aucun, join(dossier, "vide")), []);
  });

  it("refuse une image rangée ailleurs que dans le dossier des exemples", async () => {
    await writeFile(join(exemples, "images.json"), JSON.stringify({ salsa: { ...exemple("salsa"), url: "images/salsa.jpg" } }));
    await assert.rejects(chargerExemples(exemples), /exemples\/images\.json\.salsa\.url/);
  });
});
