/* Le mur ne clignote jamais plus de trois fois par seconde (WCAG 2.3.1,
   seuil général des éclats ; retour d'Eliott du 30.11.2026, « trop
   épileptique… ça fait mal à la tête »). On rejoue le spectacle image par
   image, on calcule la luminance de chaque boule comme le navigateur la
   compose, puis on compte les sursauts : un éclat est une paire de
   changements opposés de 10 % de la luminance ou plus. On compte boule par
   boule (plus sévère que la règle, une boule étant plus petite que la zone
   qu'elle vise), puis par blocs de 2 × 2 et 3 × 3 boules, qui couvrent le
   quart d'un champ de vision de 10° à distance d'écran ou plus.
   Avec la musique aussi : au tempo le plus rapide que le mur suit
   (TEMPO_MAX), sur une musique dont l'énergie, la grosse caisse et les
   claps changent au hasard à chaque battement, et quand on la coupe et la
   remet sans cesse en touchant le mur. Coupée, elle s'arrête où elle en
   est, comme l'élément audio du navigateur. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INTERVALLE_TOUCHER_MS } from "../src/navigateur/lumieres/spectacle.ts";
import { PROGRAMME_MUSICAL } from "../src/navigateur/lumieres/tableaux-musique.ts";
import { TEINTES } from "../src/navigateur/lumieres/teintes.ts";
import { cadenceMusicale, TEMPO_MAX } from "../src/navigateur/musique/cadence-musicale.ts";
import { CHANGEMENTS_PERMIS, pireBloc, pireBoule, rejouer } from "./aides/eclats.ts";
import { hasard, pisteDeSynthese } from "./aides/piste.ts";

/* Le programme complet : l'allumage, puis les six tableaux de seize battements (48 s), et le retour au premier. */
const DUREE_PROGRAMME = 3 + (TEINTES.length * 16) / 2 + 2;

describe("le mur ne clignote jamais plus de trois fois par seconde", () => {
  const spectacle = rejouer(DUREE_PROGRAMME);

  it("sur une boule, de l'allumage à la fin du programme", () => {
    assert.ok(pireBoule(spectacle.series) <= CHANGEMENTS_PERMIS, `${pireBoule(spectacle.series)} changements dans une seconde`);
  });

  it("sur un bloc de 2 × 2 ou de 3 × 3 boules", () => {
    for (const taille of [2, 3]) {
      const pire = pireBloc(spectacle, taille);
      assert.ok(pire <= CHANGEMENTS_PERMIS, `${pire} changements dans une seconde, blocs de ${taille}`);
    }
  });

  it("même quand on touche le mur aussi vite que possible", () => {
    const touchers = Array.from({ length: 40 }, (_, n) => 2000 + n * 250);
    const touche = rejouer(14, { touchers });
    assert.ok(pireBoule(touche.series) <= CHANGEMENTS_PERMIS, `${pireBoule(touche.series)} changements dans une seconde`);
    for (const taille of [2, 3]) assert.ok(pireBloc(touche, taille) <= CHANGEMENTS_PERMIS, `${pireBloc(touche, taille)} changements, blocs de ${taille}`);
    assert.equal(INTERVALLE_TOUCHER_MS, 1000);
  });

  it("en mode clair aussi, sur le papier blanc, de l'allumage à la fin du programme", () => {
    const clair = rejouer(DUREE_PROGRAMME, { clair: true });
    assert.ok(pireBoule(clair.series) <= CHANGEMENTS_PERMIS, `${pireBoule(clair.series)} changements dans une seconde`);
    for (const taille of [2, 3]) assert.ok(pireBloc(clair, taille) <= CHANGEMENTS_PERMIS, `${pireBloc(clair, taille)} changements, blocs de ${taille}`);
  });
});

describe("le mur ne clignote jamais plus de trois fois par seconde sur la musique", () => {
  /* La musique la plus rapide que le mur suit battement par battement, et la plus capricieuse. */
  const piste = pisteDeSynthese({
    bpm: TEMPO_MAX, duree: 150, energie: (rang) => hasard(rang), frappe: (rang) => hasard(rang + 5000), claque: (rang) => hasard(rang + 9000),
  });
  const PHRASES = 11;
  const DUREE = 3 + (PHRASES * 16 * 60) / TEMPO_MAX + 2;

  it("suit cette musique temps par temps, et passe par tous ses tableaux pendant l'essai", () => {
    let lecture = 10;
    const cadence = cadenceMusicale(piste, () => lecture);
    const avant = cadence.battement(0);
    lecture = 11;
    assert.ok(Math.abs(cadence.battement(1) - avant - TEMPO_MAX / 60) < 1e-6, "un battement du mur par temps de la musique");
    const joues = new Set(Array.from({ length: PHRASES }, (_, k) => cadence.tableau(k + 1)));
    assert.equal(joues.size, PROGRAMME_MUSICAL.length);
  });

  it("de l'allumage à la fin du programme, sur une boule et sur des blocs, en mode sombre et en mode clair", () => {
    for (const clair of [false, true]) {
      const spectacle = rejouer(DUREE, { musique: { piste, bascules: [0] }, clair });
      assert.ok(pireBoule(spectacle.series) <= CHANGEMENTS_PERMIS, `${pireBoule(spectacle.series)} changements dans une seconde`);
      for (const taille of [2, 3]) {
        const pire = pireBloc(spectacle, taille);
        assert.ok(pire <= CHANGEMENTS_PERMIS, `${pire} changements dans une seconde, blocs de ${taille}`);
      }
    }
  });

  it("même quand on touche le mur sans cesse pendant la musique", () => {
    const touchers = Array.from({ length: 60 }, (_, n) => 4000 + n * 230);
    const touche = rejouer(20, { touchers, musique: { piste, bascules: [0] } });
    assert.ok(pireBoule(touche.series) <= CHANGEMENTS_PERMIS, `${pireBoule(touche.series)} changements dans une seconde`);
    for (const taille of [2, 3]) assert.ok(pireBloc(touche, taille) <= CHANGEMENTS_PERMIS, `${pireBloc(touche, taille)} changements, blocs de ${taille}`);
  });

  it("avec le bouton NO NAME qui envoie ses rayons à chaque temps, au milieu du mur", () => {
    const rayons = rejouer(20, { musique: { piste, bascules: [0] }, bouton: () => ({ x: 0, y: 0 }) });
    assert.ok(pireBoule(rayons.series) <= CHANGEMENTS_PERMIS, `${pireBoule(rayons.series)} changements dans une seconde`);
    for (const taille of [2, 3]) assert.ok(pireBloc(rayons, taille) <= CHANGEMENTS_PERMIS, `${pireBloc(rayons, taille)} changements, blocs de ${taille}`);
  });

  it("même quand la page des infos défile et emmène le bouton, et qu'on le survole sans cesse", () => {
    /* Le bouton monte d'une boule tous les dixièmes de seconde, puis redescend : ses anneaux ne bougent qu'aux temps. */
    const bouton = (maintenant: number): { x: number; y: number } => ({ x: 0, y: 4 - Math.abs(((maintenant / 100) % 16) - 8) });
    const touchers = Array.from({ length: 60 }, (_, n) => 4000 + n * 230);
    const defile = rejouer(20, { musique: { piste, bascules: [0] }, bouton, touchers });
    assert.ok(pireBoule(defile.series) <= CHANGEMENTS_PERMIS, `${pireBoule(defile.series)} changements dans une seconde`);
    for (const taille of [2, 3]) assert.ok(pireBloc(defile, taille) <= CHANGEMENTS_PERMIS, `${pireBloc(defile, taille)} changements, blocs de ${taille}`);
  });

  it("même quand on coupe et remet la musique sans cesse en touchant le mur", () => {
    const bascules = Array.from({ length: 40 }, (_, n) => 2500 + n * 300);
    const touchers = Array.from({ length: 40 }, (_, n) => 2000 + n * 250);
    for (const clair of [false, true]) {
      const agite = rejouer(16, { touchers, musique: { piste, bascules }, clair });
      assert.ok(pireBoule(agite.series) <= CHANGEMENTS_PERMIS, `${pireBoule(agite.series)} changements dans une seconde`);
      for (const taille of [2, 3]) assert.ok(pireBloc(agite, taille) <= CHANGEMENTS_PERMIS, `${pireBloc(agite, taille)} changements, blocs de ${taille}`);
    }
  });
});
