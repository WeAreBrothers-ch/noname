/* Pose le bouton NO NAME et les cases sur les boules du mur (calage.ts) :
   la page reçoit la taille d'une boule, le jeu entre deux cases, le bord
   de la première colonne entière et le haut de la première rangée
   entière, et chaque case sa place et sa taille en boules (rangement.ts).
   Une case dont le texte déborde gagne des rangées : rien n'est jamais
   coupé. Sans script, la grille de carres.css range les cases seule, sans
   les caler sur le mur. */

import {
  calerSurLeMur,
  colonneDesCases,
  colonneDuNom,
  colonnesDesCases,
  hauteurDuCarre,
  largeurDuCarre,
  largeurDuNom,
  rangDesCases,
  rangDuNom,
  type Calage,
} from "./calage.ts";
import { rangerLesCases, type Taille } from "./rangement.ts";

export interface Carres {
  /** Recale tout : à chaque changement de vue, de taille d'écran ou de texte. */
  recaler(): void;
}

/** Une taille en boules écrite dans la page, ou la valeur par défaut si elle est illisible. */
function enBoules(valeur: string | undefined, parDefaut: number): number {
  const nombre = Number.parseInt(valeur ?? "", 10);
  return Number.isInteger(nombre) && nombre > 0 ? nombre : parDefaut;
}

/** Une case couvre ses boules, à sa place si elle en a une ; son jeu tout autour (sa marge, carre.css) laisse voir le mur. */
function etendre(carre: HTMLElement, largeur: number, hauteur: number, colonne?: number, rang?: number): void {
  carre.style.gridColumn = `${colonne ?? "auto"} / span ${largeur}`;
  carre.style.gridRow = `${rang ?? "auto"} / span ${hauteur}`;
}

function poserLaGrille(racine: HTMLElement, calage: Calage, surLesCarres: boolean): void {
  const mesures: Readonly<Record<string, string>> = {
    "--cote": `${calage.cote}px`,
    "--haut": `${calage.haut}px`,
    "--gauche": `${calage.gauche}px`,
    "--dessus": `${calage.dessus}px`,
    "--jeu": `${calage.jeu}px`,
    "--pistes": String(calage.colonnes),
    "--colonne-nom": String(colonneDuNom(calage)),
    "--largeur-nom": String(largeurDuNom(calage)),
    "--rang-nom": String(rangDuNom(calage, surLesCarres)),
  };
  Object.entries(mesures).forEach(([nom, valeur]) => racine.style.setProperty(nom, valeur));
}

/** La taille voulue d'une case, en boules, à la largeur de la zone ; une image n'en change pas. */
function tailleVoulue(carre: HTMLElement, calage: Calage): Taille {
  const image = carre.classList.contains("carre--image");
  return {
    largeur: largeurDuCarre(enBoules(carre.dataset["largeur"], 3), calage, image),
    hauteur: enBoules(carre.dataset["hauteur"], 2),
    fixe: image,
  };
}

/**
 * Les largeurs d'abord, puis une seule lecture de la page pour les
 * hauteurs : le navigateur ne recalcule qu'une fois. La hauteur lue est
 * celle du texte et de l'intérieur de la case, plus son cadre. Puis
 * chaque case reçoit sa place, sous le bouton.
 */
function calerLesCarres(carres: readonly HTMLElement[], calage: Calage): void {
  const voulues = carres.map((carre) => tailleVoulue(carre, calage));
  carres.forEach((carre, rang) => {
    const voulue = voulues[rang];
    if (voulue !== undefined) etendre(carre, voulue.largeur, voulue.hauteur);
  });
  const textes = carres.map((carre) => carre.scrollHeight + carre.offsetHeight - carre.clientHeight);
  const tailles = voulues.map((voulue, rang): Taille => (voulue.fixe === true ? voulue : { ...voulue, hauteur: hauteurDuCarre(voulue.hauteur, textes[rang] ?? 0, calage) }));
  const colonne = colonneDesCases(calage);
  const premierRang = rangDesCases(calage);
  rangerLesCases(tailles, colonnesDesCases(calage)).forEach((place, rang) => {
    const carre = carres[rang];
    if (carre !== undefined) etendre(carre, place.largeur, place.hauteur, colonne + place.colonne, premierRang + place.rang);
  });
}

export function initCarres(): Carres | null {
  const grille = document.querySelector<HTMLElement>(".carres");
  if (grille === null) return null;
  const racine = document.documentElement;
  const mur = document.querySelector<HTMLElement>(".grand-mur");
  /* Haute comme l'écran barres dépliées (mur.css) : la boule du milieu est au milieu de cet écran-là, comme sur la toile. */
  const sonde = document.querySelector<HTMLElement>(".grand-mur__sonde");
  let attente = 0;

  function recaler(): void {
    const largeur = mur?.clientWidth || racine.clientWidth;
    const hauteur = sonde?.clientHeight || window.innerHeight;
    const calage = calerSurLeMur(largeur, hauteur);
    const surLesCarres = racine.dataset["vue"] === "infos";
    poserLaGrille(racine, calage, surLesCarres);
    grille?.classList.add("carres--calees");
    if (!surLesCarres || grille === null) return;
    calerLesCarres([...grille.querySelectorAll<HTMLElement>(".carre")].filter((carre) => !carre.hidden), calage);
  }

  recaler();
  window.addEventListener("resize", () => {
    if (attente !== 0) return;
    attente = requestAnimationFrame(() => {
      attente = 0;
      recaler();
    });
  });
  /* Les polices changent la hauteur des textes : on recale quand elles sont là. */
  document.fonts.ready.then(recaler).catch((erreur: unknown) => reportError(erreur));
  return { recaler };
}
