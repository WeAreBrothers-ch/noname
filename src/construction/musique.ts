/* La musique du site, si elle a été préparée (npm run musique) : son rythme
   (piste.json) et son fichier son, dans le dossier musique/ du projet. Ce
   dossier reste hors de Git tant que le club n'a pas les droits de diffuser
   le morceau en ligne (voir README) : sans lui, le site se construit sans
   musique ni bouton Son. Un fichier abîmé arrête la construction, avec la
   raison et la commande qui le refait. */

import { access, copyFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { FICHIER_RYTHME, validerPiste, type Piste } from "../commun/piste.ts";

/** Le dossier de la musique dans le site construit, relatif à la page. */
const DOSSIER_PUBLIE = "musique";
const REFAIRE = "relancer npm run musique -- \"/chemin/vers/le morceau\"";

export interface MusiqueDuSite {
  readonly dossier: string;
  readonly piste: Piste;
}

/** Les adresses de la musique, relatives à la page, que le bouton Son reçoit. */
export interface AdressesMusique {
  readonly son: string;
  readonly rythme: string;
}

function absent(erreur: unknown): boolean {
  return erreur instanceof Error && "code" in erreur && erreur.code === "ENOENT";
}

/** La musique préparée dans `dossier`, ou undefined s'il n'y en a pas. */
export async function chargerMusique(dossier: string): Promise<MusiqueDuSite | undefined> {
  let brut: string;
  try {
    brut = await readFile(join(dossier, FICHIER_RYTHME), "utf8");
  } catch (erreur) {
    if (absent(erreur)) return undefined;
    throw erreur;
  }
  let piste: Piste;
  try {
    piste = validerPiste(JSON.parse(brut));
  } catch (erreur) {
    throw new Error(`musique/${FICHIER_RYTHME} est abîmé (${erreur instanceof Error ? erreur.message : String(erreur)}) : ${REFAIRE}.`, { cause: erreur });
  }
  await access(join(dossier, piste.fichier)).catch((erreur: unknown) => {
    throw new Error(`musique/${piste.fichier} manque : ${REFAIRE}.`, { cause: erreur });
  });
  return { dossier, piste };
}

export function adressesMusique({ piste }: MusiqueDuSite): AdressesMusique {
  return { son: `${DOSSIER_PUBLIE}/${piste.fichier}`, rythme: `${DOSSIER_PUBLIE}/${FICHIER_RYTHME}` };
}

/** Copie la musique dans le site construit. */
export async function publierMusique({ dossier, piste }: MusiqueDuSite, sortie: string): Promise<void> {
  await mkdir(join(sortie, DOSSIER_PUBLIE), { recursive: true });
  await Promise.all([FICHIER_RYTHME, piste.fichier].map((nom) => copyFile(join(dossier, nom), join(sortie, DOSSIER_PUBLIE, nom))));
}
