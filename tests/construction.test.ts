import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { construire } from "../src/construction/construire.ts";
import { CONTENU, MAINTENANT } from "./aides/contenu.ts";

describe("construction du site", () => {
  let dossier = "";
  let html = "";
  let infos = "";
  let introuvable = "";
  let plan = "";
  let programme: { soirees: Array<{ id: string }> } = { soirees: [] };

  before(async () => {
    dossier = await mkdtemp(join(tmpdir(), "noname-"));
    const contenu = join(dossier, "contenu");
    await mkdir(contenu);
    await Promise.all(Object.entries(CONTENU).map(([nom, valeur]) => writeFile(join(contenu, nom), JSON.stringify(valeur))));
    await construire({ maintenant: MAINTENANT, env: {}, dossierContenu: contenu, dossierMusique: join(dossier, "sans-musique"), dossierExemples: join(dossier, "sans-exemples"), sortie: join(dossier, "dist") });
    html = await readFile(join(dossier, "dist", "index.html"), "utf8");
    infos = await readFile(join(dossier, "dist", "infos", "index.html"), "utf8");
    introuvable = await readFile(join(dossier, "dist", "404.html"), "utf8");
    plan = await readFile(join(dossier, "dist", "sitemap.xml"), "utf8");
    programme = JSON.parse(await readFile(join(dossier, "dist", "programme.json"), "utf8")) as typeof programme;
  });

  after(async () => {
    await rm(dossier, { recursive: true, force: true });
  });

  /** Les blocs de texte de la page, dans l'ordre. */
  const blocs = (page: string): string[] => [...page.matchAll(/<section class="bloc[ "][^>]*>.*?<\/section>/gs)].map((m) => m[0]);

  it("écrit deux pages en français de Suisse, chacune avec un seul titre principal, son titre, sa description et son adresse", () => {
    for (const page of [html, infos]) {
      assert.match(page, /<html lang="fr-CH" data-vue="(accueil|infos)">/);
      assert.equal(page.match(/<h1[\s>]/g)?.length, 1);
      assert.match(page, /<h1 class="visuellement-cache">No Name<\/h1>/);
    }
    const titre = (page: string): string => /<title>(.*?)<\/title>/.exec(page)?.[1] ?? "";
    const description = (page: string): string => /<meta name="description" content="(.*?)">/.exec(page)?.[1] ?? "";
    assert.notEqual(titre(html), titre(infos));
    assert.notEqual(description(html), description(infos));
    assert.match(html, /<link rel="canonical" href="https:\/\/chauderon18\.ch\/">/);
    assert.match(infos, /<link rel="canonical" href="https:\/\/chauderon18\.ch\/infos\/">/);
    assert.deepEqual([...plan.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]), ["https://chauderon18.ch/", "https://chauderon18.ch/infos/"]);
  });

  it("ouvre l'accueil sur le mur, et la page des infos sur ses blocs", () => {
    assert.match(html, /<html lang="fr-CH" data-vue="accueil">/);
    assert.match(infos, /<html lang="fr-CH" data-vue="infos">/);
    assert.match(html, /<div class="grand-mur" aria-hidden="true"><div class="grand-mur__sonde"><\/div><\/div>/);
  });

  it("dit la prochaine nuit aux lecteurs d'écran, avec l'heure où elle finit", () => {
    assert.match(html, /<header class="tete" data-valable-jusqu-a="2026-12-04T03:00:00.000Z">/);
    assert.match(html, /<p class="tete__phrase visuellement-cache">Jeudi 3 décembre\u202F: Disco d’hiver, 22h–04h\.<\/p>/);
  });

  it("met le gros bouton NO NAME, qui mène aux infos, depuis l'accueil comme depuis /infos/", () => {
    assert.match(html, /<a class="nom nom--verre teinte-5" href="\/infos\/">\s*<span class="nom__mots">No Name<\/span><span class="visuellement-cache">\u202F: <span class="nom__destination">les infos, les horaires et l’adresse<\/span><\/span>/);
    /* Une seule page qui défile : depuis /infos/ aussi, le bouton mène aux infos. */
    assert.match(infos, /<a class="nom nom--verre teinte-5" href="\/infos\/">[^]*?<span class="nom__destination">les infos, les horaires et l’adresse<\/span>/);
    assert.ok(html.indexOf('class="nom ') < html.indexOf('class="bande'), "le bouton vient avant les infos");
  });

  it("dispose les infos comme la version du 07.12.2026 : les soirées, les rendez-vous, les infos pratiques, chacun sous sa bande, puis le pied de page", () => {
    const debut = infos.indexOf("<main");
    const reperes = ['id="soirees"', 'id="soiree-proche"', 'id="rendez-vous"', ">Salsa Night<", 'id="infos-pratiques"', ">Âge et accès<", ">Réservation de table<", ">Objets trouvés<", '<footer class="pied">'];
    const places = reperes.map((repere) => infos.indexOf(repere, debut));
    assert.ok(places.every((place) => place > 0), `absent : ${reperes.filter((_, rang) => (places[rang] ?? -1) < 0).join(", ")}`);
    assert.deepEqual([...places].sort((a, b) => a - b), places);
    assert.equal(blocs(infos).length, 0, "plus de blocs en escalier");
    assert.match(infos, /<h2 class="visuellement-cache">Nos rendez-vous<\/h2>/);
  });

  it("demande une idée de soirée sous les rendez-vous, avec Instagram et l'e-mail du club", () => {
    const idee = /<section class="carte idee">[^]*?<\/section>/.exec(infos)?.[0] ?? "";
    assert.match(idee, /Une idée pour une <br>future soirée\u202F\?/);
    assert.match(idee, /href="https:\/\/www\.instagram\.com\/[^"]+"[^>]*>Instagram<\/a>/);
    assert.match(idee, /href="mailto:[^"]+"[^>]*>Mail<\/a>/);
    assert.ok(infos.indexOf(idee) > infos.indexOf('id="rendez-vous"') && infos.indexOf(idee) < infos.indexOf('id="infos-pratiques"'));
  });

  it("met chaque lien sur son texte seulement : les numéros, le compte, l'e-mail", () => {
    assert.match(infos, /<a href="tel:\+41774101991">077 410 19 91<\/a>/);
    assert.match(infos, /<a href="https:\/\/www\.instagram\.com\/chauderon18\/">Instagram<\/a>/);
    assert.match(infos, /<a href="mailto:contact@chauderon18\.ch">E-mail<\/a>/);
  });

  it("donne une colonne à chaque soirée annoncée, qui se cache après sa nuit", () => {
    assert.match(infos, /<article class="carte" id="soiree-proche" data-fin="2026-12-04T03:00:00.000Z">/);
    assert.match(infos, /<article class="carte" id="soiree-piege" data-fin="2026-12-06T04:00:00.000Z">/);
  });

  it("ne montre jamais une soirée passée", () => {
    assert.doesNotMatch(infos, /Soirée passée/);
    assert.deepEqual(programme.soirees.map((s) => s.id), ["proche", "piege"]);
  });

  it("échappe ce que le club saisit, partout dans la page", () => {
    assert.doesNotMatch(infos, /<script>alert/);
    assert.match(infos, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });

  it("écrit les prix et l'entrée libre comme le club", () => {
    assert.match(infos, /<dt>Entrée<\/dt><dd>libre<\/dd>/);
    assert.match(infos, /<dt>Entrée<\/dt><dd>15\.–<\/dd>/);
  });

  it("écrit la fréquence de chaque rendez-vous en capitales", () => {
    assert.match(infos, /<p class="carte__frequence">2E JEUDI DU MOIS<\/p>/);
  });

  it("annonce aux moteurs de recherche les soirées confirmées, chacune avec l'adresse de son bloc", () => {
    const jsonLd = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(infos)?.[1] ?? "";
    const donnees = JSON.parse(jsonLd) as { event: Array<{ name: string; url: string }> };
    assert.deepEqual(donnees.event.map((e) => e.name), ["Disco d'hiver", "<script>alert(1)</script>"]);
    assert.equal(donnees.event[0]?.url, "https://chauderon18.ch/infos/#soiree-proche");
  });

  it("lie tous ses fichiers depuis la racine du site, pour que les deux vues les trouvent", () => {
    for (const page of [html, infos, introuvable]) {
      const adresses = [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1] ?? "");
      /* Les liens vers une rubrique de la même page (#rendez-vous) ne dépendent pas de l'adresse. */
      const locales = adresses.filter((a) => !/^(https?:|tel:|mailto:|#)/.test(a));
      assert.ok(locales.length > 5);
      assert.deepEqual(locales.filter((a) => !a.startsWith("/")), []);
    }
  });

  it("n'écrit aucun style ni script dans la page (la politique de sécurité les refuserait)", () => {
    for (const page of [html, infos, introuvable]) {
      assert.doesNotMatch(page, /\sstyle=/);
      assert.doesNotMatch(page, /<style/);
      assert.equal([...page.matchAll(/<script(?![^>]*(?:src=|type="application\/ld\+json"))/g)].length, 0);
    }
    assert.doesNotMatch(html, /class="son/, "sans musique préparée, pas de bouton Son");
  });
});

describe("construction de l'exemple publié dans un dossier (GitHub Pages)", () => {
  const URL_EXEMPLE = "https://wearebrothers-ch.github.io/noname/";
  let dossier = "";
  const pages: Record<string, string> = {};

  before(async () => {
    dossier = await mkdtemp(join(tmpdir(), "noname-pages-"));
    const contenu = join(dossier, "contenu");
    await mkdir(contenu);
    await Promise.all(Object.entries(CONTENU).map(([nom, valeur]) => writeFile(join(contenu, nom), JSON.stringify(valeur))));
    const env = { SITE_URL: URL_EXEMPLE };
    await construire({ maintenant: MAINTENANT, env, dossierContenu: contenu, dossierMusique: join(dossier, "sans-musique"), dossierExemples: join(dossier, "sans-exemples"), sortie: join(dossier, "dist") });
    for (const fichier of ["index.html", join("infos", "index.html"), "404.html"]) pages[fichier] = await readFile(join(dossier, "dist", fichier), "utf8");
  });

  after(async () => {
    await rm(dossier, { recursive: true, force: true });
  });

  it("lie tous ses fichiers et ses deux vues depuis le dossier du site", () => {
    for (const page of Object.values(pages)) {
      const adresses = [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1] ?? "");
      const locales = adresses.filter((a) => !/^(https?:|tel:|mailto:|#)/.test(a));
      assert.ok(locales.length > 5);
      assert.deepEqual(locales.filter((a) => !a.startsWith("/noname/")), []);
    }
    assert.match(pages["index.html"] ?? "", /<a class="nom [^"]+" href="\/noname\/infos\/">/);
    assert.match(pages[join("infos", "index.html")] ?? "", /<a class="nom [^"]+" href="\/noname\/infos\/">/);
    assert.match(pages["404.html"] ?? "", /<a class="lien-action" href="\/noname\/infos\/">/);
  });
});
