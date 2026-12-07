/* La barre noire qui reste en haut de l'écran une fois le mur passé, comme
   celle de Solstice (R11, choix d'Eliott du 01.12.2026) : le nom du club, la
   date de la prochaine nuit en points, l'adresse, les rubriques sur grand
   écran, Son (quand le site a sa musique, demande d'Eliott du 07.12.2026),
   Réserver et Menu. Posée juste sous le mur, elle colle au haut quand on
   descend. Le nom du club prend la couleur du mur et la suit.
   Menu est un lien vers le pied de page, qui liste les rubriques : sans
   script, il y mène ; avec, il devient le bouton qui ouvre le menu derrière
   la page (src/navigateur/menu.ts). */

import { dateCourte } from "../../commun/dates.ts";
import type { Nuit, Reglages } from "../../commun/types.ts";
import type { AdressesMusique } from "../musique.ts";
import { rubriquesDuSite, type Presences } from "./navigation.ts";
import { echapper, lienTelephone } from "./outils.ts";

/** Le mur s'allume en bleu : la barre commence dans la même teinte (jetons.css). */
const TEINTE_DE_DEPART = "teinte-3";

/** Trois rangées de points, comme les boules du mur. */
const ICONE_MENU = `<svg class="barre__icone" viewBox="0 0 20 14" aria-hidden="true" focusable="false">${
  [2, 7, 12].flatMap((y) => [2, 6, 10, 14, 18].map((x) => `<circle cx="${x}" cy="${y}" r="1.6"/>`)).join("")
}</svg>`;

/* Le bouton Son : les mêmes points, en colonnes d'égaliseur quand la
   musique joue, retombés en une ligne quand elle est coupée (barre.css).
   Il n'apparaît qu'avec le script, qui seul joue la musique
   (src/navigateur/musique/son.ts). */
const HAUTEURS_DES_COLONNES = [2, 3, 1, 3, 2] as const;

const ICONE_SON = `<svg class="barre__icone" viewBox="0 0 20 14" aria-hidden="true" focusable="false">${
  [2, 6, 10, 14, 18].flatMap((x, colonne) => [12, 7, 2]
    .slice(0, HAUTEURS_DES_COLONNES[colonne])
    .map((y, etage) => `<circle${etage > 0 ? ` class="barre__onde"` : ""} cx="${x}" cy="${y}" r="1.6"/>`)).join("")
}</svg>`;

function boutonSon(musique: AdressesMusique | undefined): string {
  if (musique === undefined) return "";
  return `<button class="barre__bouton barre__son" type="button" aria-pressed="false" data-son="${echapper(musique.son)}" data-rythme="${echapper(musique.rythme)}">${ICONE_SON}<span class="barre__mot">Son</span></button>
    `;
}

function quand(nuit: Nuit | undefined): string {
  const date = nuit === undefined ? "" : `<time datetime="${nuit.date}">${dateCourte(nuit.date)}</time>`;
  return `<p class="barre__quand"${nuit === undefined ? " hidden" : ""}><span class="visuellement-cache">Prochaine nuit : </span><span class="barre__date">${date}</span></p>`;
}

export interface DonneesBarre {
  readonly nuit: Nuit | undefined;
  readonly reglages: Reglages;
  readonly presences: Presences;
  /** La musique du site, si elle a été préparée (construction/musique.ts). */
  readonly musique?: AdressesMusique;
}

export function gabaritBarre({ nuit, reglages, presences, musique }: DonneesBarre): string {
  const { rue, ville } = reglages.adresse;
  const telephone = reglages.telephoneReservation;
  const liens = rubriquesDuSite(presences).map(({ href, libelle }) => `<li><a href="${href}">${libelle}</a></li>`).join("");
  return `<div class="barre ${TEINTE_DE_DEPART}">
  <a class="barre__nom" href="#haut">No Name</a>
  ${quand(nuit)}
  <p class="barre__lieu">${echapper(`${rue}, ${ville}`)}</p>
  <nav class="barre__nav" aria-label="Raccourcis">
    <ul class="barre__liens">${liens}</ul>
    ${boutonSon(musique)}<a class="barre__bouton" href="${lienTelephone(telephone)}" aria-label="${echapper(`Réserver au ${telephone}`)}">Réserver</a>
    <a class="barre__bouton barre__menu" href="#pied">${ICONE_MENU}<span class="barre__mot">Menu</span></a>
  </nav>
</div>`;
}
