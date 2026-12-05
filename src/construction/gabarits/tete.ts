/* La tête de page : le mur de grosses boules de verre, d'un bord à l'autre
   du premier écran (D1, l'ancien site ; choix d'Eliott du 04.12.2026). Le
   navigateur y dessine ses lumières (src/navigateur/lumieres/) ; sans
   script, le mur reste allumé en bleu (mur.css). Le nom du club et la
   prochaine nuit y sont écrits pour les lecteurs d'écran ; la barre, juste
   dessous, montre la date. */

import { phraseProchaineNuit } from "../../commun/prochaine-nuit.ts";
import type { Nuit } from "../../commun/types.ts";
import { echapper } from "./outils.ts";

export function gabaritTete(nuit: Nuit | undefined): string {
  const validite = nuit === undefined ? "" : ` data-valable-jusqu-a="${nuit.fin.toISOString()}"`;
  return `<header id="haut" class="grand-mur"${validite}>
<h1 class="visuellement-cache">No Name</h1>
<p class="grand-mur__phrase visuellement-cache">${echapper(phraseProchaineNuit(nuit))}</p>
</header>`;
}
