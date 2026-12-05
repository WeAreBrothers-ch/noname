/* Le menu derrière la page : le mur, et chaque rubrique écrite une lettre
   par boule, dans les couleurs de fête du mur (demande d'Eliott du
   04.12.2026). À l'ouverture, les lettres s'allument l'une après l'autre ;
   le mot visé, à la souris ou au clavier, s'éclaire et les autres baissent.
   Les vrais liens restent dans la page, posés sur leurs boules : le
   clavier, les lecteurs d'écran et le clic passent par eux. */

import { dessinerBoules, poserBoule, type ImagesBoule } from "./boules.ts";
import { construireCoulisse, type GrilleCoulisse } from "./coulisse-grille.ts";
import { approcherEclats, eclairerFond, eclairerLettre } from "./coulisse-eclairage.ts";
import { PANNEAU } from "./teintes.ts";
import { sortieEteinte } from "./types.ts";

/** Après la fermeture, le mur continue un instant, le temps que la page le recouvre. */
const ARRET_APRES_FERMETURE = 450;
const COULEUR_LETTRE = "oklch(0.98 0.01 95)";
const POLICE_LETTRE = "800 20px Anybody";

export interface Menu {
  ouvrir(): void;
  fermer(): void;
}

const MENU_SANS_TOILE: Menu = { ouvrir() {}, fermer() {} };

/** La partie du mur découverte par la page qui glisse : 72 % de l'écran à partir de 48rem, presque tout sur téléphone. */
function largeurDecouverte(largeur: number): number {
  return window.matchMedia("(min-width: 48rem)").matches ? largeur * 0.72 : largeur - 20;
}

interface Dessin {
  readonly grille: GrilleCoulisse;
  readonly images: ImagesBoule;
}

export function preparerCoulisse(coulisse: HTMLElement): Menu {
  const liens = [...coulisse.querySelectorAll<HTMLAnchorElement>(".coulisse__lien")];
  const mots = liens.map((lien) => (lien.textContent ?? "").trim().toLocaleUpperCase("fr-CH"));
  const toile = document.createElement("canvas");
  const contexte = toile.getContext("2d");
  if (contexte === null || liens.length === 0) return MENU_SANS_TOILE;
  const ctx: CanvasRenderingContext2D = contexte;
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finesse = Math.max(1, Math.min(2, window.devicePixelRatio) * 0.75);
  const eclats = mots.map(() => 0);
  const sortie = sortieEteinte();
  let dessin: Dessin;
  let debut = 0;
  let derniere = 0;
  let ouvert = false;
  let finAnimation = 0;
  let boucle = 0;
  let vise = -1;

  function mesurer(): Dessin {
    const { clientWidth: largeur, clientHeight: hauteur } = coulisse;
    toile.width = Math.max(1, Math.round(largeur * finesse));
    toile.height = Math.max(1, Math.round(hauteur * finesse));
    const grille = construireCoulisse(largeur, hauteur, mots, largeurDecouverte(largeur));
    grille.places.forEach((place, numero) => {
      const style = liens[numero]?.style;
      if (style === undefined) return;
      style.left = `${grille.origineX + place.col * grille.cote}px`;
      style.top = `${grille.origineY + place.rang * grille.haut}px`;
      style.width = `${place.longueur * grille.cote}px`;
      style.height = `${grille.haut}px`;
    });
    return { grille, images: dessinerBoules(grille.cote * finesse, grille.haut * finesse) };
  }

  function peindre(maintenant: number): void {
    const sansMouvement = reduit.matches;
    approcherEclats(eclats, vise, derniere === 0 ? 0 : (maintenant - derniere) / 1000, sansMouvement);
    derniere = maintenant;
    const t = (maintenant - debut) / 1000;
    const { grille, images } = dessin;
    const l = grille.cote * finesse;
    const h = grille.haut * finesse;
    ctx.globalAlpha = 1;
    ctx.fillStyle = PANNEAU;
    ctx.fillRect(0, 0, toile.width, toile.height);
    ctx.font = `800 ${Math.round(h * 0.5)}px Anybody, sans-serif`;
    ctx.fontStretch = "expanded";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const boule of grille.boules) {
      const x = boule.px * finesse;
      const y = boule.py * finesse;
      const { lettre } = boule;
      if (lettre === null) {
        eclairerFond(boule.col, boule.rang, t, sansMouvement, sortie);
        poserBoule(ctx, images, x, y, l, h, sortie);
        continue;
      }
      const opacite = eclairerLettre(lettre, t, eclats, sansMouvement, sortie);
      poserBoule(ctx, images, x, y, l, h, sortie, () => {
        ctx.globalAlpha = opacite;
        ctx.fillStyle = COULEUR_LETTRE;
        ctx.fillText(lettre.caractere, x + l / 2, y + h * 0.53);
      });
    }
  }

  function planifier(): void {
    if (boucle === 0) boucle = requestAnimationFrame(image);
  }

  function image(maintenant: number): void {
    boucle = 0;
    try {
      peindre(maintenant);
    } catch (erreur) {
      reportError(erreur);
      return;
    }
    if (!reduit.matches && (ouvert || maintenant < finAnimation)) planifier();
  }

  function viser(numero: number): void {
    vise = numero;
    planifier();
  }

  try {
    dessin = mesurer();
  } catch {
    return MENU_SANS_TOILE;
  }
  toile.className = "coulisse__toile";
  toile.setAttribute("aria-hidden", "true");
  coulisse.prepend(toile);
  coulisse.classList.add("coulisse--anime");
  liens.forEach((lien, numero) => {
    lien.addEventListener("pointerenter", () => viser(numero));
    lien.addEventListener("pointerleave", () => viser(vise === numero ? -1 : vise));
    lien.addEventListener("focus", () => {
      if (lien.matches(":focus-visible")) viser(numero);
    });
    lien.addEventListener("blur", () => viser(vise === numero ? -1 : vise));
  });
  new ResizeObserver(() => {
    try {
      dessin = mesurer();
      planifier();
    } catch (erreur) {
      reportError(erreur);
    }
  }).observe(coulisse);
  /* Les lettres attendent la police du site ; si elle ne vient pas, la police de secours fait l'affaire. */
  document.fonts.load(POLICE_LETTRE).then(planifier, planifier);

  return {
    ouvrir() {
      debut = performance.now();
      derniere = 0;
      ouvert = true;
      planifier();
    },
    fermer() {
      ouvert = false;
      finAnimation = performance.now() + ARRET_APRES_FERMETURE;
    },
  };
}
