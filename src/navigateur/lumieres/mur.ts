/* Le grand mur de lumières, dessiné sur une toile qui remplit l'écran,
   derrière l'accueil comme derrière la page des infos. Sans toile
   (navigateur trop ancien, erreur), le mur dessiné en CSS reste, allumé en
   bleu (mur.css). Dans un onglet caché, il s'arrête. Le bouton NO NAME
   prend la teinte principale du mur, bat sur les temps de la musique et
   envoie ses rayons dans le mur (suiveurs.ts, rayons.ts). Avant la
   musique, un cœur bat autour de lui ; quand elle joue, le mur la suit
   (scene.ts, musique/son.ts). */

import { dessinerBoules, poserBoule, type ImagesBoule } from "./boules.ts";
import { bouleSousLePoint, construireGrille } from "./grille.ts";
import { creerScene } from "./scene.ts";
import { suivreLeMur, type Suiveurs } from "./suiveurs.ts";
import { panneau } from "./teintes.ts";
import { sortieEteinte, type AppelMusique, type Cadence, type GrilleMur } from "./types.ts";

/* La toile est dessinée un peu moins finement que l'écran puis agrandie :
   le léger flou d'une image vidéo. Le grain, posé par-dessus en CSS, reste net. */
const FINESSE = 0.8;

interface Dessin {
  readonly grille: GrilleMur;
  readonly images: ImagesBoule;
}

export interface MurAllume {
  /** Le mur suit la cadence de la musique, ou reprend la sienne (null). */
  suivre(cadence: Cadence | null): void;
  /** Où en est la musique au départ : le cœur du mur bat, se gonfle, explose ou s'éteint. */
  appeler(appel: AppelMusique): void;
  /** Le temps (ms) que le cœur doit encore battre avant que la musique parte d'elle-même ; 0 sans cœur. */
  attenteDuCoeur(): number;
  /** Un anneau part de ce point de l'écran (pixels CSS), comme d'un toucher. */
  envoyer(x: number, y: number): void;
}

/** Démarre le mur. Renvoie null s'il ne peut pas être dessiné : le mur en CSS reste alors. */
export function demarrerMur(mur: HTMLElement, suiveurs: Suiveurs): MurAllume | null {
  const toile = document.createElement("canvas");
  const contexte = toile.getContext("2d");
  if (contexte === null) return null;
  const ctx: CanvasRenderingContext2D = contexte;
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scene = creerScene(0, reduit.matches);
  const sortie = sortieEteinte();
  const suivi = suivreLeMur(suiveurs);
  /* Une sonde haute comme l'écran barres dépliées (mur.css) : la boule du milieu est au milieu de cet écran-là. */
  const sonde = mur.querySelector<HTMLElement>(".grand-mur__sonde");
  let dessin: Dessin;
  let boucle = 0;
  /** Après une erreur, la toile est retirée : plus rien ne la relance. */
  let abandonne = false;

  function mesurer(): Dessin {
    const largeur = mur.clientWidth;
    const hauteur = mur.clientHeight;
    toile.width = Math.max(1, Math.round(largeur * FINESSE));
    toile.height = Math.max(1, Math.round(hauteur * FINESSE));
    const centreY = sonde === null ? hauteur / 2 : Math.min(hauteur, sonde.clientHeight) / 2;
    const grille = construireGrille(largeur, hauteur, FINESSE, centreY);
    return { grille, images: dessinerBoules(grille.cote * FINESSE, grille.haut * FINESSE) };
  }

  function peindre(maintenant: number): void {
    const { grille, images } = dessin;
    scene.viser(suivi.source(grille, toile.getBoundingClientRect()));
    scene.avancer(maintenant, grille);
    ctx.globalAlpha = 1;
    ctx.fillStyle = panneau();
    ctx.fillRect(0, 0, toile.width, toile.height);
    const l = grille.cote * FINESSE;
    const h = grille.haut * FINESSE;
    for (const boule of grille.boules) {
      scene.etat(boule, maintenant, sortie, grille);
      poserBoule(ctx, images, boule.px, boule.py, l, h, sortie);
    }
    suivi.afficher(scene.teinte(maintenant), scene.pouls(maintenant), scene.battement(maintenant));
  }

  function planifier(): void {
    if (abandonne || boucle !== 0 || document.hidden || scene.immobile()) return;
    boucle = requestAnimationFrame(image);
  }

  function image(maintenant: number): void {
    boucle = 0;
    try {
      peindre(maintenant);
      planifier();
    } catch (erreur) {
      abandonner(erreur);
    }
  }

  function arreter(): void {
    if (boucle !== 0) cancelAnimationFrame(boucle);
    boucle = 0;
  }

  /** En cas d'erreur, la toile s'efface et le mur en CSS reprend sa place. */
  function abandonner(erreur: unknown): void {
    abandonne = true;
    arreter();
    toile.remove();
    mur.classList.remove("grand-mur--anime");
    reportError(erreur);
  }

  function toucher(x: number, y: number): void {
    const cadre = toile.getBoundingClientRect();
    const point = bouleSousLePoint(dessin.grille, x - cadre.left, y - cadre.top);
    const pris = scene.toucher(point.x, point.y, performance.now());
    if (pris && scene.immobile()) peindre(performance.now());
  }

  try {
    dessin = mesurer();
  } catch {
    return null;
  }
  toile.className = "grand-mur__toile";
  toile.setAttribute("aria-hidden", "true");
  mur.prepend(toile);
  mur.classList.add("grand-mur--anime");
  scene.commencer(performance.now(), dessin.grille);
  peindre(performance.now());
  planifier();

  toile.addEventListener("pointerdown", (evenement) => toucher(evenement.clientX, evenement.clientY));
  const remesurer = new ResizeObserver(() => {
    try {
      dessin = mesurer();
      peindre(performance.now());
    } catch (erreur) {
      abandonner(erreur);
    }
  });
  remesurer.observe(mur);
  /* La pastille change le mode : le panneau et le verre éteint se redessinent. */
  new MutationObserver(() => {
    try {
      dessin = mesurer();
      peindre(performance.now());
    } catch (erreur) {
      abandonner(erreur);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (sonde !== null) remesurer.observe(sonde);
  document.addEventListener("visibilitychange", () => (document.hidden ? arreter() : planifier()));
  reduit.addEventListener("change", () => {
    scene.regler(reduit.matches);
    if (reduit.matches) {
      arreter();
      peindre(performance.now());
    } else planifier();
  });
  /* Sans mouvement, le mur ne se redessine qu'à chaque changement. */
  function apresUnChangement(): void {
    try {
      if (scene.immobile() && !abandonne) peindre(performance.now());
      planifier();
    } catch (erreur) {
      abandonner(erreur);
    }
  }

  return {
    suivre(cadence) {
      scene.suivre(cadence, performance.now());
      apresUnChangement();
    },
    appeler(appel) {
      scene.appeler(appel, performance.now());
      apresUnChangement();
    },
    attenteDuCoeur: () => scene.attenteDuCoeur(performance.now()),
    envoyer(x, y) {
      if (abandonne) return;
      try {
        toucher(x, y);
      } catch (erreur) {
        abandonner(erreur);
      }
    },
  };
}
