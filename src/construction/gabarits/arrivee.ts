/* La page d'arrivée (maquette d'Anaïs du 12.12.2026) : une grille de huit
   colonnes, marges et gouttières de 20 px. En haut à gauche, la
   pastille qui passe le rose du site au vert, et le bouton Son dessous (son.ts) ; sur la 4e colonne, l'adresse
   sur deux lignes ; à côté, les horaires, un trait entre l'ouverture et la
   fermeture. En bas, l'e-mail et Instagram, sur les mêmes colonnes que
   l'adresse et les horaires. Le bouton NO NAME, au milieu, est dans la
   page (nom.ts). Les infos sont montrées sur l'accueil seulement ; le mur
   de boules et le bouton Son restent sur tout le site (arrivee.css). */

import { heureClub } from "../../commun/dates.ts";
import type { Reglages } from "../../commun/types.ts";
import { echapper, lienCarte, texteClub } from "./outils.ts";

const JOURS_COURTS = ["LU", "MA", "ME", "JE", "VE", "SA", "DI"] as const;
const JOURS_LONGS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

function horaires(reglages: Reglages): string {
  const lignes = [...reglages.horaires]
    .sort((a, b) => a.jour - b.jour)
    .map((h) => `<div class="arrivee__jour"><dt><abbr title="${JOURS_LONGS[h.jour - 1] ?? ""}">${JOURS_COURTS[h.jour - 1] ?? ""}</abbr></dt><dd><span class="arrivee__heure">${heureClub(h.ouverture)}</span><span class="arrivee__trait" aria-hidden="true"></span><span class="visuellement-cache"> à </span><span class="arrivee__heure">${heureClub(h.fermeture)}</span></dd></div>`)
    .join("");
  return `<dl class="arrivee__horaires" aria-label="Horaires">${lignes}</dl>`;
}

export function gabaritArrivee(reglages: Reglages): string {
  const { rue, npa, ville } = reglages.adresse;
  const compte = reglages.instagram;
  return `<button class="pastille" type="button" aria-pressed="false"><span class="visuellement-cache">Texte vert</span></button>
<div class="arrivee">
<address class="arrivee__adresse"><a href="${lienCarte(rue, npa, ville)}">${texteClub(rue)}<br>${texteClub(`${npa} ${ville}`)}</a></address>
${horaires(reglages)}
<p class="arrivee__mail"><a href="mailto:${echapper(reglages.email)}">${echapper(reglages.email)}</a></p>
<p class="arrivee__instagram"><a href="https://www.instagram.com/${encodeURIComponent(compte)}/" aria-label="Instagram : @${echapper(compte)}">Instagram</a></p>
</div>`;
}
