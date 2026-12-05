import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { chargerContenuLocal } from "../src/construction/sources.ts";
import { DonneeInvalide, validerContenu } from "../src/construction/validation/contenu.ts";

const DOSSIER_CONTENU = join(fileURLToPath(new URL("../", import.meta.url)), "contenu");

const REGLAGES = {
  adresse: { rue: "Chauderon 18", npa: "1003", ville: "Lausanne" },
  telephones: [{ numero: "021 311 95 30" }],
  telephoneReservation: "077 410 19 91",
  email: "contact@chauderon18.ch",
  instagram: "@chauderon18",
  horaires: [{ jour: 4, ouverture: "22:00", fermeture: "04:00" }],
};

function contenuAvec(soiree: Record<string, unknown>): unknown {
  return { reglages: REGLAGES, soirees: [{ id: "s", nom: "Soirée", date: "2026-12-04", ouverture: "22:00", ...soiree }] };
}

describe("validation du contenu", () => {
  it("accepte le contenu repris de l'ancien site", async () => {
    const contenu = await chargerContenuLocal(DOSSIER_CONTENU);
    assert.ok(contenu.reglages.horaires.length > 0);
  });

  it("accepte les champs vides envoyés par Sanity", () => {
    const contenu = validerContenu(contenuAvec({ fermeture: null, entree: { libre: null, prix: null }, affiche: null, billetterie: null }));
    assert.deepEqual(contenu.soirees[0], { id: "s", nom: "Soirée", date: "2026-12-04", ouverture: "22:00" });
    assert.equal(contenu.reglages.instagram, "chauderon18");
  });

  it("accepte un rendez-vous tel que Sanity l'envoie", () => {
    const brut = {
      reglages: { ...REGLAGES, horairesAConfirmer: null },
      rendezVous: [{
        id: "r", nom: "Salsa", frequence: { type: "mensuelle", jour: 4, rang: "2" }, ouverture: "20:30",
        fermeture: null, entree: { libre: null, prix: null }, lien: null, description: null, aConfirmer: null,
      }],
    };
    const contenu = validerContenu(brut);
    assert.deepEqual(contenu.rendezVous[0]?.frequence, { type: "mensuelle", rang: 2, jour: 4 });
    assert.equal(contenu.reglages.horairesAConfirmer, undefined);
  });

  it("refuse une date impossible en disant où chercher", () => {
    assert.throws(() => validerContenu(contenuAvec({ date: "2026-02-30" })), (erreur: unknown) => {
      assert.ok(erreur instanceof DonneeInvalide);
      assert.match(erreur.message, /soirees\[0\]\.date/);
      return true;
    });
  });

  it("refuse un lien de billetterie qui n'est pas une adresse web", () => {
    assert.throws(() => validerContenu(contenuAvec({ billetterie: "javascript:alert(1)" })), DonneeInvalide);
  });

  it("refuse une affiche qui n'est pas une image en https", () => {
    const affiche = { url: "javascript:alert(1)", largeur: 800, hauteur: 1200, texteAlternatif: "Affiche" };
    assert.throws(() => validerContenu(contenuAvec({ affiche })), DonneeInvalide);
    const enClair = { ...affiche, url: "http://exemple.ch/affiche.jpg" };
    assert.throws(() => validerContenu(contenuAvec({ affiche: enClair })), DonneeInvalide);
  });

  it("refuse une affiche sans texte alternatif", () => {
    const affiche = { url: "https://cdn.sanity.io/images/a/b/c.jpg", largeur: 800, hauteur: 1200, texteAlternatif: "" };
    assert.throws(() => validerContenu(contenuAvec({ affiche })), DonneeInvalide);
  });

  it("accepte la photo d'un rendez-vous et celle du lieu, et refuse une photo qui n'est pas en https", () => {
    const photo = { url: "https://cdn.sanity.io/images/a/b/salle.jpg", largeur: 1600, hauteur: 1000, texteAlternatif: "La salle" };
    const rendezVous = { id: "r", nom: "Salsa", frequence: { type: "hebdomadaire", jour: 5 }, ouverture: "19:00", photo };
    const contenu = validerContenu({ reglages: { ...REGLAGES, photoLieu: photo }, rendezVous: [rendezVous] });
    assert.deepEqual(contenu.rendezVous[0]?.photo, { ...photo, genre: "photo" });
    assert.deepEqual(contenu.reglages.photoLieu, { ...photo, genre: "photo" });
    const enClair = { ...photo, url: "http://exemple.ch/salle.jpg" };
    assert.throws(() => validerContenu({ reglages: { ...REGLAGES, photoLieu: enClair } }), DonneeInvalide);
    assert.throws(() => validerContenu({ reglages: REGLAGES, rendezVous: [{ ...rendezVous, photo: enClair }] }), DonneeInvalide);
  });

  it("montre l'image d'une soirée comme une affiche, sauf si le club dit que c'est une photo", () => {
    const image = { url: "https://cdn.sanity.io/images/a/b/c.jpg", largeur: 800, hauteur: 1200, texteAlternatif: "Affiche" };
    assert.equal(validerContenu(contenuAvec({ affiche: { ...image, genre: null } })).soirees[0]?.affiche?.genre, "affiche");
    const photo = validerContenu(contenuAvec({ affiche: { ...image, genre: "photo", pointFocal: { x: 0.5, y: 0.3 } } })).soirees[0]?.affiche;
    assert.deepEqual([photo?.genre, photo?.pointFocal], ["photo", { x: 0.5, y: 0.3 }]);
  });

  it("refuse un genre d'image inconnu ou un point à garder hors de l'image", () => {
    const image = { url: "https://cdn.sanity.io/images/a/b/c.jpg", largeur: 800, hauteur: 1200, texteAlternatif: "Affiche" };
    assert.throws(() => validerContenu(contenuAvec({ affiche: { ...image, genre: "video" } })), DonneeInvalide);
    assert.throws(() => validerContenu(contenuAvec({ affiche: { ...image, genre: "photo", pointFocal: { x: 1.4, y: 0.3 } } })), DonneeInvalide);
  });

  it("refuse un e-mail ou un compte Instagram mal formés", () => {
    assert.throws(() => validerContenu({ reglages: { ...REGLAGES, email: "contact" } }), DonneeInvalide);
    assert.throws(() => validerContenu({ reglages: { ...REGLAGES, instagram: "club/../x" } }), DonneeInvalide);
  });
});
