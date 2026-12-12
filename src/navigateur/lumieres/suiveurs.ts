/* Ce que la page reprend du mur, image par image : le bouton NO NAME
   prend sa teinte principale et bat sur les temps de la musique (--pouls,
   nom.css) ; le bouton Son et la page des infos prennent
   aussi sa teinte. Et ce que le mur reprend
   de la page : la place du bouton NO NAME, d'où partent ses rayons
   (rayons.ts), qui bouge quand la page des infos défile. La page apprend
   aussi chaque nouveau temps du mur : les signes posés sur les infos
   changent sur lui (navigateur/melange/). */

import type { Source } from "./rayons.ts";
import { teinteAuRang } from "./teintes.ts";
import type { GrilleMur } from "./types.ts";

export interface Suiveurs {
  /** Le bouton NO NAME. */
  readonly nom: HTMLElement | null;
  /** Les autres éléments qui prennent la teinte du mur. */
  readonly autres: readonly HTMLElement[];
  /** Appelé à chaque nouveau temps du mur, avec son numéro ; jamais entre deux. */
  readonly surLeTemps: (battement: number) => void;
}

export interface Suivi {
  /** La place du bouton NO NAME, en boules depuis le centre du mur ; null s'il n'est pas affiché. */
  source(grille: GrilleMur, toile: DOMRect): Source | null;
  /** Écrit la teinte du mur (rang dans TEINTES) et le battement du bouton (0 à 1) ; prévient la page si un nouveau temps commence. */
  afficher(rangTeinte: number, pouls: number, battement: number): void;
}

const CLASSE_TEINTE = /^teinte-\d$/;

function teindre(element: HTMLElement, classe: string): void {
  element.classList.remove(...[...element.classList].filter((nom) => CLASSE_TEINTE.test(nom)));
  element.classList.add(classe);
}

export function suivreLeMur({ nom, autres, surLeTemps }: Suiveurs): Suivi {
  const teints = nom === null ? autres : [nom, ...autres];
  let classeAffichee = "";
  let poulsAffiche = "";
  /** Le temps en cours ; le premier temps vu n'est pas un nouveau temps. */
  let tempsEnCours: number | null = null;

  function compterLeTemps(battement: number): void {
    const temps = Math.floor(battement);
    if (temps === tempsEnCours) return;
    const nouveau = tempsEnCours !== null;
    tempsEnCours = temps;
    if (nouveau) surLeTemps(temps);
  }

  return {
    source(grille, toile) {
      if (nom === null) return null;
      const cadre = nom.getBoundingClientRect();
      if (cadre.width === 0) return null;
      const x = cadre.left + cadre.width / 2 - toile.left;
      const y = cadre.top + cadre.height / 2 - toile.top;
      return {
        x: (x - grille.origineX) / grille.cote - 0.5 - (grille.colonnes - 1) / 2,
        y: (y - grille.origineY) / grille.haut - 0.5 - (grille.rangees - 1) / 2,
      };
    },

    afficher(rangTeinte, pouls, battement) {
      compterLeTemps(battement);
      const classe = `teinte-${teinteAuRang(rangTeinte).classe}`;
      if (classe !== classeAffichee) {
        teints.forEach((element) => teindre(element, classe));
        classeAffichee = classe;
      }
      const valeur = pouls.toFixed(2);
      if (nom === null || valeur === poulsAffiche) return;
      nom.style.setProperty("--pouls", valeur);
      poulsAffiche = valeur;
    },
  };
}
