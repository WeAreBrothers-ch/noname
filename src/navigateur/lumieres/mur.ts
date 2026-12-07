/* Le grand mur de lumières, dessiné sur une toile posée dans la tête de
   page. Sans toile (navigateur trop ancien, erreur), le mur dessiné en CSS
   reste, allumé en bleu (mur.css). Il ne tourne que quand on le voit : hors
   de l'écran ou dans un onglet caché, il s'arrête. Le nom du club, dans la
   barre, prend la teinte principale du mur et la suit. Tant que la
   musique attend le visiteur, un cœur bat au milieu du mur ; quand elle
   joue, le mur la suit (scene.ts, musique/son.ts). */

import { dessinerBoules, poserBoule, type ImagesBoule } from "./boules.ts";
import { bouleSousLePoint, construireGrille } from "./grille.ts";
import { creerScene } from "./scene.ts";
import { PANNEAU, teinteAuRang } from "./teintes.ts";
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
}

/** Démarre le mur. Renvoie null s'il ne peut pas être dessiné : le mur en CSS reste alors. */
export function demarrerMur(mur: HTMLElement, barre: HTMLElement | null): MurAllume | null {
  const toile = document.createElement("canvas");
  const contexte = toile.getContext("2d");
  if (contexte === null) return null;
  const ctx: CanvasRenderingContext2D = contexte;
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scene = creerScene(0, reduit.matches);
  const sortie = sortieEteinte();
  let dessin: Dessin;
  let visible = true;
  let boucle = 0;
  let classeAffichee = "";
  /** Après une erreur, la toile est retirée : plus rien ne la relance. */
  let abandonne = false;

  function mesurer(): Dessin {
    const largeur = mur.clientWidth;
    const hauteur = mur.clientHeight;
    toile.width = Math.max(1, Math.round(largeur * FINESSE));
    toile.height = Math.max(1, Math.round(hauteur * FINESSE));
    const grille = construireGrille(largeur, hauteur, FINESSE);
    return { grille, images: dessinerBoules(grille.cote * FINESSE, grille.haut * FINESSE) };
  }

  function suivreTeinte(maintenant: number): void {
    const classe = `teinte-${teinteAuRang(scene.teinte(maintenant)).classe}`;
    if (barre === null || classe === classeAffichee) return;
    barre.classList.remove(...[...barre.classList].filter((nom) => /^teinte-\d$/.test(nom)));
    barre.classList.add(classe);
    classeAffichee = classe;
  }

  function peindre(maintenant: number): void {
    const { grille, images } = dessin;
    scene.avancer(maintenant, grille);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PANNEAU;
    ctx.fillRect(0, 0, toile.width, toile.height);
    const l = grille.cote * FINESSE;
    const h = grille.haut * FINESSE;
    for (const boule of grille.boules) {
      scene.etat(boule, maintenant, sortie, grille);
      poserBoule(ctx, images, boule.px, boule.py, l, h, sortie);
    }
    suivreTeinte(maintenant);
  }

  function planifier(): void {
    if (abandonne || boucle !== 0 || !visible || document.hidden || scene.immobile()) return;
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

  function toucher(evenement: PointerEvent): void {
    const cadre = toile.getBoundingClientRect();
    const point = bouleSousLePoint(dessin.grille, evenement.clientX - cadre.left, evenement.clientY - cadre.top);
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

  toile.addEventListener("pointerdown", toucher);
  new ResizeObserver(() => {
    try {
      dessin = mesurer();
      peindre(performance.now());
    } catch (erreur) {
      abandonner(erreur);
    }
  }).observe(mur);
  new IntersectionObserver(([entree]) => {
    visible = entree?.isIntersecting ?? true;
    if (visible) planifier();
    else arreter();
  }).observe(toile);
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
  };
}
