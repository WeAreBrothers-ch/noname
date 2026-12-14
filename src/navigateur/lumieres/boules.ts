/* Les images d'une boule du mur, dessinées une fois par taille d'écran : le
   fond (panneau, ombre, verre éteint), la couleur allumée de chaque teinte,
   la boule blanche, et par-dessus le rebord et les reflets des projecteurs.
   Le mur se compose ensuite en posant ces images case par case : rien n'est
   redessiné pendant qu'il tourne. */

import { BLANCHE, modeClair, panneau, TEINTES, type Teinte } from "./teintes.ts";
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

/** La boule occupe sa case moins 3 % de chaque côté : elles se touchent presque. */
function tracerBoule(ctx: CanvasRenderingContext2D, l: number, h: number, marge = 0.03): void {
  ctx.beginPath();
  ctx.ellipse(l / 2, h / 2, l * (0.5 - marge), h * (0.5 - marge), 0, 0, TOUR);
}

function dessinerFond(l: number, h: number): HTMLCanvasElement {
  const { image, ctx } = toile(l, h);
  ctx.fillStyle = panneau();
  ctx.fillRect(0, 0, l, h);
  if (modeClair()) {
    /* Sur le papier blanc : un verre éteint gris très clair, cerclé d'un fin liseré gris, comme les boules d'Anaïs. */
    tracerBoule(ctx, l, h);
    const verre = ctx.createRadialGradient(l * 0.46, h * 0.4, 0, l * 0.46, h * 0.4, l * 0.5);
    verre.addColorStop(0, oklch(0.99, 0.002, 265));
    verre.addColorStop(0.75, oklch(0.95, 0.004, 265));
    verre.addColorStop(1, oklch(0.88, 0.006, 265));
    ctx.fillStyle = verre;
    ctx.fill();
    ctx.strokeStyle = oklch(0.68, 0.01, 265);
    ctx.lineWidth = Math.max(1, l * 0.018);
    ctx.stroke();
    return image;
  }
  const ombre = ctx.createRadialGradient(l / 2, h / 2, l * 0.4, l / 2, h / 2, l * 0.56);
  ombre.addColorStop(0, oklch(0.04, 0.01, 265, 0.95));
  ombre.addColorStop(1, oklch(0.04, 0.01, 265, 0));
  ctx.fillStyle = ombre;
  ctx.fillRect(0, 0, l, h);
  tracerBoule(ctx, l, h);
  const verre = ctx.createRadialGradient(l * 0.46, h * 0.4, 0, l * 0.46, h * 0.4, l * 0.5);
  verre.addColorStop(0, oklch(0.26, 0.015, 265));
  verre.addColorStop(0.72, oklch(0.11, 0.008, 265));
  verre.addColorStop(1, oklch(0.09, 0.006, 265));
  ctx.fillStyle = verre;
  ctx.fill();
  return image;
}

/** Allumée : un dégradé presque plat, et l'ombre du bas et de la gauche. */
function dessinerCouleur(l: number, h: number, { teinte, clarte, chroma }: Teinte): HTMLCanvasElement {
  const { image, ctx } = toile(l, h);
  tracerBoule(ctx, l, h);
  ctx.save();
  ctx.clip();
  const corps = ctx.createRadialGradient(l * 0.52, h * 0.42, 0, l * 0.52, h * 0.42, l * 0.6);
  corps.addColorStop(0, oklch(clarte, chroma, teinte));
  corps.addColorStop(0.5, oklch(clarte - 0.03, chroma, teinte));
  corps.addColorStop(0.8, oklch(clarte * 0.73, chroma * 0.82, teinte));
  corps.addColorStop(1, oklch(clarte * 0.43, chroma * 0.44, teinte));
  ctx.fillStyle = corps;
  ctx.fillRect(0, 0, l, h);
  const ombre = ctx.createRadialGradient(l * 0.53, h * 0.455, l * 0.3, l * 0.53, h * 0.455, l * 0.52);
  ombre.addColorStop(0, oklch(0.1, 0.05, teinte, 0));
  ombre.addColorStop(1, oklch(0.1, 0.05, teinte, 0.75));
  ctx.fillStyle = ombre;
  ctx.fillRect(0, 0, l, h);
  ctx.restore();
  return image;
}

function reflet(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, opacite: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const degrade = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  degrade.addColorStop(0, oklch(0.99, 0, 0, opacite));
  degrade.addColorStop(0.25, oklch(0.99, 0, 0, opacite));
  degrade.addColorStop(0.55, oklch(0.99, 0, 0, opacite * 0.55));
  degrade.addColorStop(1, oklch(0.99, 0, 0, 0));
  ctx.fillStyle = degrade;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TOUR);
  ctx.fill();
  ctx.restore();
}

/** Le rebord de la douille : deux arcs clairs en haut (les navigateurs sans dégradé conique s'en passent). */
function rebord(ctx: CanvasRenderingContext2D, l: number, h: number): void {
  if (typeof ctx.createConicGradient !== "function") return;
  const degrade = ctx.createConicGradient(-Math.PI / 2, l / 2, h / 2);
  const transparent = oklch(0.9, 0.03, 85, 0);
  degrade.addColorStop(0, transparent);
  degrade.addColorStop(16 / 360, transparent);
  degrade.addColorStop(42 / 360, oklch(0.84, 0.03, 85, 0.65));
  degrade.addColorStop(74 / 360, transparent);
  degrade.addColorStop(276 / 360, transparent);
  degrade.addColorStop(314 / 360, oklch(0.92, 0.03, 85));
  degrade.addColorStop(348 / 360, transparent);
  degrade.addColorStop(1, transparent);
  ctx.strokeStyle = degrade;
  ctx.lineWidth = l * 0.016;
  tracerBoule(ctx, l, h, 0.022);
  ctx.stroke();
}

/** Le rebord, deux reflets allongés des projecteurs et deux petits éclats plus bas. */
function dessinerReflets(l: number, h: number): HTMLCanvasElement {
  const { image, ctx } = toile(l, h);
  rebord(ctx, l, h);
  reflet(ctx, l * 0.34, h * 0.246, l * 0.103, h * 0.061, 1);
  reflet(ctx, l * 0.66, h * 0.237, l * 0.122, h * 0.042, 0.98);
  reflet(ctx, l * 0.603, h * 0.547, l * 0.021, h * 0.011, 0.8);
  reflet(ctx, l * 0.716, h * 0.509, l * 0.015, h * 0.0094, 0.6);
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
 * teintes du tableau, celle qui domine, jamais un mélange. Les quatre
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
 * au lieu de la blanchir : le mur garde ses quatre couleurs. Puis les reflets.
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
