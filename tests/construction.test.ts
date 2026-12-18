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
    await construire({ maintenant: MAINTENANT, env: {}, dossierContenu: contenu, dossierMusique: join(dossier, "sans-musique"), sortie: join(dossier, "dist") });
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

  it("met le gros bouton NO NAME, qui mène aux infos depuis l'accueil et ramène au mur depuis les infos", () => {
    assert.match(html, /<a class="nom teinte-3" href="\/infos\/">\s*<span class="nom__mots">No Name<\/span><span class="visuellement-cache">\u202F: <span class="nom__destination">les infos, les horaires et l’adresse<\/span><\/span>/);
    assert.match(infos, /<a class="nom teinte-3" href="\/">[^]*?<span class="nom__destination">retour au mur<\/span>/);
    assert.ok(html.indexOf('class="nom ') < html.indexOf('class="bloc'), "le bouton vient avant les blocs");
  });

  it("pose d'abord la prochaine nuit, son titre daté pour que le navigateur le réécrive, sa date en grand et ses heures", () => {
    const nuit = blocs(infos)[0] ?? "";
    assert.match(nuit, /class="bloc bloc--nuit" data-rang="0" data-largeur="6">/);
    assert.match(nuit, /<span class="nuit__titre" data-date="2026-12-03">Ce jeudi<\/span>/);
    assert.match(nuit, /<time class="nuit__date" datetime="2026-12-03">03\.12<\/time>/);
    assert.match(nuit, /<p class="bloc__moyen nuit__heures">22h–04h<\/p>/);
    assert.match(nuit, /<p class="bloc__petit nuit__soiree">Disco d’hiver<\/p>/);
  });

  it("donne aux blocs la couleur du mur, tous la même : la page la porte, aucun bloc n'a la sienne", () => {
    assert.match(infos, /<main id="contenu" class="infos teinte-3" tabindex="-1">/);
    assert.equal(blocs(infos).filter((bloc) => /teinte-\d/.test(bloc)).length, 0);
  });

  it("met chaque lien sur son texte seulement : le numéro, le compte, l'adresse, l'e-mail", () => {
    assert.match(infos, /<h2 class="bloc__titre">Réserver<\/h2>\s*<div class="bloc__info"><p class="bloc__moyen"><a href="tel:\+41774101991">077 410 19 91<\/a>/);
    assert.match(infos, /<a href="https:\/\/www\.instagram\.com\/chauderon18\/">@chauderon18<\/a>/);
    assert.match(infos, /<a href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=Chauderon%2018%2C%201003%20Lausanne">/);
    assert.match(infos, /<a href="mailto:contact@chauderon18\.ch">contact<wbr>@chauderon18\.ch<\/a>/);
  });

  it("garde l'ordre de lecture : la nuit, Réserver, Instagram, les soirées, les rendez-vous, Ouvert, Venir, Écrire", () => {
    /* Le contenu d'essai n'a que le numéro des réservations : pas de bloc Appeler. */
    const reperes = ["bloc--nuit", ">Réserver<", ">Instagram<", 'id="soiree-proche"', ">Salsa Night<", ">Ouvert<", ">Venir<", ">Écrire<"];
    /* Dans les infos seulement : la page d'arrivée, avant elles, a aussi son lien Instagram. */
    const debut = infos.indexOf("<main");
    const places = reperes.map((repere) => infos.indexOf(repere, debut));
    assert.ok(places.every((place) => place > 0), `absent : ${reperes.filter((_, rang) => (places[rang] ?? -1) < 0).join(", ")}`);
    assert.deepEqual([...places].sort((a, b) => a - b), places);
  });

  it("numérote les blocs dans l'ordre de la page, pour que l'escalier ne bouge pas quand une soirée se cache", () => {
    const rangs = [...infos.matchAll(/class="bloc[^"]*"[^>]*?data-rang="(\d+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(rangs, rangs.map((_, rang) => rang));
  });

  it("ne garde rien des anciennes cases", () => {
    assert.doesNotMatch(infos, /carre/);
    assert.equal(blocs(infos).filter((bloc) => /data-hauteur/.test(bloc)).length, 0, "un bloc de texte prend la hauteur de son texte");
  });

  it("donne un bloc à chaque soirée annoncée, qui se cache après sa nuit", () => {
    assert.match(infos, /id="soiree-proche" data-rang="\d+" data-largeur="5" data-fin="2026-12-04T03:00:00.000Z">/);
    assert.match(infos, /id="soiree-piege" data-rang="\d+" data-largeur="5" data-fin="2026-12-06T04:00:00.000Z">/);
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
    assert.match(infos, /22h–04h, entrée libre/);
    assert.match(infos, /23h–05h, entrée 15\.–/);
  });

  it("donne la prochaine date d'un rendez-vous, avec sa règle pour que le navigateur la recalcule", () => {
    assert.match(infos, /<h2 class="bloc__titre">Salsa Night<\/h2>\s*<div class="bloc__info"><p class="bloc__moyen">Le 2e jeudi du mois<\/p>/);
    assert.match(infos, /Prochain\u202F: <span class="rendez-vous__prochaine" data-frequence="\{&quot;type&quot;:&quot;mensuelle&quot;,&quot;rang&quot;:2,&quot;jour&quot;:4\}" data-ouverture="20:30" data-fermeture="00:00">jeudi 10 décembre<\/span>/);
  });

  it("garde les heures d'ouverture d'un tenant, et n'ajoute pas de bloc Archives sans affiches", () => {
    assert.match(infos, /<li>Vendredi <span class="bloc__heures">22h–05h<\/span><\/li>/);
    assert.doesNotMatch(infos, />Archives</);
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
      const locales = adresses.filter((a) => !/^(https?:|tel:|mailto:)/.test(a));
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
  let robots = "";

  before(async () => {
    dossier = await mkdtemp(join(tmpdir(), "noname-pages-"));
    const contenu = join(dossier, "contenu");
    await mkdir(contenu);
    await Promise.all(Object.entries(CONTENU).map(([nom, valeur]) => writeFile(join(contenu, nom), JSON.stringify(valeur))));
    const env = { SITE_URL: URL_EXEMPLE, SITE_NOINDEX: "1" };
    await construire({ maintenant: MAINTENANT, env, dossierContenu: contenu, dossierMusique: join(dossier, "sans-musique"), sortie: join(dossier, "dist") });
    for (const fichier of ["index.html", join("infos", "index.html"), "404.html"]) pages[fichier] = await readFile(join(dossier, "dist", fichier), "utf8");
    robots = await readFile(join(dossier, "dist", "robots.txt"), "utf8");
  });

  after(async () => {
    await rm(dossier, { recursive: true, force: true });
  });

  it("lie tous ses fichiers et ses deux vues depuis le dossier du site", () => {
    for (const page of Object.values(pages)) {
      const adresses = [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1] ?? "");
      const locales = adresses.filter((a) => !/^(https?:|tel:|mailto:)/.test(a));
      assert.ok(locales.length > 5);
      assert.deepEqual(locales.filter((a) => !a.startsWith("/noname/")), []);
    }
    assert.match(pages["index.html"] ?? "", /<a class="nom [^"]+" href="\/noname\/infos\/">/);
    assert.match(pages[join("infos", "index.html")] ?? "", /<a class="nom [^"]+" href="\/noname\/">/);
    assert.match(pages["404.html"] ?? "", /<a class="lien-action" href="\/noname\/infos\/">/);
  });

  it("reste hors des moteurs de recherche", () => {
    for (const page of [pages["index.html"] ?? "", pages[join("infos", "index.html")] ?? ""]) {
      assert.match(page, /<meta name="robots" content="noindex">/);
      assert.doesNotMatch(page, /rel="canonical"/);
    }
    assert.equal(robots, "User-agent: *\nDisallow: /\n");
  });
});
