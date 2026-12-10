/* Le lecteur de la musique : un seul élément audio pour toute la visite. Le
   site tient sur une seule page : passer de l'accueil aux infos et revenir
   ne l'interrompt jamais. Il boucle, monte en fondu quand il part, et
   retient l'endroit du morceau le temps de la visite : une page rechargée
   reprend là où elle en était. Le fichier ne se charge qu'au départ de la
   musique. */

import { creerHorloge } from "./horloge.ts";

const VOLUME = 0.85;
const DUREE_FONDU_MS = 1500;
const PAS_FONDU_MS = 50;
const CLE_POSITION = "no-name:musique:position";

export interface Lecteur {
  /**
   * Lance la musique, en fondu, ou d'un coup (« franc ») quand le cœur du mur
   * explose avec elle. Faux si le navigateur attend un geste du visiteur ;
   * une erreur si le son ne peut pas être lu.
   */
  jouer(franc?: boolean): Promise<boolean>;
  couper(): void;
  /** Vrai quand la musique avance vraiment : ni arrêtée, ni en attente du réseau. */
  enCours(): boolean;
  /** L'instant de lecture lissé, en secondes, pour le mur (horloge.ts). */
  instant(maintenant: number): number;
  /** Appelé à chaque départ ou arrêt de la musique, quelle qu'en soit la cause : le bouton, le système, un appel téléphonique. */
  surChangement(rappel: (joue: boolean) => void): void;
  /** Appelé dès que le navigateur accepte de lancer la musique, avant que le son arrive (le fichier se charge). */
  surAccord(rappel: () => void): void;
  /** Appelé si le fichier son ne peut pas être lu. */
  surErreur(rappel: (erreur: Error) => void): void;
}

/* Sans stockage (navigation privée stricte, stockage refusé), la page
   rechargée reprend simplement au début du morceau. */
function positionRetenue(): number {
  try {
    const position = Number(sessionStorage.getItem(CLE_POSITION) ?? "0");
    return Number.isFinite(position) && position > 0 ? position : 0;
  } catch {
    return 0;
  }
}

function retenirPosition(audio: HTMLAudioElement): void {
  try {
    sessionStorage.setItem(CLE_POSITION, audio.currentTime.toFixed(2));
  } catch {
    /* Stockage refusé : voir positionRetenue. */
  }
}

function erreurDeLecture(audio: HTMLAudioElement): Error {
  const code = audio.error?.code ?? 0;
  return new Error(`Le son ne peut pas être lu (code ${code}${audio.error?.message ? ` : ${audio.error.message}` : ""}).`);
}

export function creerLecteur(adresse: URL): Lecteur {
  const audio = new Audio();
  const reprise = positionRetenue();
  const horloge = creerHorloge();
  let attenteReseau = false;
  let fondu = 0;
  audio.preload = "none";
  audio.loop = true;
  /* « #t= » : le navigateur commence la lecture à cet instant du morceau. */
  audio.src = reprise > 0 ? `${adresse.href}#t=${reprise.toFixed(2)}` : adresse.href;
  audio.addEventListener("waiting", () => (attenteReseau = true));
  audio.addEventListener("playing", () => (attenteReseau = false));
  addEventListener("pagehide", () => retenirPosition(audio));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) retenirPosition(audio);
  });

  /* Le volume monte par petits pas réguliers : une minuterie continue dans un
     onglet caché, où l'image suivante ne viendrait pas. Sur iPhone, le volume
     est celui du téléphone : le fondu n'y change rien. */
  function monterEnFondu(): void {
    clearInterval(fondu);
    const depart = performance.now();
    audio.volume = 0;
    fondu = window.setInterval(() => {
      const avancee = Math.min(1, (performance.now() - depart) / DUREE_FONDU_MS);
      audio.volume = VOLUME * avancee;
      if (avancee >= 1) clearInterval(fondu);
    }, PAS_FONDU_MS);
  }

  const enCours = (): boolean => !audio.paused && !attenteReseau;

  return {
    async jouer(franc = false) {
      if (franc) {
        clearInterval(fondu);
        audio.volume = VOLUME;
      } else monterEnFondu();
      try {
        await audio.play();
        return true;
      } catch (erreur) {
        clearInterval(fondu);
        /* Refusé avant un geste, ou interrompu parce qu'on a coupé entre-temps : rien d'anormal. */
        if (erreur instanceof DOMException && (erreur.name === "NotAllowedError" || erreur.name === "AbortError")) return false;
        throw audio.error !== null ? erreurDeLecture(audio) : erreur;
      }
    },
    couper() {
      clearInterval(fondu);
      audio.pause();
    },
    enCours,
    instant: (maintenant) => horloge.lire(audio.currentTime, maintenant, enCours()),
    surChangement(rappel) {
      audio.addEventListener("playing", () => rappel(true));
      audio.addEventListener("pause", () => rappel(false));
    },
    surAccord(rappel) {
      audio.addEventListener("play", rappel);
    },
    surErreur(rappel) {
      audio.addEventListener("error", () => rappel(erreurDeLecture(audio)));
    },
  };
}
