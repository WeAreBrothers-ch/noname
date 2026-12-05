/* Les contrôles de base : chaque fonction reçoit une valeur inconnue et le
   chemin où elle se trouve, et rend une valeur typée ou arrête la construction
   avec un message qui dit où chercher. */

import { estDateLocale, estHeure } from "../../commun/dates.ts";
import type { JourSemaine, Rang } from "../../commun/types.ts";

export class DonneeInvalide extends Error {
  constructor(chemin: string, attendu: string) {
    super(`Donnée invalide à « ${chemin} » : ${attendu}.`);
    this.name = "DonneeInvalide";
  }
}

export type Objet = Readonly<Record<string, unknown>>;

function estVide(valeur: unknown): boolean {
  return valeur === null || valeur === undefined || valeur === "";
}

export function objet(valeur: unknown, chemin: string): Objet {
  if (typeof valeur !== "object" || valeur === null || Array.isArray(valeur)) throw new DonneeInvalide(chemin, "un objet est attendu");
  return valeur as Objet;
}

export function liste(valeur: unknown, chemin: string): readonly unknown[] {
  if (valeur === null || valeur === undefined) return [];
  if (!Array.isArray(valeur)) throw new DonneeInvalide(chemin, "une liste est attendue");
  return valeur;
}

export function texte(valeur: unknown, chemin: string): string {
  if (typeof valeur !== "string" || valeur.trim() === "") throw new DonneeInvalide(chemin, "un texte non vide est attendu");
  return valeur.trim();
}

export function texteFacultatif(valeur: unknown, chemin: string): string | undefined {
  return estVide(valeur) ? undefined : texte(valeur, chemin);
}

export function nombre(valeur: unknown, chemin: string): number {
  if (typeof valeur !== "number" || !Number.isFinite(valeur) || valeur < 0) throw new DonneeInvalide(chemin, "un nombre positif est attendu");
  return valeur;
}

export function booleen(valeur: unknown): boolean {
  return valeur === true;
}

export function date(valeur: unknown, chemin: string): string {
  const brut = texte(valeur, chemin);
  if (!estDateLocale(brut)) throw new DonneeInvalide(chemin, "une date AAAA-MM-JJ est attendue");
  return brut;
}

export function heure(valeur: unknown, chemin: string): string {
  const brut = texte(valeur, chemin);
  if (!estHeure(brut)) throw new DonneeInvalide(chemin, "une heure HH:MM est attendue");
  return brut;
}

export function heureFacultative(valeur: unknown, chemin: string): string | undefined {
  return estVide(valeur) ? undefined : heure(valeur, chemin);
}

/** Une adresse web en http(s) : jamais `javascript:` ni `data:` dans un lien. */
export function lienFacultatif(valeur: unknown, chemin: string): string | undefined {
  const brut = texteFacultatif(valeur, chemin);
  if (brut === undefined) return undefined;
  let url: URL;
  try {
    url = new URL(brut);
  } catch {
    throw new DonneeInvalide(chemin, "une adresse web complète est attendue (https://…)");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new DonneeInvalide(chemin, "une adresse web en http(s) est attendue");
  return url.href;
}

/** Une image : en https (Sanity) ou un chemin du site (« affiches/2026-12-03.jpg »). */
export function adresseImage(valeur: unknown, chemin: string): string {
  const brut = texte(valeur, chemin);
  if (/^[\w-]+(\/[\w.-]+)*\.(jpe?g|png|webp|avif)$/i.test(brut) && !brut.includes("..")) return brut;
  const lien = lienFacultatif(brut, chemin);
  if (lien === undefined || !lien.startsWith("https:")) throw new DonneeInvalide(chemin, "une image en https:// ou un chemin d'image du site est attendu");
  return lien;
}

export function email(valeur: unknown, chemin: string): string {
  const brut = texte(valeur, chemin);
  if (!/^[^\s@<>"'()]+@[^\s@<>"'()]+\.[a-z]{2,}$/i.test(brut)) throw new DonneeInvalide(chemin, "une adresse e-mail est attendue");
  return brut;
}

export function compteInstagram(valeur: unknown, chemin: string): string {
  const brut = texte(valeur, chemin).replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(brut)) throw new DonneeInvalide(chemin, "un nom de compte Instagram est attendu (lettres, chiffres, points, tirets bas)");
  return brut;
}

export function numeroTelephone(valeur: unknown, chemin: string): string {
  const brut = texte(valeur, chemin);
  if (!/^\+?[\d\s.]{9,20}$/.test(brut)) throw new DonneeInvalide(chemin, "un numéro de téléphone est attendu (chiffres et espaces)");
  return brut;
}

export function jour(valeur: unknown, chemin: string): JourSemaine {
  const brut = typeof valeur === "string" ? Number(valeur) : valeur;
  if (typeof brut !== "number" || !Number.isInteger(brut) || brut < 1 || brut > 7) throw new DonneeInvalide(chemin, "un jour de 1 (lundi) à 7 (dimanche) est attendu");
  return brut as JourSemaine;
}

export function rang(valeur: unknown, chemin: string): Rang {
  if (valeur === "dernier") return "dernier";
  const brut = typeof valeur === "string" ? Number(valeur) : valeur;
  if (brut === 1 || brut === 2 || brut === 3 || brut === 4) return brut;
  throw new DonneeInvalide(chemin, "un rang 1, 2, 3, 4 ou « dernier » est attendu");
}

/** Ajoute une propriété seulement si elle a une valeur (types exacts). */
export function avec<T extends object, K extends string, V>(base: T, cle: K, valeur: V | undefined): T & Partial<Record<K, V>> {
  return valeur === undefined ? base : { ...base, [cle]: valeur };
}
