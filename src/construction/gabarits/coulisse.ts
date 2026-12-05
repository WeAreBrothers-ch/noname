/* Le menu, derrière la page : le bouton Menu de la barre pousse la page de
   côté et découvre le mur, où chaque rubrique est écrite une lettre par
   boule (src/navigateur/lumieres/coulisse.ts ; demande d'Eliott du
   04.12.2026). Les liens sont dans la page, pour le clavier et les lecteurs
   d'écran ; tant que le menu est caché, ils ne prennent pas le focus
   (inert, retiré par le navigateur à l'ouverture). */

import { rubriquesDuSite, type Presences } from "./navigation.ts";
import { echapper, lienTelephone } from "./outils.ts";

export function gabaritCoulisse(presences: Presences, telephoneReservation: string): string {
  const liens = rubriquesDuSite(presences).map(({ href, libelle }) => `<li><a class="coulisse__lien" href="${href}">${libelle}</a></li>`);
  const reserver = `<li><a class="coulisse__lien" href="${lienTelephone(telephoneReservation)}" aria-label="${echapper(`Réserver au ${telephoneReservation}`)}">Réserver</a></li>`;
  return `<div id="coulisse" class="coulisse grand-mur grand-mur--eteint" inert>
<nav aria-label="Menu"><ul class="coulisse__menu">${liens.join("")}${reserver}</ul></nav>
</div>`;
}
