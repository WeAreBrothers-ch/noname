/* Les signes de la page des infos. Le 10.12.2026, Eliott demande, d'après
   counterarchiving.xyz : « il faut que tu fasses un mélange quand on
   clique sur le bouton noname », choix « brouillé puis net » ; le
   11.12.2026 : « que certains caractères restent et qu'aussi quand on les
   survole, il y a tous les caractères qui apparaissent. Et puis aussi les
   caractères y changent tout seuls ».

   Chaque bloc de texte reçoit ses signes (tirage.ts), posés sur ses
   lettres (lettres.ts, signes.ts), à nouveau après chaque calage de la
   page. Les traces restent ; au clic sur NO NAME, tous les signes
   paraissent puis s'effacent un par un ; au survol d'un bloc (souris) ou
   au toucher (téléphone), tous ceux du bloc paraissent (signes.css) ; à
   chaque temps du mur, un tiers des traces change. Quand le système
   demande de réduire les animations, pas de mélange et rien ne change
   tout seul ; les traces et le survol restent. Le bouton NO NAME reste
   net. */

import { mesurerLesLettres } from "./lettres.ts";
import { ecrireLeSigne, poserLesSignes, retirerLesSignes } from "./signes.ts";
import { aChanger, DUREE_DU_MELANGE, refrapper, tirerLesFrappes, type Frappe } from "./tirage.ts";

export interface Melange {
  /** Pose ou replace les signes sur les blocs de la page des infos : après chaque calage. */
  placer(): void;
  /** Le mélange du clic : tous les signes d'un coup, puis ils s'effacent un par un ; les traces restent. */
  jouer(): void;
  /** Retire le mélange en cours et les signes montrés au toucher. */
  arreter(): void;
  /** Un nouveau temps du mur : un tiers des traces change de signe et de teinte. */
  temps(): void;
}

interface SignesDuBloc {
  /** Les lettres pour lesquelles les frappes ont été tirées : si le texte change, on tire à nouveau. */
  readonly empreinte: string;
  readonly frappes: Frappe[];
  signes: (HTMLSpanElement | undefined)[];
}

const TOUT_MONTRER = "infos--melange";
const EFFACER = "infos--efface";
const TOUCHE = "bloc--touche";

function proteger(tache: () => void): void {
  try {
    tache();
  } catch (erreur) {
    /* Sans signes, les infos restent là, nettes. */
    reportError(erreur);
  }
}

export function initMelange(page: HTMLElement): Melange {
  const sansMouvement = window.matchMedia("(prefers-reduced-motion: reduce)");
  const auDoigt = window.matchMedia("(hover: none)");
  const parBloc = new Map<HTMLElement, SignesDuBloc>();
  let attente = 0;
  let fin = 0;

  const surLesInfos = (): boolean => document.documentElement.dataset["vue"] === "infos";

  function placerLeBloc(bloc: HTMLElement): void {
    if (bloc.hidden) {
      retirerLesSignes(bloc);
      parBloc.delete(bloc);
      return;
    }
    const lettres = mesurerLesLettres(bloc);
    const empreinte = lettres.map(({ caractere }) => caractere).join("");
    let etat = parBloc.get(bloc);
    if (etat === undefined || etat.empreinte !== empreinte) {
      etat = { empreinte, frappes: tirerLesFrappes(lettres, Math.random), signes: [] };
      parBloc.set(bloc, etat);
    }
    etat.signes = poserLesSignes(bloc, lettres, etat.frappes);
  }

  function changerLesTraces(etat: SignesDuBloc): void {
    const traces = etat.frappes.flatMap((frappe, rang) => (frappe.reste ? [rang] : []));
    for (const choisie of aChanger(traces.length, Math.random)) {
      const rang = traces[choisie];
      const frappe = rang === undefined ? undefined : etat.frappes[rang];
      if (rang === undefined || frappe === undefined) continue;
      const nouvelle = refrapper(frappe, Math.random);
      etat.frappes[rang] = nouvelle;
      const signe = etat.signes[rang];
      if (signe !== undefined) ecrireLeSigne(signe, nouvelle);
    }
  }

  function arreter(): void {
    cancelAnimationFrame(attente);
    window.clearTimeout(fin);
    attente = 0;
    fin = 0;
    page.classList.remove(TOUT_MONTRER, EFFACER);
    page.querySelectorAll(`.${TOUCHE}`).forEach((bloc) => bloc.classList.remove(TOUCHE));
  }

  /** Deux images après le clic, la page des infos s'est montrée brouillée : chaque signe part à son instant. */
  function effacer(): void {
    attente = 0;
    page.classList.replace(TOUT_MONTRER, EFFACER);
    fin = window.setTimeout(() => page.classList.remove(EFFACER), DUREE_DU_MELANGE);
  }

  /** Au doigt, toucher un bloc (hors d'un lien) montre tous ses signes ; toucher ailleurs les retire. */
  function toucher(evenement: MouseEvent): void {
    if (!auDoigt.matches || !surLesInfos() || !(evenement.target instanceof Element)) return;
    if (evenement.target.closest("a") !== null) return;
    const bloc = evenement.target.closest<HTMLElement>(".bloc:not(.bloc--image)");
    page.querySelectorAll(`.${TOUCHE}`).forEach((autre) => {
      if (autre !== bloc) autre.classList.remove(TOUCHE);
    });
    bloc?.classList.toggle(TOUCHE);
  }

  page.addEventListener("click", (evenement) => proteger(() => toucher(evenement)));

  return {
    placer() {
      if (!surLesInfos()) return;
      proteger(() => page.querySelectorAll<HTMLElement>(".bloc:not(.bloc--image)").forEach(placerLeBloc));
    },
    jouer() {
      arreter();
      if (sansMouvement.matches) return;
      page.classList.add(TOUT_MONTRER);
      attente = requestAnimationFrame(() => {
        attente = requestAnimationFrame(effacer);
      });
    },
    arreter,
    temps() {
      if (sansMouvement.matches || !surLesInfos()) return;
      proteger(() => parBloc.forEach(changerLesTraces));
    },
  };
}
