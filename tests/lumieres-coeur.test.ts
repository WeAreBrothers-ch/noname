/* Le cœur du mur, en attendant la musique : sa forme selon l'écran, ses
   étapes (il bat, se gonfle au premier geste, explose quand le son part,
   ou s'éteint), et le passage au spectacle. Avant que la musique parte
   d'elle-même : tests/lumieres-coeur-depart.test.ts ; ses éclats sont
   comptés dans tests/lumieres-coeur-eclats.test.ts. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calerSurLeMur, colonneDuNom, largeurDuNom, rangDuNom } from "../src/navigateur/calage.ts";
import { BORD, DEDANS, formeDuCoeur } from "../src/navigateur/lumieres/coeur-forme.ts";
import { PERIODE_COEUR, TEINTE_COEUR } from "../src/navigateur/lumieres/coeur-lumiere.ts";
import { construireGrille } from "../src/navigateur/lumieres/grille.ts";
import { jouerSpectacle } from "../src/navigateur/lumieres/programme.ts";
import { creerScene } from "../src/navigateur/lumieres/scene.ts";
import { sortieEteinte, type Cadence, type Sortie } from "../src/navigateur/lumieres/types.ts";
import { centreDuCoeur, FIN_ALLUMAGE, GRILLE, IMAGE, nouveauCoeur, tourner } from "./aides/coeur.ts";

/** Une musique à 120 battements par minute partie à `depart` (ms) : un temps tombe 350 ms après, puis toutes les 500 ms. */
function musique(depart: number): Cadence {
  return {
    musicale: true,
    battement: (maintenant) => 0.3 + (maintenant - depart) / 500,
    tableau: (k) => k,
    energie: () => 1,
    frappe: () => 1,
    claque: () => 1,
  };
}


describe("la forme du cœur", () => {
  const ecrans: readonly (readonly [number, number, number])[] = [
    [320, 560, 16], [390, 788, 16], [1440, 820, 27], [1920, 890, 27], [1920, 1200, 49],
  ];

  for (const [largeur, hauteur, boules] of ecrans) {
    it(`sur un écran de ${largeur} × ${hauteur}, le plus grand cœur qu'on voit en entier, au milieu`, () => {
      const grille = construireGrille(largeur, hauteur, 1);
      const forme = formeDuCoeur(grille);
      const coeur = grille.boules.filter((b) => forme.roles[b.index] === DEDANS);
      assert.equal(coeur.length, boules);
      for (const b of coeur) {
        const vueX = Math.min(b.px + grille.cote, largeur) - Math.max(b.px, 0);
        const vueY = Math.min(b.py + grille.haut, hauteur) - Math.max(b.py, 0);
        assert.ok(vueX >= grille.cote * 0.9 && vueY >= grille.haut * 0.9, `boule ${b.col}, ${b.rang} coupée par le bord`);
      }
      assert.ok(Math.abs(forme.x) < 0.01 && Math.abs(forme.y) < 0.5, "centré");
    });
  }

  it("sur la page des infos d'un téléphone, entoure le bouton monté en haut, sans être coupé", () => {
    const calage = calerSurLeMur(390, 664);
    const grille = construireGrille(390, 750, 1, 664 / 2);
    const bouton = {
      x: calage.gauche + (colonneDuNom(calage) - 1 + largeurDuNom(calage) / 2) * calage.cote - grille.origineX,
      y: calage.dessus + (rangDuNom(calage, true) + 0.5) * calage.haut - grille.origineY,
    };
    const centre = { x: bouton.x / grille.cote - (grille.colonnes - 1) / 2 - 0.5, y: bouton.y / grille.haut - (grille.rangees - 1) / 2 - 0.5 };
    assert.ok(centre.y < -2.5, "le bouton est bien en haut de l’écran");
    const forme = formeDuCoeur(grille, centre);
    const coeur = grille.boules.filter((b) => forme.roles[b.index] === DEDANS);
    assert.equal(coeur.length, 16);
    for (const b of coeur) {
      assert.ok(b.py >= 0 && b.py + grille.haut <= 664 && b.px >= 0 && b.px + grille.cote <= 390, `boule ${b.col}, ${b.rang} coupée par le bord`);
    }
    assert.ok(Math.abs(forme.x - Math.round(centre.x)) < 0.01 && Math.abs(forme.y - Math.round(centre.y)) < 0.5, "centré sur le bouton");
  });

  it("son bord touche le cœur par un côté, tout autour", () => {
    const grille = construireGrille(1440, 820, 1);
    const forme = formeDuCoeur(grille);
    const role = (col: number, rang: number): number => forme.roles[rang * grille.colonnes + col] ?? 0;
    const bord = grille.boules.filter((b) => forme.roles[b.index] === BORD);
    assert.ok(bord.length > 12);
    for (const { col, rang } of bord) {
      assert.ok([role(col - 1, rang), role(col + 1, rang), role(col, rang - 1), role(col, rang + 1)].includes(DEDANS));
    }
  });
});

describe("le cœur, de l'attente à l'explosion", () => {
  const grille = GRILLE;
  const centre = centreDuCoeur();
  const coin = grille.boules[0];
  const fin = FIN_ALLUMAGE;
  const sortie = sortieEteinte();
  const nouveau = nouveauCoeur;
  assert.ok(coin !== undefined);

  it("bat, rose sur le mur sombre, une fois le mur allumé : un coup par battement", () => {
    const coeur = nouveau();
    coeur.appeler("attend", 50);
    assert.equal(tourner(coeur, 50, fin + 3000), null);
    const vue = (boule: typeof centre, maintenant: number): Sortie => {
      const ici = sortieEteinte();
      coeur.etat(boule, maintenant, ici);
      return ici;
    };
    const auCoup = vue(centre, fin + 2 * PERIODE_COEUR * 1000 + 1);
    assert.ok(auCoup.niveau > 0.95 && auCoup.b === TEINTE_COEUR && auCoup.melange === 1, "au coup");
    const entre = vue(centre, fin + 2.5 * PERIODE_COEUR * 1000);
    assert.ok(entre.niveau < 0.8 && entre.niveau > 0.6, "entre deux coups");
    const autour = vue(coin, fin + 2 * PERIODE_COEUR * 1000 + 1);
    assert.ok(autour.niveau < 0.2 && autour.melange === 0, "le mur reste sombre");
  });

  it("se gonfle au premier geste, explose quand le son part, et rend le mur sur un temps de la musique, une seconde au moins après", () => {
    const coeur = nouveau();
    coeur.appeler("attend", 50);
    tourner(coeur, 50, 3000);
    coeur.appeler("arrive", 3000);
    coeur.etat(centre, 3010, sortie);
    assert.equal(sortie.niveau, 1);
    coeur.appeler("joue", 3100);
    coeur.suivre(musique(3100));
    coeur.avancer(3100, grille);
    coeur.etat(centre, 3101, sortie);
    assert.ok(sortie.blanc > 0.9, "le cœur blanchit d'un coup");
    const lache = tourner(coeur, 3100 + IMAGE, 6000);
    assert.ok(lache !== null && lache >= 4450 && lache < 4450 + 2 * IMAGE, `rendu à ${String(lache)} ms, au temps de 4450 ms`);
  });

  it("n'explose qu'une fois le mur allumé, même si le son part avant", () => {
    const coeur = nouveau();
    coeur.appeler("attend", 50);
    coeur.appeler("arrive", 300);
    coeur.appeler("joue", 350);
    coeur.suivre(musique(350));
    tourner(coeur, 350, fin - 50);
    coeur.etat(centre, fin - 50, sortie);
    assert.ok(sortie.blanc < 0.3, "encore gonflé");
    const lache = tourner(coeur, fin - 50, fin + 3000);
    assert.ok(lache !== null && lache >= fin + 1000, "l'explosion dure une seconde au moins après l'allumage");
  });

  it("sans rythme connu, l'explosion dure un temps fixe", () => {
    const coeur = nouveau();
    coeur.appeler("attend", 50);
    coeur.appeler("joue", 3000);
    const lache = tourner(coeur, 3000, 6000);
    assert.ok(lache !== null && Math.abs(lache - 4300) < IMAGE * 2);
  });

  it("s'éteint si la musique renonce, et ne revient plus", () => {
    const coeur = nouveau();
    coeur.appeler("attend", 50);
    coeur.appeler("arrive", 3000);
    coeur.appeler("renonce", 3100);
    const lache = tourner(coeur, 3100, 5000);
    assert.ok(lache !== null && lache >= 3600 && lache < 3600 + IMAGE * 2);
    coeur.appeler("attend", 5000);
    assert.equal(coeur.avancer(5000, grille), false);
  });

  it("ne vient jamais si la musique est partie sans lui", () => {
    const coeur = nouveau();
    coeur.appeler("joue", 50);
    coeur.appeler("attend", 100);
    assert.equal(coeur.avancer(100, grille), false);
  });

  it("sans mouvement, reste immobile et disparaît d'un coup quand le son part", () => {
    const coeur = nouveau(true);
    coeur.appeler("attend", 50);
    coeur.avancer(2000, grille);
    coeur.etat(centre, 2000, sortie);
    const avant = { ...sortie };
    coeur.etat(centre, 2000 + PERIODE_COEUR * 500, sortie);
    assert.deepEqual(sortie, avant);
    coeur.appeler("joue", 3000);
    assert.equal(coeur.avancer(3000, grille), false);
  });
});

describe("du cœur au spectacle", () => {
  const grille = construireGrille(1440, 820, 1);
  const coin = grille.boules[0];
  assert.ok(coin !== undefined);

  it("pendant que le cœur bat, toucher le mur ne repeint rien ; quand le son part, le spectacle prend la musique aussitôt, sans anneau", () => {
    const scene = creerScene(0, false);
    scene.commencer(0, grille);
    scene.appeler("attend", 50);
    scene.avancer(3000, grille);
    assert.equal(scene.toucher(0, 0, 3000), false);
    const cadence = musique(3100);
    scene.appeler("joue", 3100);
    scene.suivre(cadence, 3100);
    for (let maintenant = 3100; maintenant <= 5000; maintenant += IMAGE) scene.avancer(maintenant, grille);
    const vue = sortieEteinte();
    const attendue = sortieEteinte();
    scene.etat(coin, 5000, vue, grille);
    jouerSpectacle(cadence.battement(5000), 0, coin, attendue, grille, cadence, null);
    assert.deepEqual(vue, attendue, "le coin du mur suit déjà la musique");
    assert.equal(scene.toucher(0, 0, 5000), true);
  });

});
