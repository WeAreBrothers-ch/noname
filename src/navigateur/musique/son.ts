/* La musique du site (demande d'Eliott du 07.12.2026) et le bouton Son, en
   haut à gauche de l'écran. Elle s'annonce par un cœur qui bat au milieu du mur ; quand elle
   part, il explose et le son part d'un coup avec lui (lumieres/coeur.ts).
   La plupart des navigateurs refusent le son avant un premier geste du
   visiteur : elle part donc au premier clic ou toucher sur la page. Ceux
   qui l'acceptent (Chrome, sur un site déjà écouté) la lancent d'eux-mêmes,
   mais seulement après quelques battements du cœur : on le voit toujours.
   Pas à la première touche du clavier : quelqu'un qui navigue avec un
   lecteur d'écran l'entendrait parler sous la musique ; il la lance avec
   le bouton. Le bouton coupe et remet la musique. Coupée, elle le reste,
   même en revenant plus tard sur le site, et le cœur ne vient pas. Avec
   l'économiseur de données du téléphone, elle attend le bouton. Pendant
   qu'elle joue, le mur danse dessus (cadence-musicale.ts). */

import { validerPiste, type Piste } from "../../commun/piste.ts";
import type { AppelMusique, Cadence } from "../lumieres/types.ts";
import { cadenceMusicale } from "./cadence-musicale.ts";
import { creerLecteur } from "./lecteur.ts";

const CLE_PREFERENCE = "no-name:musique";
const COUPEE = "coupee";
/** Le temps (ms) qu'il faut pour voir que la musique vient de partir seule : un clic plus rapide voulait la lancer, pas la couper. */
const TEMPS_DE_REACTION = 600;

/** Ce que le mur reçoit de la musique. */
export interface EcouteDuMur {
  /** La cadence de la musique quand elle joue, null quand elle s'arrête. */
  suivre(cadence: Cadence | null): void;
  /** Où en est la musique au départ, pour le cœur du mur. */
  appeler(appel: AppelMusique): void;
  /** Le temps (ms) que le cœur du mur doit encore battre avant que la musique parte d'elle-même ; 0 sans cœur. */
  attenteDuCoeur(): number;
}

/* Sans stockage (navigation privée stricte), le choix vaut pour la page ouverte seulement. */
function coupeeParLeVisiteur(): boolean {
  try {
    return localStorage.getItem(CLE_PREFERENCE) === COUPEE;
  } catch {
    return false;
  }
}

function retenirLeChoix(coupee: boolean): void {
  try {
    if (coupee) localStorage.setItem(CLE_PREFERENCE, COUPEE);
    else localStorage.removeItem(CLE_PREFERENCE);
  } catch {
    /* Voir coupeeParLeVisiteur. */
  }
}

function economiseurDeDonnees(): boolean {
  const connexion: unknown = Reflect.get(navigator, "connection");
  return typeof connexion === "object" && connexion !== null && Reflect.get(connexion, "saveData") === true;
}

async function chargerPiste(adresse: URL): Promise<Piste> {
  const reponse = await fetch(adresse);
  if (!reponse.ok) throw new Error(`Rythme de la musique illisible (réponse ${reponse.status}).`);
  return validerPiste(await reponse.json());
}

/**
 * Au premier clic ou toucher hors du bouton, une seule fois. Les gestes que
 * les navigateurs acceptent pour lancer un son : l'appui d'une souris, le
 * lever d'un doigt (pas celui qui fait défiler la page). Renvoie de quoi
 * cesser d'attendre.
 */
function auPremierGeste(bouton: HTMLElement, action: () => void): () => void {
  const geste = (evenement: PointerEvent): void => {
    if ((evenement.pointerType === "mouse") !== (evenement.type === "pointerdown")) return;
    if (evenement.target instanceof Node && bouton.contains(evenement.target)) return;
    cesser();
    action();
  };
  const cesser = (): void => {
    document.removeEventListener("pointerdown", geste, true);
    document.removeEventListener("pointerup", geste, true);
  };
  document.addEventListener("pointerdown", geste, { capture: true, passive: true });
  document.addEventListener("pointerup", geste, { capture: true, passive: true });
  return cesser;
}

/** Le titre sur l'écran verrouillé et les touches multimédia du clavier ou du casque. */
function annoncerAuSysteme(piste: Piste, basculer: (jouer: boolean) => void): void {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: piste.titre, artist: piste.artiste, album: "No Name, Chauderon 18" });
  navigator.mediaSession.setActionHandler("play", () => basculer(true));
  navigator.mediaSession.setActionHandler("pause", () => basculer(false));
}

export function initSon(mur: EcouteDuMur): void {
  const bouton = document.querySelector<HTMLButtonElement>("button.son");
  const son = bouton?.dataset["son"];
  const rythme = bouton?.dataset["rythme"];
  if (!bouton || son === undefined || rythme === undefined) return;
  const lecteur = creerLecteur(new URL(son, document.baseURI));
  let cadence: Cadence | null = null;
  let cesserDAttendre = (): void => {};
  /** Le cœur du mur bat en attendant la musique : le son partira d'un coup, avec son explosion. */
  let coeurEnAttente = false;
  /** L'instant où la musique a essayé de partir d'elle-même, sans geste. */
  let partieSeule = Number.NEGATIVE_INFINITY;

  const afficher = (joue: boolean): void => bouton.setAttribute("aria-pressed", String(joue));
  const renoncer = (): void => {
    coeurEnAttente = false;
    mur.appeler("renonce");
  };
  const abandonner = (erreur: unknown): void => {
    cesserDAttendre();
    lecteur.couper();
    bouton.hidden = true;
    renoncer();
    mur.suivre(null);
    reportError(erreur);
  };
  /** Le bouton s'allume tout de suite ; il s'éteint si le navigateur refuse. */
  const lancer = async (): Promise<boolean> => {
    afficher(true);
    const joue = await lecteur.jouer(coeurEnAttente);
    if (!joue) afficher(false);
    return joue;
  };
  const attendreUnGeste = (): void => {
    coeurEnAttente = true;
    mur.appeler("attend");
    cesserDAttendre = auPremierGeste(bouton, () => {
      lancer().then((joue) => (joue || coupeeParLeVisiteur() ? undefined : attendreUnGeste())).catch(abandonner);
    });
  };
  /** Une fois que le cœur a assez battu, la musique part d'elle-même si le navigateur le permet ; sinon, le cœur attend un geste. */
  const partirSansGeste = (): void => {
    if (!coeurEnAttente) return;
    partieSeule = performance.now();
    lecteur.jouer(true).catch(abandonner);
  };
  const basculer = (jouer: boolean): void => {
    cesserDAttendre();
    retenirLeChoix(!jouer);
    if (jouer) lancer().catch(abandonner);
    else {
      lecteur.couper();
      afficher(false);
      if (coeurEnAttente) renoncer();
    }
  };

  /* Le navigateur accepte : plus besoin de geste, et le cœur se gonfle pendant que le son se charge. */
  lecteur.surAccord(() => {
    cesserDAttendre();
    afficher(true);
    if (coeurEnAttente) mur.appeler("arrive");
  });
  lecteur.surChangement((joue) => {
    afficher(joue);
    if (joue) {
      coeurEnAttente = false;
      mur.appeler("joue");
    }
    mur.suivre(joue ? cadence : null);
  });
  lecteur.surErreur(abandonner);
  bouton.addEventListener("click", () => {
    const vientDePartir = performance.now() - partieSeule < TEMPS_DE_REACTION;
    basculer(vientDePartir || bouton.getAttribute("aria-pressed") !== "true");
  });

  /* Sans son rythme, la musique joue quand même : le mur garde sa propre cadence. */
  chargerPiste(new URL(rythme, document.baseURI))
    .then((piste) => {
      cadence = cadenceMusicale(piste, (maintenant) => lecteur.instant(maintenant));
      annoncerAuSysteme(piste, basculer);
      if (lecteur.enCours()) mur.suivre(cadence);
    })
    .catch((erreur: unknown) => reportError(erreur));

  if (coupeeParLeVisiteur() || economiseurDeDonnees()) return;
  attendreUnGeste();
  window.setTimeout(partirSansGeste, mur.attenteDuCoeur());
}
