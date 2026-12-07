import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { construire } from "../src/construction/construire.ts";
import { serialiserPiste } from "../src/outils/musique.ts";
import { pisteDeSynthese } from "./aides/piste.ts";

/** Un dimanche à midi. */
const MAINTENANT = new Date("2026-11-29T12:00:00Z");

const CONTENU: Readonly<Record<string, unknown>> = {
  "reglages.json": {
    adresse: { rue: "Chauderon 18", npa: "1003", ville: "Lausanne" },
    telephones: [{ numero: "077 410 19 91", libelle: "réservations" }],
    telephoneReservation: "077 410 19 91",
    email: "contact@chauderon18.ch",
    instagram: "chauderon18",
    horaires: [{ jour: 5, ouverture: "22:00", fermeture: "05:00" }],
  },
  "soirees.json": [
    { id: "passee", nom: "Soirée passée", date: "2026-11-20", ouverture: "22:00" },
    { id: "piege", nom: "<script>alert(1)</script>", date: "2026-12-05", ouverture: "23:00", fermeture: "05:00", entree: { libre: false, prix: 15 } },
    { id: "proche", nom: "Disco d'hiver", date: "2026-12-03", ouverture: "22:00", fermeture: "04:00", entree: { libre: true } },
  ],
  "rendez-vous.json": [
    { id: "salsa", nom: "Salsa Night", frequence: { type: "mensuelle", rang: 2, jour: 4 }, ouverture: "20:30", fermeture: "00:00" },
  ],
  "archives.json": [],
};

describe("construction du site", () => {
  let dossier = "";
  let html = "";
  let introuvable = "";
  let programme: { soirees: Array<{ id: string }> } = { soirees: [] };

  before(async () => {
    dossier = await mkdtemp(join(tmpdir(), "noname-"));
    const contenu = join(dossier, "contenu");
    await mkdir(contenu);
    await Promise.all(Object.entries(CONTENU).map(([nom, valeur]) => writeFile(join(contenu, nom), JSON.stringify(valeur))));
    await construire({ maintenant: MAINTENANT, env: {}, dossierContenu: contenu, dossierMusique: join(dossier, "sans-musique"), sortie: join(dossier, "dist") });
    html = await readFile(join(dossier, "dist", "index.html"), "utf8");
    introuvable = await readFile(join(dossier, "dist", "404.html"), "utf8");
    programme = JSON.parse(await readFile(join(dossier, "dist", "programme.json"), "utf8")) as typeof programme;
  });

  after(async () => {
    await rm(dossier, { recursive: true, force: true });
  });

  it("écrit une page en français de Suisse, avec un seul titre principal", () => {
    assert.match(html, /<html lang="fr-CH">/);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
    assert.match(html, /<h1 class="visuellement-cache">No Name<\/h1>/);
  });

  it("fait du mur de boules la tête de page, et y dit la prochaine soirée aux lecteurs d'écran", () => {
    assert.match(html, /<header id="haut" class="grand-mur" data-valable-jusqu-a="2026-12-04T03:00:00.000Z">/);
    assert.match(html, /<p class="grand-mur__phrase visuellement-cache">Jeudi 3 décembre : Disco d’hiver, 22h–04h\.<\/p>/);
  });

  it("pose la page sur le menu, qui ne prend pas le clavier tant qu'il est caché", () => {
    assert.match(html, /<div id="coulisse" class="coulisse grand-mur grand-mur--eteint" inert>/);
    const menu = /<nav aria-label="Menu">(.*?)<\/nav>/s.exec(html)?.[1] ?? "";
    assert.deepEqual([...menu.matchAll(/>([^<>]+)<\/a>/g)].map((m) => m[1]), ["Programme", "Rendez-vous", "Venir", "Réserver"]);
    assert.ok(html.indexOf('id="coulisse"') < html.indexOf('<div class="feuille">'));
  });

  it("garde en haut une barre noire avec la date de la prochaine nuit, Réserver et un Menu qui mène au pied de page sans script", () => {
    assert.match(html, /<div class="barre teinte-3">/);
    assert.match(html, /<span class="visuellement-cache">Prochaine nuit : <\/span><span class="barre__date"><time datetime="2026-12-03">JEU 03\.12<\/time><\/span>/);
    assert.match(html, /<a class="barre__bouton" href="tel:\+41774101991" aria-label="Réserver au 077 410 19 91">Réserver<\/a>/);
    assert.match(html, /<a class="barre__bouton barre__menu" href="#pied">/);
    assert.doesNotMatch(html, /barre__son/, "sans musique préparée, pas de bouton Son");
    assert.match(html, /<footer id="pied" class="sobre sobre--pied">/);
  });

  it("liste au programme les soirées et les soirs d'ouverture habituels, dans l'ordre, chacun avec sa fin", () => {
    const liste = /<ol class="sobre__liste programme__liste">(.*?)<\/ol>/s.exec(html)?.[1] ?? "";
    const dates = [...liste.matchAll(/<span class="ligne__nom"><time datetime="([\d-]+)">/g)].map((m) => m[1]);
    assert.deepEqual(dates, ["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-11"]);
    assert.equal(liste.match(/data-fin="[^"]+"/g)?.length, 4);
    assert.match(liste, /<span class="ligne__quand" data-date="2026-12-04"><\/span>/);
  });

  it("ouvre chaque ligne sur place, dans une couleur de fête du mur", () => {
    assert.match(html, /<li class="ligne teinte-3" data-fin="2026-12-04T03:00:00.000Z"><details>\s*<summary class="ligne__tete">/);
    const teintes = [...html.matchAll(/class="ligne(?: ligne--lien)? (teinte-\d)"/g)].map((m) => m[1]);
    assert.ok(teintes.length > 6);
    assert.ok(teintes.every((t) => ["teinte-0", "teinte-1", "teinte-3", "teinte-4", "teinte-5", "teinte-6"].includes(t ?? "")));
  });

  it("ne montre jamais une soirée passée", () => {
    assert.doesNotMatch(html, /Soirée passée/);
    assert.deepEqual(programme.soirees.map((s) => s.id), ["proche", "piege"]);
  });

  it("échappe ce que le club saisit, partout dans la page", () => {
    assert.doesNotMatch(html, /<script>alert/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });

  it("écrit les prix et l'entrée libre comme le club", () => {
    assert.match(html, /Entrée libre/);
    assert.match(html, /Entrée 15\.–/);
  });

  it("garde dans la page la note sans soirée, cachée tant qu'il y en a", () => {
    assert.match(html, /<p class="sobre__note programme__vide" hidden>/);
  });

  it("donne la prochaine date d'un rendez-vous, avec sa règle pour que le navigateur la recalcule", () => {
    assert.match(html, /<span class="ligne__nom">Salsa Night<\/span><span class="ligne__c ligne__c--1">Le 2e jeudi du mois<\/span>/);
    assert.match(html, /<span class="rendez-vous__prochaine" data-frequence="\{&quot;type&quot;:&quot;mensuelle&quot;,&quot;rang&quot;:2,&quot;jour&quot;:4\}" data-ouverture="20:30" data-fermeture="00:00">Jeudi 10 décembre<\/span>/);
  });

  it("n'ajoute pas de rubrique Archives sans affiches", () => {
    assert.doesNotMatch(html, /id="archives"/);
    assert.doesNotMatch(html, /href="#archives"/);
  });

  it("annonce aux moteurs de recherche les soirées confirmées", () => {
    const jsonLd = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)?.[1] ?? "";
    const donnees = JSON.parse(jsonLd) as { event: Array<{ name: string }> };
    assert.deepEqual(donnees.event.map((e) => e.name), ["Disco d'hiver", "<script>alert(1)</script>"]);
  });

  it("n'écrit aucun style ni script dans la page (la politique de sécurité les refuserait)", () => {
    for (const page of [html, introuvable]) {
      assert.doesNotMatch(page, /\sstyle=/);
      assert.doesNotMatch(page, /<style/);
      assert.equal([...page.matchAll(/<script(?![^>]*(?:src=|type="application\/ld\+json"))/g)].length, 0);
    }
  });
});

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
    const rapport = await construire({ maintenant: MAINTENANT, env: {}, dossierContenu: join(dossier, "contenu"), dossierMusique: musique, sortie });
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

  it("met le bouton Son dans la barre, avant Réserver, éteint jusqu'au départ de la musique", async () => {
    const { rapport, sortie } = await construireAvecMusique("valide");
    const page = await readFile(join(sortie, "index.html"), "utf8");
    assert.match(page, /<button class="barre__bouton barre__son" type="button" aria-pressed="false" data-son="musique\/piste\.m4a" data-rythme="musique\/piste\.json"><svg [^>]+>(<circle[^>]*\/>){11}<\/svg><span class="barre__mot">Son<\/span><\/button>\s*<a class="barre__bouton" href="tel:/);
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
