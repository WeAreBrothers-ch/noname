/* Le programme publié à côté de la page (programme.json), relu quand la
   page est plus vieille que la nuit qu'elle annonce. Tout ce qui n'a pas la
   forme attendue est écarté. */

import { estDateLocale, estHeure } from "../commun/dates.ts";
import type { Horaire, JourSemaine, Soiree } from "../commun/types.ts";
import { RACINE_DU_SITE } from "./racine.ts";

export interface Programme {
  readonly horaires: Horaire[];
  readonly soirees: Soiree[];
}

function estHoraire(valeur: unknown): valeur is Horaire {
  if (typeof valeur !== "object" || valeur === null) return false;
  const { jour, ouverture, fermeture } = valeur as Record<string, unknown>;
  return typeof jour === "number" && Number.isInteger(jour) && jour >= 1 && jour <= 7
    && typeof ouverture === "string" && estHeure(ouverture)
    && typeof fermeture === "string" && estHeure(fermeture);
}

function estSoiree(valeur: unknown): valeur is Soiree {
  if (typeof valeur !== "object" || valeur === null) return false;
  const { id, nom, date, ouverture, fermeture } = valeur as Record<string, unknown>;
  return typeof id === "string" && typeof nom === "string" && typeof date === "string" && estDateLocale(date)
    && typeof ouverture === "string" && estHeure(ouverture)
    && (fermeture === undefined || (typeof fermeture === "string" && estHeure(fermeture)));
}

export async function lireProgramme(): Promise<Programme> {
  /* Depuis la racine du site : la page peut être à l'adresse des infos. */
  const reponse = await fetch(`${RACINE_DU_SITE}programme.json`, { cache: "no-store" });
  if (!reponse.ok) throw new Error(`programme.json : réponse ${reponse.status}`);
  const brut = (await reponse.json()) as { horaires?: unknown; soirees?: unknown };
  if (!Array.isArray(brut.horaires) || !Array.isArray(brut.soirees)) throw new Error("programme.json : format inattendu");
  return {
    horaires: brut.horaires.filter(estHoraire).map((h) => ({ ...h, jour: h.jour as JourSemaine })),
    soirees: brut.soirees.filter(estSoiree),
  };
}
