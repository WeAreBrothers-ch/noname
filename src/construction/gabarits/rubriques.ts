/* Les infos sous l'accueil, dans la disposition de la version d'Anaïs du
   07.12.2026 (demande du 14.12.2026 : « comme la version verte, mais sans
   le style ; on garde le style actuel, et les bandes qui défilent de droite
   à gauche ») : une bande qui défile, puis les soirées à venir s'il y en a ;
   la bande « Nos rendez-vous » et les rendez-vous, une carte avec sa photo
   par soirée et par rendez-vous (cartes.ts), puis l'appel aux idées de
   soirées (idee.ts) ; la bande « Infos pratiques » et ses trois cartes
   (pratique.ts) ; enfin le pied de page sur une grille de six colonnes
   (liens, adresse, numéros et horaires). Le style est celui du site (rubriques.css). */

import { heureClub } from "../../commun/dates.ts";
import type { Horaire, Reglages, RendezVous, Soiree, Telephone } from "../../commun/types.ts";
import { carteRendezVous, carteSoiree } from "./cartes.ts";
import { carteIdee } from "./idee.ts";
import { echapper, lienCarte, lienTelephone, texteClub } from "./outils.ts";
import { gabaritPratique } from "./pratique.ts";

/**
 * Une bande qui défile de droite à gauche. Le texte est répété deux fois à
 * l'identique : la piste glisse de la moitié de sa largeur, puis reprend,
 * sans à-coup. Les lecteurs d'écran lisent le titre caché, pas la bande.
 */
export function bande(texte: string, id: string): string {
  const morceau = Array.from({ length: 8 }, () => `<span>${echapper(texte)}</span>`).join("");
  return `<div class="bande" id="${id}">
  <h2 class="visuellement-cache">${echapper(texte)}</h2>
  <div class="bande__piste" aria-hidden="true"><div class="bande__morceau">${morceau}</div><div class="bande__morceau">${morceau}</div></div>
</div>`;
}

/** Ce que les rubriques montrent ; `photosAttendues` : les rendez-vous dont la photo n'est pas encore déposée. */
export interface ContenuRubriques {
  readonly soirees: readonly Soiree[];
  readonly rendezVous: readonly RendezVous[];
  readonly photosAttendues: ReadonlyMap<string, string>;
  readonly reglages: Reglages;
  /** Le chemin du site (outils.ts, racineDuSite) : les photos sont liées depuis là. */
  readonly racine: string;
}

export function gabaritRubriques({ soirees, rendezVous, photosAttendues, reglages, racine }: ContenuRubriques): string {
  const blocSoirees = soirees.length === 0 ? "" : `${bande("Soirées", "soirees")}
<div class="cartes">
${soirees.map((soiree) => carteSoiree(soiree, reglages, racine)).join("\n")}
</div>
`;
  return `${blocSoirees}${bande("Nos rendez-vous", "rendez-vous")}
<div class="cartes">
${rendezVous.map((rdv) => carteRendezVous(rdv, reglages, photosAttendues.has(rdv.id), racine)).join("\n")}
${carteIdee(reglages)}
</div>
${bande("Infos pratiques", "infos-pratiques")}
${gabaritPratique(reglages)}`;
}

/* ---- Le pied de page ---- */

const JOURS_PIED = ["LU", "MA", "ME", "JE", "VE", "SA", "DI"] as const;

/** Le nom de chaque ligne du pied de page, d'après le libellé du numéro dans les réglages. */
const NOMS_DES_NUMEROS: Readonly<Record<string, string>> = {
  "": "Questions",
  "le soir": "Soirées",
  "réservations": "Réservations",
};

function nomDuNumero(telephone: Telephone): string {
  const libelle = telephone.libelle ?? "";
  return NOMS_DES_NUMEROS[libelle] ?? libelle.charAt(0).toLocaleUpperCase("fr-CH") + libelle.slice(1);
}

function horairePied(horaire: Horaire | undefined): string {
  if (horaire === undefined) return "<span></span><span></span>";
  return `<span>${JOURS_PIED[horaire.jour - 1] ?? ""}</span><span>${heureClub(horaire.ouverture)}–${heureClub(horaire.fermeture)}</span>`;
}

/* Une ligne par numéro, en quatre colonnes alignées (libellé, numéro, jour, horaire). */
function tableauPied(reglages: Reglages): string {
  const lignes = Math.max(reglages.telephones.length, reglages.horaires.length);
  const rangees = Array.from({ length: lignes }, (_, n) => {
    const telephone = reglages.telephones[n];
    const tel = telephone === undefined ? "<span></span><span></span>"
      : `<span>${echapper(nomDuNumero(telephone))}</span><a href="${lienTelephone(telephone.numero)}">${echapper(telephone.numero)}</a>`;
    return `<li class="pied__ligne">${tel}${horairePied(reglages.horaires[n])}</li>`;
  });
  return `<ul class="pied__tableau">${rangees.join("")}</ul>`;
}

export function gabaritPied(reglages: Reglages): string {
  const { rue, npa, ville } = reglages.adresse;
  return `<footer class="pied">
  <div class="pied__haut">
    <nav class="pied__gauche" aria-label="Pied de page"><ul class="pied__nav">
      <li><a href="#infos-pratiques">Infos pratiques</a></li>
      <li><a href="#rendez-vous">Rendez-vous</a></li>
      <li><a href="https://www.instagram.com/${encodeURIComponent(reglages.instagram)}/">Instagram</a></li>
      <li><a href="mailto:${echapper(reglages.email)}">E-mail</a></li>
    </ul></nav>
    <p class="pied__adresse"><a href="${lienCarte(rue, npa, ville)}">${echapper(rue)}<br>${echapper(`${npa} ${ville}`)}</a></p>
    ${tableauPied(reglages)}
  </div>
  <div class="pied__bas"><span>${texteClub("Identité Anaïs Polo & Eliott Pina")}</span><span>2026</span></div>
</footer>`;
}
