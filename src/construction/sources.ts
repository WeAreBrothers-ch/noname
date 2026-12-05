/* D'où vient le contenu du club. En ligne : de Sanity, où le club publie ses
   soirées. En local, ou tant que Sanity n'est pas branché : des fichiers du
   dossier `contenu/`, repris de l'ancien site. Dans les deux cas, le contenu
   passe par la même validation. */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ContenuClub } from "../commun/types.ts";
import { validerContenu } from "./validation/contenu.ts";

const VERSION_API_SANITY = "v2025-02-19";

/** Une image de Sanity : sa taille, sa description, affiche ou photo, et le point à garder au recadrage. */
const VISUEL = `{"url": asset->url, "largeur": asset->metadata.dimensions.width,
      "hauteur": asset->metadata.dimensions.height, texteAlternatif, genre, "pointFocal": hotspot{x, y}}`;

const REQUETE_SANITY = `{
  "reglages": *[_id == "reglages"][0]{
    adresse, telephones[]{numero, libelle}, telephoneReservation, email, instagram,
    horaires[]{jour, ouverture, fermeture}, horairesAConfirmer, "photoLieu": photoLieu${VISUEL}
  },
  "soirees": *[_type == "soiree"] | order(date asc){
    "id": _id, nom, date, ouverture, fermeture,
    "entree": {"libre": entreeLibre, "prix": prix},
    "affiche": affiche${VISUEL},
    billetterie, description, aConfirmer
  },
  "rendezVous": *[_type == "rendezVous" && actif != false] | order(nom asc){
    "id": _id, nom, "frequence": {"type": frequence, "jour": jour, "rang": rang},
    ouverture, fermeture, "entree": {"libre": entreeLibre, "prix": prix}, lien, description,
    "photo": photo${VISUEL}, aConfirmer
  },
  "archives": *[_type == "archive"] | order(date desc){
    "id": _id, nom, date, "affiche": affiche${VISUEL}
  }
}`;

export interface ConfigurationSanity {
  readonly projet: string;
  readonly dataset: string;
}

export class SourceIndisponible extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "SourceIndisponible";
  }
}

/** Sanity est branché si l'identifiant du projet est fourni par l'environnement. */
export function configurationSanity(env: NodeJS.ProcessEnv): ConfigurationSanity | undefined {
  const projet = env["SANITY_PROJECT_ID"]?.trim();
  if (!projet) return undefined;
  if (!/^[a-z0-9-]+$/.test(projet)) throw new SourceIndisponible(`SANITY_PROJECT_ID invalide : « ${projet} ».`);
  return { projet, dataset: env["SANITY_DATASET"]?.trim() || "production" };
}

async function lireJson(chemin: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(chemin, "utf8")) as unknown;
  } catch (erreur) {
    throw new SourceIndisponible(`Impossible de lire ${chemin}.`, { cause: erreur });
  }
}

export async function chargerContenuLocal(dossier: string): Promise<ContenuClub> {
  const [reglages, soirees, rendezVous, archives] = await Promise.all([
    lireJson(join(dossier, "reglages.json")),
    lireJson(join(dossier, "soirees.json")),
    lireJson(join(dossier, "rendez-vous.json")),
    lireJson(join(dossier, "archives.json")),
  ]);
  return validerContenu({ reglages, soirees, rendezVous, archives });
}

export async function chargerContenuSanity(config: ConfigurationSanity): Promise<ContenuClub> {
  const url = new URL(`https://${config.projet}.apicdn.sanity.io/${VERSION_API_SANITY}/data/query/${config.dataset}`);
  url.searchParams.set("query", REQUETE_SANITY);
  url.searchParams.set("perspective", "published");

  let reponse: Response;
  try {
    reponse = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  } catch (erreur) {
    throw new SourceIndisponible("Sanity ne répond pas : construction arrêtée, le site en ligne ne change pas.", { cause: erreur });
  }
  if (!reponse.ok) throw new SourceIndisponible(`Sanity a répondu ${reponse.status} : construction arrêtée.`);

  const corps = (await reponse.json()) as { result?: unknown };
  if (corps.result === undefined) throw new SourceIndisponible("Réponse de Sanity sans résultat.");
  return validerContenu(corps.result);
}
