/* Le cœur du mur avant la musique : combien de temps on le voit battre
   avant que la musique parte d'elle-même (quand le navigateur le permet),
   sans que son battement recommence, et jamais d'explosion en retard. Le
   reste de ses étapes est dans tests/lumieres-coeur.test.ts. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BATTEMENTS_AVANT_LA_MUSIQUE } from "../src/navigateur/lumieres/coeur.ts";
import { PERIODE_COEUR } from "../src/navigateur/lumieres/coeur-lumiere.ts";
import { creerScene } from "../src/navigateur/lumieres/scene.ts";
import { sortieEteinte } from "../src/navigateur/lumieres/types.ts";
import { centreDuCoeur, FIN_ALLUMAGE, GRILLE, nouveauCoeur, tourner } from "./aides/coeur.ts";

describe("le cœur, avant que la musique parte d'elle-même", () => {
  const grille = GRILLE;
  const centre = centreDuCoeur();
  const fin = FIN_ALLUMAGE;
  const sortie = sortieEteinte();
  const nouveau = nouveauCoeur;

  it("dit combien de temps il doit encore battre avant que la musique parte d'elle-même : deux battements après l'allumage, jusqu'à un coup", () => {
    const coeur = nouveau();
    assert.equal(coeur.attente(0), 0, "sans cœur, rien à attendre");
    coeur.appeler("attend", 50);
    const pret = fin + BATTEMENTS_AVANT_LA_MUSIQUE * PERIODE_COEUR * 1000;
    assert.ok(Math.abs(coeur.attente(50) - (pret - 50)) < 1e-6);
    assert.equal(coeur.attente(pret + 10), 0);
    tourner(coeur, 50, pret);
    coeur.etat(centre, pret + 1, sortie);
    assert.ok(sortie.niveau > 0.95, "la musique part sur un coup du cœur");
  });

  it("sans mouvement, il attend autant de battements, depuis qu'il est là", () => {
    const coeur = nouveau(true);
    coeur.appeler("attend", 50);
    assert.ok(Math.abs(coeur.attente(1000) - (50 + BATTEMENTS_AVANT_LA_MUSIQUE * PERIODE_COEUR * 1000 - 1000)) < 1e-6);
  });

  it("ne recommence pas son battement si la musique l'appelle de nouveau (geste refusé)", () => {
    const coeur = nouveau();
    coeur.appeler("attend", 50);
    const plusTard = fin + 1.3 * PERIODE_COEUR * 1000;
    const avant = sortieEteinte();
    coeur.etat(centre, plusTard, avant);
    const attenteAvant = coeur.attente(plusTard);
    coeur.appeler("attend", fin + 1.2 * PERIODE_COEUR * 1000);
    coeur.etat(centre, plusTard, sortie);
    assert.deepEqual(sortie, avant);
    assert.equal(coeur.attente(plusTard), attenteAvant);
  });

  it("n'explose pas en retard : si le mur n'était pas dessiné quand le son est parti (hors de l'écran, onglet caché), il le rend sans exploser", () => {
    const coeur = nouveau();
    coeur.appeler("attend", 50);
    tourner(coeur, 50, 3000);
    coeur.appeler("joue", 3000);
    assert.equal(coeur.avancer(6000, grille), false);
    coeur.appeler("attend", 6100);
    assert.equal(coeur.avancer(6100, grille), false, "et ne revient plus");
  });

  it("la scène dit combien de temps le cœur doit encore battre", () => {
    const scene = creerScene(0, false);
    scene.commencer(0, grille);
    assert.equal(scene.attenteDuCoeur(0), 0);
    scene.appeler("attend", 50);
    const pret = fin + BATTEMENTS_AVANT_LA_MUSIQUE * PERIODE_COEUR * 1000;
    assert.ok(Math.abs(scene.attenteDuCoeur(100) - (pret - 100)) < 1e-6);
  });
});
