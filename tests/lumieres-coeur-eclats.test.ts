/* Le cœur du mur ne clignote jamais plus de trois fois par seconde (WCAG
   2.3.1), pas plus que le spectacle (tests/lumieres-eclats.test.ts) : quand
   il bat, quand il se gonfle au premier geste à n'importe quel moment de
   son battement, quand la musique part d'elle-même sur un de ses coups,
   quand il explose, puis quand le mur repart sur la musique la plus
   rapide qu'il suit. Sur un écran de bureau et sur un téléphone. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { finDeLAllumage } from "../src/navigateur/lumieres/allumage.ts";
import { BATTEMENTS_AVANT_LA_MUSIQUE } from "../src/navigateur/lumieres/coeur.ts";
import { PERIODE_COEUR } from "../src/navigateur/lumieres/coeur-lumiere.ts";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";
import { TEMPO_MAX } from "../src/navigateur/musique/cadence-musicale.ts";
import { CHANGEMENTS_PERMIS, pireBloc, pireBoule, rejouer, type Essai } from "./aides/eclats.ts";
import { hasard, pisteDeSynthese } from "./aides/piste.ts";

const piste = pisteDeSynthese({
  bpm: TEMPO_MAX, duree: 60, premier: 0.25, energie: (rang) => hasard(rang), frappe: (rang) => hasard(rang + 5000), claque: (rang) => hasard(rang + 9000),
});

/** Le cœur attend, le visiteur clique à `geste` (ms), le son part `chargement` ms plus tard. */
function clic(geste: number, chargement: number, ecran?: readonly [number, number]): Essai {
  return {
    appels: [{ instant: 50, appel: "attend" }, { instant: geste, appel: "arrive" }],
    musique: { piste, bascules: [geste + chargement] },
    ...(ecran === undefined ? {} : { ecran }),
  };
}

function verifier(secondes: number, essai: Essai): void {
  const mur = rejouer(secondes, essai);
  assert.ok(pireBoule(mur.series) <= CHANGEMENTS_PERMIS, `${pireBoule(mur.series)} changements dans une seconde`);
  for (const taille of [2, 3]) {
    const pire = pireBloc(mur, taille);
    assert.ok(pire <= CHANGEMENTS_PERMIS, `${pire} changements dans une seconde, blocs de ${taille}`);
  }
}

describe("le cœur ne clignote jamais plus de trois fois par seconde", () => {
  it("quand il bat, longtemps", () => {
    verifier(9, { appels: [{ instant: 50, appel: "attend" }] });
  });

  it("quand on clique à n'importe quel moment de son battement, puis quand il explose et que le mur repart sur la musique", () => {
    for (let part = 0; part < 1; part += 1 / 6) {
      verifier(8, clic(3000 + part * PERIODE_COEUR * 1000, 20));
    }
  });

  it("quand la musique part d'elle-même, sur un coup du cœur, aussitôt ou après un chargement", () => {
    for (const ecran of [[1440, 820], [390, 788]] as const) {
      const pret = (finDeLAllumage(construireGrille(ecran[0], ecran[1], 1).distanceMax) + BATTEMENTS_AVANT_LA_MUSIQUE * PERIODE_COEUR) * 1000;
      verifier(8, clic(pret, 20, ecran));
      verifier(9, clic(pret, 700, ecran));
    }
  });

  it("quand le son met du temps à venir, ou qu'on clique avant la fin de l'allumage", () => {
    verifier(9, clic(3200, 900));
    verifier(6, clic(400, 50));
  });

  it("sur un téléphone", () => {
    verifier(8, clic(3300, 150, [390, 788]));
  });

  it("quand la musique renonce et qu'il s'éteint", () => {
    verifier(8, { appels: [{ instant: 50, appel: "attend" }, { instant: 3000, appel: "arrive" }, { instant: 3300, appel: "renonce" }] });
  });
});
