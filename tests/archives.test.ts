/* Les archives de la page des infos : toutes les affiches passées, serrées
   bord à bord dans un seul bloc de l'escalier (DIRECTION-ARTISTIQUE.md,
   principes 4 et 12 : « le club a une histoire, on la voit en masse »).
   Une affiche par marche ferait défiler la page sans fin. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ArchiveAffiche } from "../src/commun/types.ts";
import { blocsArchives } from "../src/construction/gabarits/archives.ts";
import { rendreLesBlocs } from "../src/construction/gabarits/bloc.ts";

function archive(numero: number): ArchiveAffiche {
  return {
    id: `archive-${numero}`,
    nom: `Nuit n° ${numero}`,
    date: `2019-0${numero}-12`,
    affiche: { url: `https://cdn.sanity.io/images/p/d/affiche-${numero}-1000x1400.jpg`, largeur: 1000, hauteur: 1400, texteAlternatif: `Affiche de la nuit ${numero}`, genre: "affiche" },
  };
}

describe("les archives", () => {
  it("ne font aucun bloc sans affiche", () => {
    assert.deepEqual(blocsArchives([]), []);
  });

  it("tiennent dans un seul bloc de l'escalier, quel que soit le nombre d'affiches", () => {
    assert.equal(blocsArchives([1, 2, 3].map(archive)).length, 1);
    assert.equal(blocsArchives(Array.from({ length: 9 }, (_, rang) => archive(rang + 1))).length, 1);
  });

  it("serrent toutes les affiches dans une liste, chacune avec sa légende pour les lecteurs d'écran", () => {
    const page = rendreLesBlocs(blocsArchives([1, 2, 3].map(archive)));
    assert.match(page, /^<section class="bloc bloc--archives" data-rang="0" data-largeur="6">/);
    assert.match(page, /<h2 class="bloc__titre">Archives<\/h2>/);
    assert.match(page, /<ul class="archives" role="list">/);
    assert.equal(page.match(/<li><figure>/g)?.length, 3);
    assert.equal(page.match(/<img /g)?.length, 3);
    assert.match(page, /alt="Affiche de la nuit 2"/);
    assert.match(page, /<figcaption class="visuellement-cache">Nuit n°\s?2, 12\.02\.2019<\/figcaption>/);
    assert.doesNotMatch(page, /bloc--image/);
  });
});
