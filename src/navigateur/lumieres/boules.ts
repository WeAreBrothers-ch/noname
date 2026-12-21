/* Les images d'une boule du mur, dessinées une fois par taille d'écran : le
   fond (panneau, verre éteint), la couleur allumée de chaque teinte,
   la boule blanche, et par-dessus le rebord et le petit reflet.
   Le mur se compose ensuite en posant ces images case par case : rien n'est
   redessiné pendant qu'il tourne. */

import { BLANCHE, PANNEAU, TEINTES, type Teinte } from "./teintes.ts";
import type { Sortie } from "./types.ts";

const TOUR = Math.PI * 2;

export interface ImagesBoule {
  readonly fond: HTMLCanvasElement;
  readonly couleurs: readonly HTMLCanvasElement[];
  readonly blanche: HTMLCanvasElement;
  readonly reflets: HTMLCanvasElement;
}

function oklch(clarte: number, chroma: number, teinte: number, opacite = 1): string {
  return `oklch(${clarte.toFixed(3)} ${chroma.toFixed(3)} ${teinte} / ${opacite})`;
}

function toile(largeur: number, hauteur: number): { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const image = document.createElement("canvas");
  image.width = Math.max(1, Math.ceil(largeur));
  image.height = Math.max(1, Math.ceil(hauteur));
  const ctx = image.getContext("2d");
  if (ctx === null) throw new Error("Ce navigateur ne dessine pas sur une toile.");
  return { image, ctx };
}

/* Les boules sont parfaitement rondes, et dessinées comme celles de
   l'enseigne +21 (construction/gabarits/enseigne.ts), en grand : un verre
   doux, un rebord clair à peine marqué en haut et un petit reflet discret.
   Plus de lumière des projecteurs posée sur elles : ni l'ombre noire de
   l'alvéole autour, ni l'ombre ajoutée en bas à gauche des boules allumées,
   ni les deux arcs clairs du rebord (demande d'Anaïs du 21.12.2026). La
   case reste un peu plus large que haute (grille.ts) : la boule est un
   cercle au milieu, du diamètre de la hauteur, moins 3 % de chaque côté. */

/** Le rayon d'une boule dans sa case : 0,47 de la hauteur, comme le rayon 44 d'une case de 100 × 94 de l'enseigne. */
function rayonDeLaBoule(l: number, h: number): number {
  return Math.min(l, h) * 0.47;
}

function tracerBoule(ctx: CanvasRenderingContext2D, l: number, h: number): void {
  ctx.beginPath();
  ctx.arc(l / 2, h / 2, rayonDeLaBoule(l, h), 0, TOUR);
}

/** Le dégradé radial du verre, placé comme dans l'enseigne : en fractions du carré qui contient la boule. */
function degradeDuVerre(ctx: CanvasRenderingContext2D, l: number, h: number, cx: number, cy: number, r: number): CanvasGradient {
  const rayon = rayonDeLaBoule(l, h);
  const x = l / 2 - rayon + cx * 2 * rayon;
  const y = h / 2 - rayon + cy * 2 * rayon;
  return ctx.createRadialGradient(x, y, 0, x, y, r * 2 * rayon);
}

/** Éteinte : le panneau, et le verre sombre de l'enseigne (#23262c, #121418, #0e1013). */
function dessinerFond(l: number, h: number): HTMLCanvasElement {
  const { image, ctx } = toile(l, h);
  ctx.fillStyle = PANNEAU;
  ctx.fillRect(0, 0, l, h);
  tracerBoule(ctx, l, h);
  const verre = degradeDuVerre(ctx, l, h, 0.46, 0.4, 0.55);
  verre.addColorStop(0, "#23262c");
  verre.addColorStop(0.72, "#121418");
  verre.addColorStop(1, "#0e1013");
  ctx.fillStyle = verre;
  ctx.fill();
  return image;
}

/** Allumée : la couleur pleine au cœur, un peu plus sombre au flanc (82 %) et au bord (56 %), comme le rose de l'enseigne (pratique.css). */
function dessinerCouleur(l: number, h: number, { teinte, clarte, chroma }: Teinte): HTMLCanvasElement {
  const { image, ctx } = toile(l, h);
  tracerBoule(ctx, l, h);
  const corps = degradeDuVerre(ctx, l, h, 0.52, 0.42, 0.6);
  corps.addColorStop(0, oklch(clarte, chroma, teinte));
  corps.addColorStop(0.5, oklch(clarte, chroma, teinte));
  corps.addColorStop(0.8, oklch(clarte * 0.82, chroma * 0.82, teinte));
  corps.addColorStop(1, oklch(clarte * 0.56, chroma * 0.56, teinte));
  ctx.fillStyle = corps;
  ctx.fill();
  return image;
}

/** Le rebord de l'enseigne : un trait clair en haut de la boule, qui s'efface avant le tiers. */
function rebord(ctx: CanvasRenderingContext2D, l: number, h: number): void {
  const rayon = rayonDeLaBoule(l, h);
  const haut = h / 2 - rayon;
  const degrade = ctx.createLinearGradient(0, haut, 0, haut + 2 * rayon);
  degrade.addColorStop(0, oklch(0.93, 0.015, 80, 0.45));
  degrade.addColorStop(0.3, oklch(0.93, 0.015, 80, 0));
  ctx.strokeStyle = degrade;
  ctx.lineWidth = rayon * 2 * 0.016;
  tracerBoule(ctx, l, h);
  ctx.stroke();
}

/** Le petit reflet de l'enseigne, en haut à droite, penché de 36°. */
function reflet(ctx: CanvasRenderingContext2D, l: number, h: number): void {
  const rayon = rayonDeLaBoule(l, h);
  /* Dans l'enseigne : centre (66, 25), demi-axes 16 et 8,8, pour une boule de rayon 44 centrée en (50, 47). */
  const echelle = rayon / 44;
  ctx.save();
  ctx.translate(l / 2 + 16 * echelle, h / 2 - 22 * echelle);
  ctx.rotate((36 * Math.PI) / 180);
  ctx.scale(1, 8.8 / 16);
  const r = 16 * echelle;
  const degrade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  degrade.addColorStop(0, oklch(0.99, 0, 0, 0.38));
  degrade.addColorStop(0.5, oklch(0.99, 0, 0, 0.16));
  degrade.addColorStop(1, oklch(0.99, 0, 0, 0));
  ctx.fillStyle = degrade;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TOUR);
  ctx.fill();
  ctx.restore();
}

/** Le rebord et le petit reflet, posés sur chaque boule. */
function dessinerReflets(l: number, h: number): HTMLCanvasElement {
  const { image, ctx } = toile(l, h);
  rebord(ctx, l, h);
  reflet(ctx, l, h);
  return image;
}

/** Toutes les images d'une boule pour une case de l × h pixels de toile. */
export function dessinerBoules(l: number, h: number): ImagesBoule {
  return {
    fond: dessinerFond(l, h),
    couleurs: TEINTES.map((teinte) => dessinerCouleur(l, h, teinte)),
    blanche: dessinerCouleur(l, h, BLANCHE),
    reflets: dessinerReflets(l, h),
  };
}

function poser(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement | undefined, opacite: number, px: number, py: number, l: number, h: number): void {
  if (image === undefined || opacite <= 0.01) return;
  ctx.globalAlpha = Math.min(1, opacite);
  ctx.drawImage(image, px, py, l, h);
}

/**
 * La couleur d'une boule et sa force, à un instant : une seule des deux
 * teintes du tableau, celle qui domine, jamais un mélange. Les trois
 * teintes ont presque la même clarté (teintes.ts) : passer de l'une à
 * l'autre ne fait pas sursauter la lumière.
 */
export function couleurDeLaBoule(sortie: Sortie): { readonly rang: number; readonly opacite: number } {
  return {
    rang: sortie.melange >= 0.5 ? sortie.b : sortie.a,
    opacite: Math.min(1, Math.max(sortie.niveau, sortie.blanc)),
  };
}

/**
 * Une case : le fond, puis une seule couleur à la fois (demande d'Anaïs du
 * 14.12.2026) : celle des deux teintes qui domine, jamais un mélange. Les
 * éclats blancs des tableaux allument la boule plus fort dans sa couleur,
 * au lieu de la blanchir : le mur garde ses trois couleurs. Puis les reflets.
 */
export function poserBoule(
  ctx: CanvasRenderingContext2D, images: ImagesBoule, px: number, py: number, l: number, h: number,
  sortie: Sortie,
): void {
  ctx.globalAlpha = 1;
  ctx.drawImage(images.fond, px, py, l, h);
  const { rang, opacite } = couleurDeLaBoule(sortie);
  poser(ctx, images.couleurs[rang], opacite, px, py, l, h);
  ctx.globalAlpha = 1;
  ctx.drawImage(images.reflets, px, py, l, h);
}
