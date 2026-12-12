/* Pose le bouton NO NAME et les blocs d'infos sur les boules du mur
   (calage.ts), en escalier (demande d'Eliott du 10.12.2026, d'après
   counterarchiving.xyz : « texte libre en escalier ») : la page reçoit la
   taille d'une boule, le bord de la première colonne entière, le haut de la
   première rangée entière et la place du bouton ; chaque bloc visible
   reçoit sa largeur, son retrait (placement.ts) et ses rangées, une rangée
   de mur vide entre deux blocs. Un bloc prend autant de rangées que son
   texte en demande : rien n'est jamais coupé. Après chaque calage, les
   signes posés sur les lettres sont replacés (`apres`, melange/). Sans
   script, infos.css pose les blocs seule, sans les caler sur le mur. */

import {
  calerSurLeMur,
  colonneDesBlocs,
  colonneDuNom,
  colonnesDesBlocs,
  hauteurDuBloc,
  largeurDuBloc,
  largeurDuNom,
  margeDuBord,
  rangDesBlocs,
  rangDuNom,
  type Calage,
} from "./calage.ts";
import { retraitsEnEscalier } from "./placement.ts";

export interface Escalier {
  /** Recale tout : à chaque changement de vue, de taille d'écran ou de texte. */
  recaler(): void;
}

/** Entre deux blocs, une rangée de mur vide. */
const RANGS_ENTRE_DEUX_BLOCS = 1;

/** Un nombre entier écrit dans la page, ou la valeur par défaut s'il est illisible. */
function lireEntier(valeur: string | undefined, parDefaut: number): number {
  const nombre = Number.parseInt(valeur ?? "", 10);
  return Number.isInteger(nombre) && nombre >= 0 ? nombre : parDefaut;
}

function poserLaGrille(racine: HTMLElement, calage: Calage, surLesInfos: boolean): void {
  const mesures: Readonly<Record<string, string>> = {
    "--cote": `${calage.cote}px`,
    "--haut": `${calage.haut}px`,
    "--gauche": `${calage.gauche}px`,
    "--dessus": `${calage.dessus}px`,
    "--pistes": String(calage.colonnes),
    "--colonne-nom": String(colonneDuNom(calage)),
    "--largeur-nom": String(largeurDuNom(calage)),
    "--rang-nom": String(rangDuNom(calage, surLesInfos)),
    "--marge-du-bord": `${margeDuBord(calage)}px`,
  };
  Object.entries(mesures).forEach(([nom, valeur]) => racine.style.setProperty(nom, valeur));
}

interface Mesure {
  readonly bloc: HTMLElement;
  readonly largeur: number;
  readonly rang: number;
  readonly image: boolean;
}

/**
 * La largeur de chaque bloc, posée d'abord : la hauteur de son texte en
 * dépend. Les rangées restent celles du calage précédent : un bloc de
 * texte se pose en haut de ses rangées (bloc.css), sa hauteur ne dépend
 * donc pas d'elles ; et la page garde sa longueur pendant la mesure, sans
 * quoi le navigateur ramènerait la lecture vers le haut à chaque
 * changement de taille de l'écran (la barre d'adresse d'un téléphone).
 */
function mesurerLesLargeurs(blocs: readonly HTMLElement[], calage: Calage): Mesure[] {
  return blocs.map((bloc, ordre) => {
    const image = bloc.classList.contains("bloc--image");
    const largeur = largeurDuBloc(lireEntier(bloc.dataset["largeur"], 5), calage, image);
    bloc.style.gridColumn = `${colonneDesBlocs(calage)} / span ${largeur}`;
    return { bloc, largeur, rang: lireEntier(bloc.dataset["rang"], ordre), image };
  });
}

/**
 * Les largeurs d'abord, puis une seule lecture de la page pour les
 * hauteurs : le navigateur ne recalcule qu'une fois. Puis chaque bloc
 * reçoit sa colonne et ses rangées, sous le bouton.
 */
function calerLesBlocs(blocs: readonly HTMLElement[], calage: Calage): void {
  const mesures = mesurerLesLargeurs(blocs, calage);
  const hauteurs = mesures.map(({ bloc, image }) =>
    image ? lireEntier(bloc.dataset["hauteur"], 2) : hauteurDuBloc(1, bloc.offsetHeight, calage),
  );
  const retraits = retraitsEnEscalier(mesures, colonnesDesBlocs(calage), calage.telephone);
  let rang = rangDesBlocs(calage);
  mesures.forEach(({ bloc, largeur }, ordre) => {
    const hauteur = hauteurs[ordre] ?? 1;
    bloc.style.gridColumn = `${colonneDesBlocs(calage) + (retraits[ordre] ?? 0)} / span ${largeur}`;
    bloc.style.gridRow = `${rang} / span ${hauteur}`;
    rang += hauteur + RANGS_ENTRE_DEUX_BLOCS;
  });
}

/** `apres` : ce qui suit chaque calage, dans la même image (les signes posés sur les lettres). */
export function initEscalier(apres: () => void): Escalier | null {
  const page = document.querySelector<HTMLElement>(".infos");
  if (page === null) return null;
  const racine = document.documentElement;
  const mur = document.querySelector<HTMLElement>(".grand-mur");
  /* Haute comme l'écran barres dépliées (mur.css) : la boule du milieu est au milieu de cet écran-là, comme sur la toile. */
  const sonde = document.querySelector<HTMLElement>(".grand-mur__sonde");
  let attente = 0;

  function recaler(): void {
    const largeur = mur?.clientWidth || racine.clientWidth;
    const hauteur = sonde?.clientHeight || window.innerHeight;
    const calage = calerSurLeMur(largeur, hauteur);
    const surLesInfos = racine.dataset["vue"] === "infos";
    poserLaGrille(racine, calage, surLesInfos);
    page?.classList.add("infos--calees");
    if (surLesInfos && page !== null) calerLesBlocs([...page.querySelectorAll<HTMLElement>(".bloc")].filter((bloc) => !bloc.hidden), calage);
    apres();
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
