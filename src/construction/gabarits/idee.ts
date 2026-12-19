/* Sous les rendez-vous : « Une idée pour une future soirée ? », avec de quoi
   écrire au club, sur Instagram ou par mail (demande d'Anaïs du 16.12.2026).
   La même carte que les rendez-vous (cartes.css), sans photo ; le style est
   dans idee.css. */

import type { Reglages } from "../../commun/types.ts";
import { echapper, texteClub } from "./outils.ts";

export function carteIdee(reglages: Reglages): string {
  const compte = reglages.instagram;
  return `<section class="carte idee">
  <h3 class="idee__phrase">${texteClub("Une idée pour une")} <br>${texteClub("future soirée ?")}</h3>
  <p class="idee__liens">
    <a class="idee__lien" href="https://www.instagram.com/${encodeURIComponent(compte)}/" aria-label="Instagram : @${echapper(compte)}">Instagram</a>
    <a class="idee__lien" href="mailto:${echapper(reglages.email)}" aria-label="Mail : ${echapper(reglages.email)}">Mail</a>
  </p>
</section>`;
}
