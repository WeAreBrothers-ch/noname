/* Les photos des rendez-vous rangées dans le site (statique/images/), quand
   le contenu vient des fichiers locaux. Une photo annoncée dans le contenu
   mais pas encore déposée n'est jamais montrée cassée : sa carte dit
   « [Photo à fournir] », et le rapport de construction donne le fichier
   attendu. Les photos de Sanity sont en ligne : rien à vérifier. */

import { access } from "node:fs/promises";
import { join } from "node:path";
import type { RendezVous } from "../commun/types.ts";

export interface PhotosVerifiees {
  /** Les rendez-vous, sans les photos qui manquent. */
  readonly rendezVous: readonly RendezVous[];
  /** Les fichiers attendus, par identifiant de rendez-vous. */
  readonly manquantes: ReadonlyMap<string, string>;
}

async function existe(chemin: string): Promise<boolean> {
  try {
    await access(chemin);
    return true;
  } catch {
    return false;
  }
}

export async function verifierPhotos(rendezVous: readonly RendezVous[], dossierStatique: string): Promise<PhotosVerifiees> {
  const manquantes = new Map<string, string>();
  for (const { id, photo } of rendezVous) {
    if (photo === undefined || photo.url.startsWith("https:")) continue;
    if (!(await existe(join(dossierStatique, photo.url)))) manquantes.set(id, photo.url);
  }
  const sansManquantes = rendezVous.map((rdv) => {
    if (!manquantes.has(rdv.id)) return rdv;
    const { photo: _photo, ...reste } = rdv;
    return reste;
  });
  return { rendezVous: sansManquantes, manquantes };
}
