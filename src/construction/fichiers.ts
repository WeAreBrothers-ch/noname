/* Lire les dossiers facultatifs du projet (musique/, exemples/) : un fichier
   qui n'est pas là est un cas prévu, toute autre erreur arrête la construction. */

import { readFile } from "node:fs/promises";

function absent(erreur: unknown): boolean {
  return erreur instanceof Error && "code" in erreur && erreur.code === "ENOENT";
}

/** Le texte du fichier, ou undefined s'il n'existe pas. */
export async function lireSiPresent(chemin: string): Promise<string | undefined> {
  try {
    return await readFile(chemin, "utf8");
  } catch (erreur) {
    if (absent(erreur)) return undefined;
    throw erreur;
  }
}
