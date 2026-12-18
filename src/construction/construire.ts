/* Construit le site dans `dist/` : lit le contenu du club (Sanity ou fichiers
   locaux), calcule la prochaine nuit et le programme à l'instant de la
   construction, écrit les deux pages (l'accueil et les infos, commun/vues.ts)
   et copie les fichiers statiques, et la musique
   si elle a été préparée (construction/musique.ts). Le JavaScript
   du navigateur est compilé ensuite par `tsc -p tsconfig.navigateur.json`. */

import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { prochaineNuit, soireesAVenir, soireesPassees } from "../commun/calendrier.ts";
import { phraseProchaineNuit } from "../commun/prochaine-nuit.ts";
import type { ContenuClub, Nuit } from "../commun/types.ts";
import { ADRESSE_DE_LA_VUE, type Vue } from "../commun/vues.ts";
import { gabaritArrivee } from "./gabarits/arrivee.ts";
import { blocsArchives, piecesArchives } from "./gabarits/archives.ts";
import { rendreLesBlocs, type Morceau } from "./gabarits/bloc.ts";
import { blocAppeler, blocEcrire, blocInstagram, blocOuvert, blocReserver, blocsVenir } from "./gabarits/blocs-club.ts";
import { blocNuit, blocsRendezVous, blocsSoirees } from "./gabarits/blocs-nuits.ts";
import { donneesStructurees } from "./gabarits/donnees-structurees.ts";
import { gabaritDocument } from "./gabarits/document.ts";
import { gabaritIntrouvable } from "./gabarits/introuvable.ts";
import { racineDuSite } from "./gabarits/outils.ts";
import { gabaritSon } from "./gabarits/son.ts";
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

function urlDuSite(env: NodeJS.ProcessEnv): string {
  const brut = env["SITE_URL"]?.trim() || "https://chauderon18.ch/";
  return brut.endsWith("/") ? brut : `${brut}/`;
}

/** SITE_NOINDEX=1 : un exemple du site (GitHub Pages), à tenir hors des moteurs de recherche. */
function horsIndex(env: NodeJS.ProcessEnv): boolean {
  return env["SITE_NOINDEX"]?.trim() === "1";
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

/** Chaque vue a sa description : deux pages, deux résumés différents pour les moteurs de recherche. */
function description(contenu: ContenuClub, vue: Vue): string {
  const { rue, ville } = contenu.reglages.adresse;
  if (vue === "accueil") return `Le No Name, bar et club au ${rue} à ${ville} : un mur de boules de lumière qui danse sur la musique.`;
  return `Prochaine nuit, soirées, rendez-vous, horaires d’ouverture, adresse et réservations du No Name, ${rue}, ${ville}.`;
}

/** Les blocs dans l'ordre de lecture : la prochaine nuit d'abord, les archives en dernier. */
function lesBlocs(contenu: ContenuClub, nuit: Nuit | undefined, maintenant: Date): string {
  const { reglages } = contenu;
  const pieces = piecesArchives(soireesPassees(contenu.soirees, maintenant), contenu.archives);
  const presents = <T>(liste: readonly (T | undefined)[]): T[] => liste.filter((element): element is T => element !== undefined);
  const morceaux: Morceau[] = [
    ...presents([nuit === undefined ? undefined : blocNuit(nuit, maintenant), blocReserver(reglages), blocInstagram(reglages)]),
    ...blocsSoirees(soireesAVenir(contenu.soirees, maintenant)),
    ...blocsRendezVous(contenu.rendezVous, maintenant),
    ...presents([blocOuvert(reglages)]),
    ...blocsVenir(reglages),
    ...presents([blocAppeler(reglages), blocEcrire(reglages)]),
    ...blocsArchives(pieces),
  ];
  return rendreLesBlocs(morceaux);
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
  const url = urlDuSite(env);
  const racine = racineDuSite(url);
  const horsDesMoteurs = horsIndex(env);
  const commun = {
    url,
    horsIndex: horsDesMoteurs,
    phrase: phraseProchaineNuit(nuit),
    ...(nuit === undefined ? {} : { valableJusquA: nuit.fin }),
    blocs: lesBlocs(contenu, nuit, maintenant),
    arrivee: gabaritArrivee(reglages),
    son: gabaritSon(musique === undefined ? undefined : adressesMusique(musique), racine),
    jsonLd: donneesStructurees(reglages, aVenir, url),
  };
  const page = (vue: Vue): string => gabaritDocument({ ...commun, vue, description: description(contenu, vue) });

  await rm(sortie, { recursive: true, force: true });
  await mkdir(join(sortie, "infos"), { recursive: true });
  await cp(join(RACINE, "statique"), sortie, { recursive: true });
  if (musique !== undefined) await publierMusique(musique, sortie);
  await writeFile(join(sortie, "index.html"), page("accueil"), "utf8");
  await writeFile(join(sortie, "infos", "index.html"), page("infos"), "utf8");
  await writeFile(join(sortie, "404.html"), gabaritIntrouvable(racine), "utf8");
  await writeFile(join(sortie, "programme.json"), donneesNavigateur(contenu, maintenant), "utf8");
  const robots = horsDesMoteurs ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`;
  await writeFile(join(sortie, "robots.txt"), robots, "utf8");
  const adresses = Object.values(ADRESSE_DE_LA_VUE).map((chemin) => `<url><loc>${url}${chemin.slice(1)}</loc></url>`).join("");
  await writeFile(join(sortie, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${adresses}</urlset>\n`, "utf8");

  const archives = piecesArchives(soireesPassees(contenu.soirees, maintenant), contenu.archives).length;
  return `Site construit dans ${sortie} à partir de ${origine} : ${aVenir.length} soirée(s) à venir, ${contenu.rendezVous.length} rendez-vous régulier(s), ${archives} affiche(s) d'archives, ${rapportMusique(musique)}.\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  construire({ maintenant: new Date(), env: process.env, dossierContenu: join(RACINE, "contenu"), dossierMusique: join(RACINE, "musique"), sortie: join(RACINE, "dist") })
    .then((rapport) => process.stdout.write(rapport))
    .catch((erreur: unknown) => {
      process.stderr.write(`Construction impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}\n`);
      process.exitCode = 1;
    });
}
