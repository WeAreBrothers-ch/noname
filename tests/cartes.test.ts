import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import type { Reglages, RendezVous } from "../src/commun/types.ts";
import { carteRendezVous } from "../src/construction/gabarits/cartes.ts";
import { gabaritEnseigne } from "../src/construction/gabarits/enseigne.ts";
import { gabaritPratique } from "../src/construction/gabarits/pratique.ts";
import { verifierPhotos } from "../src/construction/photos.ts";

const REGLAGES: Reglages = {
  adresse: { rue: "Chauderon 18", npa: "1003", ville: "Lausanne" },
  telephones: [{ numero: "077 410 19 91" }],
  telephoneReservation: "077 410 19 91",
  email: "contact@chauderon18.ch",
  instagram: "chauderon18",
  horaires: [],
};

const PHOTO = { url: "images/26-minutes.jpg", largeur: 1600, hauteur: 1068, texteAlternatif: "Une table de mixage.", genre: "photo" } as const;
const RENDEZ_VOUS: RendezVous = { id: "26-minutes", nom: "26 Minutes", frequence: { type: "hebdomadaire", jour: 5 }, ouverture: "19:00", photo: PHOTO };

describe("cartes des rendez-vous", () => {
  it("montre la photo, servie depuis la racine du site", () => {
    const html = carteRendezVous(RENDEZ_VOUS, REGLAGES, false);
    assert.match(html, /<img [^>]*src="\/images\/26-minutes\.jpg"[^>]*alt="Une table de mixage\."/);
    assert.doesNotMatch(html, /Photo à fournir/);
  });

  it("sert la photo depuis le dossier du site quand il est publié dans un dossier (GitHub Pages)", () => {
    assert.match(carteRendezVous(RENDEZ_VOUS, REGLAGES, false, "/noname/"), /src="\/noname\/images\/26-minutes\.jpg"/);
  });

  it("déroule la soirée dans l'ordre des heures", () => {
    const heures = [...carteRendezVous(RENDEZ_VOUS, REGLAGES, false).matchAll(/<time datetime="(.*?)">/g)].map((m) => m[1]);
    assert.deepEqual(heures, ["19:00", "20:00"]);
  });

  it("annonce les heures du contenu quand le déroulé n'est pas connu, et dit la fin aux lecteurs d'écran", () => {
    const html = carteRendezVous({ ...RENDEZ_VOUS, id: "nouveau", fermeture: "02:00" }, REGLAGES, false);
    assert.match(html, /19h<\/time><span class="deroule__libelle">Ouverture<\/span>/);
    assert.match(html, /02h<\/time><span class="visuellement-cache">Fin<\/span>/);
  });

  it("mène au site du rendez-vous s'il en a un, sinon au numéro des réservations", () => {
    assert.match(carteRendezVous(RENDEZ_VOUS, REGLAGES, false), /href="tel:\+41774101991">Réserver au 077 410 19 91</);
    assert.match(carteRendezVous({ ...RENDEZ_VOUS, lien: "https://www.exemple.ch/" }, REGLAGES, false), /href="https:\/\/www\.exemple\.ch\/">exemple\.ch</);
  });
});

describe("photos des rendez-vous", () => {
  it("retire les photos dont le fichier manque, garde les autres et celles en ligne", async () => {
    const dossier = await mkdtemp(join(tmpdir(), "noname-photos-"));
    try {
      await mkdir(join(dossier, "images"));
      await writeFile(join(dossier, "images", "26-minutes.jpg"), "photo");
      const absente: RendezVous = { ...RENDEZ_VOUS, id: "absente", photo: { ...PHOTO, url: "images/absente.jpg" } };
      const enLigne: RendezVous = { ...RENDEZ_VOUS, id: "en-ligne", photo: { ...PHOTO, url: "https://cdn.sanity.io/photo.jpg" } };
      const { rendezVous, manquantes } = await verifierPhotos([RENDEZ_VOUS, absente, enLigne], dossier);
      assert.deepEqual(rendezVous.map((rdv) => rdv.photo?.url), ["images/26-minutes.jpg", undefined, "https://cdn.sanity.io/photo.jpg"]);
      assert.deepEqual([...manquantes], [["absente", "images/absente.jpg"]]);
      assert.match(carteRendezVous(rendezVous[1] ?? absente, REGLAGES, manquantes.has("absente")), /\[Photo à fournir\]/);
    } finally {
      await rm(dossier, { recursive: true, force: true });
    }
  });
});

describe("infos pratiques", () => {
  it("donne d'abord l'âge, puis chaque numéro à appeler", () => {
    const html = gabaritPratique({ ...REGLAGES, telephones: [{ numero: "079 798 68 68", libelle: "le soir" }] });
    assert.deepEqual([...html.matchAll(/<h3 [^>]*>(.*?)<\/h3>/g)].map((m) => m[1]), ["Âge et accès", "Réservation de table", "Objets trouvés"]);
    assert.deepEqual([...html.matchAll(/href="tel:([^"]+)">/g)].map((m) => m[1]), ["+41774101991", "+41797986868"]);
  });

  it("écrit l'enseigne en boules allumées, cachée aux lecteurs d'écran, et refuse un signe inconnu", () => {
    const enseigne = gabaritEnseigne("+21");
    assert.match(enseigne, /^<svg class="enseigne" viewBox="0 0 1500 846" aria-hidden="true"/);
    assert.equal([...enseigne.matchAll(/href="#enseigne-boule"/g)].length, 5 + 14 + 10);
    assert.throws(() => gabaritEnseigne("A"));
  });
});
