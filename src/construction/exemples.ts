/* Les images d'exemple des rendez-vous (demande d'Eliott du 19.12.2026) :
   elles tiennent la place des photos du club tant qu'elles manquent, pour
   juger la mise en page. Elles ne sont pas au club : le dossier exemples/
   reste hors de Git, donc hors du vrai site ; la maquette à montrer au club
   le reçoit à part (voir README). Sans lui, la carte dit « [Photo à fournir] ». Une vraie photo
   déposée dans statique/ passe toujours devant l'exemple. */

import { copyFile, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import type { RendezVous, Visuel } from "../commun/types.ts";
import { lireSiPresent } from "./fichiers.ts";
import type { PhotosVerifiees } from "./photos.ts";
import { DonneeInvalide, objet } from "./validation/primitives.ts";
import { visuel } from "./validation/visuel.ts";

/** Le dossier des exemples dans le site construit, comme dans le projet. */
const DOSSIER_PUBLIE = "exemples";
const LISTE = "images.json";

export interface Exemples {
  readonly dossier: string;
  /** L'image d'exemple de chaque rendez-vous, par identifiant. */
  readonly images: ReadonlyMap<string, Visuel>;
}

function imageExemple(valeur: unknown, chemin: string): Visuel {
  const image = visuel(valeur, chemin, "affiche");
  if (image === undefined || image.url !== `${DOSSIER_PUBLIE}/${basename(image.url)}`) {
    throw new DonneeInvalide(`${chemin}.url`, `une image du dossier ${DOSSIER_PUBLIE}/ est attendue`);
  }
  return image;
}

/** Les exemples rangés dans `dossier`, ou aucun si le dossier n'existe pas. */
export async function chargerExemples(dossier: string): Promise<Exemples> {
  const brut = await lireSiPresent(join(dossier, LISTE));
  if (brut === undefined) return { dossier, images: new Map() };
  const chemin = `${DOSSIER_PUBLIE}/${LISTE}`;
  const entrees = Object.entries(objet(JSON.parse(brut), chemin));
  return { dossier, images: new Map(entrees.map(([id, valeur]) => [id, imageExemple(valeur, `${chemin}.${id}`)])) };
}

/** Un exemple à la place de chaque photo manquante ; les fichiers du club restent annoncés comme attendus. */
export function avecExemples(photos: PhotosVerifiees, { images }: Exemples): PhotosVerifiees {
  const rendezVous = photos.rendezVous.map((rdv): RendezVous => {
    const exemple = photos.manquantes.has(rdv.id) ? images.get(rdv.id) : undefined;
    return exemple === undefined ? rdv : { ...rdv, photo: exemple };
  });
  return { ...photos, rendezVous };
}

/** Copie dans le site construit les seuls exemples montrés sur une carte, et rend leurs adresses. */
export async function publierExemples({ rendezVous }: PhotosVerifiees, { dossier }: Exemples, sortie: string): Promise<readonly string[]> {
  const adresses = rendezVous.flatMap(({ photo }) => (photo?.url.startsWith(`${DOSSIER_PUBLIE}/`) ? [photo.url] : []));
  if (adresses.length === 0) return [];
  await mkdir(join(sortie, DOSSIER_PUBLIE), { recursive: true });
  await Promise.all(adresses.map((adresse) => copyFile(join(dossier, basename(adresse)), join(sortie, adresse))));
  return adresses;
}
