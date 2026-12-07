/* Construit le site dans `dist/` : lit le contenu du club (Sanity ou fichiers
   locaux), calcule la prochaine nuit et le programme à l'instant de la
   construction, écrit la page et copie les fichiers statiques, et la musique
   si elle a été préparée (construction/musique.ts). Le JavaScript
   du navigateur est compilé ensuite par `tsc -p tsconfig.navigateur.json`. */

import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { nuitsDuProgramme, prochaineNuit, soireesAVenir, soireesPassees } from "../commun/calendrier.ts";
import type { ContenuClub } from "../commun/types.ts";
import { gabaritArchives, piecesArchives } from "./gabarits/archives.ts";
import { gabaritBarre } from "./gabarits/barre.ts";
import { gabaritCoulisse } from "./gabarits/coulisse.ts";
import { donneesStructurees } from "./gabarits/donnees-structurees.ts";
import { gabaritDocument } from "./gabarits/document.ts";
import { gabaritIntrouvable } from "./gabarits/introuvable.ts";
import type { Presences } from "./gabarits/navigation.ts";
import { gabaritProgramme } from "./gabarits/programme.ts";
import { gabaritRendezVous } from "./gabarits/rendez-vous.ts";
import { gabaritTete } from "./gabarits/tete.ts";
import { gabaritVenir } from "./gabarits/venir.ts";
import { adressesMusique, chargerMusique, publierMusique, type MusiqueDuSite } from "./musique.ts";
import { chargerContenuLocal, chargerContenuSanity, configurationSanity } from "./sources.ts";

const RACINE = fileURLToPath(new URL("../../", import.meta.url));

export interface OptionsConstruction {
  readonly maintenant: Date;
  readonly env: NodeJS.ProcessEnv;
  /** Dossier des fichiers JSON, utilisé quand Sanity n'est pas configuré. */
  readonly dossierContenu: string;
  /** Dossier de la musique préparée par npm run musique ; s'il n'existe pas, le site n'a pas de musique. */
  readonly dossierMusique: string;
  readonly sortie: string;
}

const TITRE = "No Name, bar et club au Chauderon 18, Lausanne";

function urlDuSite(env: NodeJS.ProcessEnv): string {
  const brut = env["SITE_URL"]?.trim() || "https://chauderon18.ch/";
  return brut.endsWith("/") ? brut : `${brut}/`;
}

async function chargerContenu(env: NodeJS.ProcessEnv, dossier: string): Promise<{ contenu: ContenuClub; origine: string }> {
  const sanity = configurationSanity(env);
  if (sanity === undefined) return { contenu: await chargerContenuLocal(dossier), origine: `fichiers locaux (${dossier})` };
  return { contenu: await chargerContenuSanity(sanity), origine: `Sanity (projet ${sanity.projet})` };
}

/** Le fichier que le navigateur relit si la date du mur est passée entre deux constructions. */
function donneesNavigateur(contenu: ContenuClub, maintenant: Date): string {
  const soirees = soireesAVenir(contenu.soirees, maintenant).map(({ id, nom, date, ouverture, fermeture }) => ({
    id, nom, date, ouverture, ...(fermeture === undefined ? {} : { fermeture }),
  }));
  return JSON.stringify({ horaires: contenu.reglages.horaires, soirees });
}

function description(contenu: ContenuClub): string {
  const { rue, ville } = contenu.reglages.adresse;
  return `Le No Name, bar et club au ${rue} à ${ville}. Programme des soirées, horaires d’ouverture, adresse et réservations.`;
}

function rapportMusique(musique: MusiqueDuSite | undefined): string {
  return musique === undefined ? "sans musique" : `avec la musique : ${musique.piste.artiste}, « ${musique.piste.titre} »`;
}

export async function construire({ maintenant, env, dossierContenu, dossierMusique, sortie }: OptionsConstruction): Promise<string> {
  const { contenu, origine } = await chargerContenu(env, dossierContenu);
  const musique = await chargerMusique(dossierMusique);
  const { reglages } = contenu;
  const nuit = prochaineNuit(reglages.horaires, contenu.soirees, maintenant);
  const aVenir = soireesAVenir(contenu.soirees, maintenant);
  const pieces = piecesArchives(soireesPassees(contenu.soirees, maintenant), contenu.archives);
  const presences: Presences = { avecRendezVous: contenu.rendezVous.length > 0, avecArchives: pieces.length > 0 };
  const url = urlDuSite(env);

  const corps = [
    gabaritProgramme({ nuits: nuitsDuProgramme(reglages.horaires, contenu.soirees, maintenant), reglages }),
    gabaritRendezVous({ rendezVous: contenu.rendezVous, reglages, maintenant }),
    gabaritVenir(reglages),
    gabaritArchives(pieces),
  ].filter((rubrique) => rubrique !== "").join("\n");

  const html = gabaritDocument({
    url,
    titre: TITRE,
    description: description(contenu),
    reglages,
    presences,
    coulisse: gabaritCoulisse(presences, reglages.telephoneReservation),
    entete: `${gabaritTete(nuit)}\n${gabaritBarre({ nuit, reglages, presences, ...(musique === undefined ? {} : { musique: adressesMusique(musique) }) })}`,
    corps,
    jsonLd: donneesStructurees(contenu.reglages, aVenir, url),
  });

  await rm(sortie, { recursive: true, force: true });
  await mkdir(sortie, { recursive: true });
  await cp(join(RACINE, "statique"), sortie, { recursive: true });
  if (musique !== undefined) await publierMusique(musique, sortie);
  await writeFile(join(sortie, "index.html"), html, "utf8");
  await writeFile(join(sortie, "404.html"), gabaritIntrouvable(), "utf8");
  await writeFile(join(sortie, "programme.json"), donneesNavigateur(contenu, maintenant), "utf8");
  await writeFile(join(sortie, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`, "utf8");
  await writeFile(join(sortie, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url></urlset>\n`, "utf8");

  return `Site construit dans ${sortie} à partir de ${origine} : ${aVenir.length} soirée(s) à venir, ${contenu.rendezVous.length} rendez-vous régulier(s), ${pieces.length} affiche(s) d'archives, ${rapportMusique(musique)}.\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  construire({ maintenant: new Date(), env: process.env, dossierContenu: join(RACINE, "contenu"), dossierMusique: join(RACINE, "musique"), sortie: join(RACINE, "dist") })
    .then((rapport) => process.stdout.write(rapport))
    .catch((erreur: unknown) => {
      process.stderr.write(`Construction impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}\n`);
      process.exitCode = 1;
    });
}
