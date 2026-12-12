/* La place de chaque lettre d'un bloc d'infos, pour que les signes s'y
   posent (navigateur/melange/). On mesure le vrai texte, sans jamais le
   toucher : les liens, la sélection et les lecteurs d'écran restent
   intacts. La place se compte depuis le coin du bloc : les signes y sont
   posés, ils suivent donc le texte quand la page défile. Le texte réservé
   aux lecteurs d'écran et les signes déjà posés sont laissés de côté. Une
   lettre d'un lien est marquée : aucune trace ne s'y pose. */

import type { LettreATirer } from "./tirage.ts";

export interface Lettre extends LettreATirer {
  /** Le centre de la lettre, en pixels CSS depuis le coin haut gauche du bloc. */
  readonly x: number;
  readonly y: number;
  /** La taille du texte, en pixels CSS. */
  readonly taille: number;
}

const TAILLE_PAR_DEFAUT = 16;

function aLaisser(noeud: Text): boolean {
  const parent = noeud.parentElement;
  return parent === null || parent.closest(".visuellement-cache, .signes") !== null;
}

/** Les nœuds de texte du bloc, dans l'ordre de lecture. */
function textesDuBloc(bloc: HTMLElement): Text[] {
  const textes: Text[] = [];
  const parcours = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT);
  for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
    if (noeud instanceof Text && noeud.data.trim() !== "" && !aLaisser(noeud)) textes.push(noeud);
  }
  return textes;
}

function tailleDuTexte(parent: HTMLElement): number {
  return Number.parseFloat(getComputedStyle(parent).fontSize) || TAILLE_PAR_DEFAUT;
}

/** Les lettres d'un nœud de texte, comptées depuis le coin (`gauche`, `haut`) du bloc. */
function lettresDuTexte(noeud: Text, gauche: number, haut: number, plage: Range): Lettre[] {
  const parent = noeud.parentElement;
  if (parent === null) return [];
  const taille = tailleDuTexte(parent);
  const gardable = parent.closest("a") === null;
  const lettres: Lettre[] = [];
  for (let rang = 0; rang < noeud.data.length; rang += 1) {
    const caractere = noeud.data.charAt(rang);
    if (/\s/.test(caractere)) continue;
    plage.setStart(noeud, rang);
    plage.setEnd(noeud, rang + 1);
    const cadre = plage.getBoundingClientRect();
    if (cadre.width === 0) continue;
    lettres.push({ caractere, gardable, taille, x: cadre.left + cadre.width / 2 - gauche, y: cadre.top + cadre.height / 2 - haut });
  }
  return lettres;
}

/** Toutes les lettres visibles d'un bloc, dans l'ordre de lecture ; aucune s'il est caché. */
export function mesurerLesLettres(bloc: HTMLElement): Lettre[] {
  const cadre = bloc.getBoundingClientRect();
  if (cadre.width === 0) return [];
  const plage = document.createRange();
  const gauche = cadre.left + bloc.clientLeft;
  const haut = cadre.top + bloc.clientTop;
  return textesDuBloc(bloc).flatMap((noeud) => lettresDuTexte(noeud, gauche, haut, plage));
}
