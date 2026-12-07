/* La musique du site et son rythme, tels que `npm run musique` les écrit
   dans musique/piste.json : le fichier son, l'instant de chaque battement,
   le battement qui ouvre la première phrase de seize temps, et pour chaque
   battement l'énergie de la musique, la force de la grosse caisse et celle
   des claps.
   La construction refuse un fichier abîmé ; le navigateur, lui, joue alors
   la musique sans faire danser le mur. */

export interface Piste {
  readonly titre: string;
  readonly artiste: string;
  /** Le nom du fichier son, rangé à côté de piste.json. */
  readonly fichier: string;
  /** Durée du morceau, en secondes. */
  readonly duree: number;
  /** L'instant de chaque battement, en secondes, dans l'ordre. */
  readonly battements: readonly number[];
  /** Le rang du premier battement qui ouvre une phrase de seize temps (0 à 15). */
  readonly phrase: number;
  /** L'énergie de la musique à chaque battement, de 0 (le passage le plus calme) à 1 (le plus fort). */
  readonly energie: readonly number[];
  /** La force de la grosse caisse à chaque battement, de 0 à 1. */
  readonly frappe: readonly number[];
  /** La force des claps et de la caisse claire à chaque battement, de 0 à 1. */
  readonly claque: readonly number[];
}

export const VERSION_PISTE = 2;
export const DUREE_PHRASE = 16;
/** Le rythme, dans le dossier musique/ du projet comme dans le site construit. */
export const FICHIER_RYTHME = "piste.json";

/* Un nom simple, sans dossier : il est collé tel quel à l'adresse de piste.json. */
const NOM_DE_FICHIER = /^[a-z0-9-]+\.(?:m4a|mp3)$/;
const BATTEMENTS_MIN = 32;
const BATTEMENTS_MAX = 20_000;
const DUREE_MAX = 3600;

function objet(valeur: unknown, nom: string): Record<string, unknown> {
  if (typeof valeur !== "object" || valeur === null || Array.isArray(valeur)) throw new Error(`${nom} doit être un objet.`);
  return valeur as Record<string, unknown>;
}

function texte(valeur: unknown, nom: string): string {
  if (typeof valeur !== "string" || valeur.trim() === "" || valeur.length > 200) throw new Error(`${nom} doit être un texte de 1 à 200 signes.`);
  return valeur.trim();
}

function nombre(valeur: unknown, nom: string, min: number, max: number): number {
  if (typeof valeur !== "number" || !Number.isFinite(valeur) || valeur < min || valeur > max) throw new Error(`${nom} doit être un nombre entre ${min} et ${max}.`);
  return valeur;
}

function serie(valeur: unknown, nom: string, longueur: number, min: number, max: number): number[] {
  if (!Array.isArray(valeur) || valeur.length !== longueur) throw new Error(`${nom} doit compter ${longueur} valeurs.`);
  return valeur.map((v: unknown, rang) => nombre(v, `${nom}[${rang}]`, min, max));
}

function battementsCroissants(valeur: unknown, duree: number): number[] {
  if (!Array.isArray(valeur) || valeur.length < BATTEMENTS_MIN || valeur.length > BATTEMENTS_MAX) {
    throw new Error(`battements doit compter de ${BATTEMENTS_MIN} à ${BATTEMENTS_MAX} instants.`);
  }
  const instants = serie(valeur, "battements", valeur.length, 0, duree + 1);
  instants.forEach((instant, rang) => {
    if (rang > 0 && instant <= (instants[rang - 1] ?? 0)) throw new Error(`battements[${rang}] doit venir après le battement précédent.`);
  });
  return instants;
}

/** Vérifie une piste lue dans un fichier JSON. Lève une erreur qui dit ce qui ne va pas. */
export function validerPiste(brut: unknown): Piste {
  const donnees = objet(brut, "La piste");
  if (donnees["version"] !== VERSION_PISTE) throw new Error(`version doit valoir ${VERSION_PISTE} : relancer npm run musique.`);
  const fichier = texte(donnees["fichier"], "fichier");
  if (!NOM_DE_FICHIER.test(fichier)) throw new Error("fichier doit être un nom simple en .m4a ou .mp3, sans dossier.");
  const duree = nombre(donnees["duree"], "duree", 1, DUREE_MAX);
  const battements = battementsCroissants(donnees["battements"], duree);
  return {
    titre: texte(donnees["titre"], "titre"),
    artiste: texte(donnees["artiste"], "artiste"),
    fichier,
    duree,
    battements,
    phrase: Math.round(nombre(donnees["phrase"], "phrase", 0, DUREE_PHRASE - 1)),
    energie: serie(donnees["energie"], "energie", battements.length, 0, 1),
    frappe: serie(donnees["frappe"], "frappe", battements.length, 0, 1),
    claque: serie(donnees["claque"], "claque", battements.length, 0, 1),
  };
}
