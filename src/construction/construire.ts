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
import type { ContenuClub } from "../commun/types.ts";
import { ADRESSE_DE_LA_VUE, type Vue } from "../commun/vues.ts";
import { gabaritArrivee } from "./gabarits/arrivee.ts";
import { gabaritPied, gabaritRubriques } from "./gabarits/rubriques.ts";
import { piecesArchives } from "./gabarits/archives.ts";
import { donneesStructurees } from "./gabarits/donnees-structurees.ts";
import { gabaritDocument } from "./gabarits/document.ts";
import { gabaritIntrouvable } from "./gabarits/introuvable.ts";
import { racineDuSite } from "./gabarits/outils.ts";
import { gabaritSon } from "./gabarits/son.ts";
import { avecExemples, chargerExemples, publierExemples } from "./exemples.ts";
import { adressesMusique, chargerMusique, publierMusique, type MusiqueDuSite } from "./musique.ts";
import { verifierPhotos, type PhotosVerifiees } from "./photos.ts";
import { chargerContenuLocal, chargerContenuSanity, configurationSanity } from "./sources.ts";

const RACINE = fileURLToPath(new URL("../../", import.meta.url));

export interface OptionsConstruction {
  readonly maintenant: Date;
  readonly env: NodeJS.ProcessEnv;
  /** Dossier des fichiers JSON, utilisé quand Sanity n'est pas configuré. */
  readonly dossierContenu: string;
  /** Dossier de la musique préparée par npm run musique ; s'il n'existe pas, le site n'a pas de musique. */
  readonly dossierMusique: string;
  /** Dossier des images d'exemple ; s'il n'existe pas, une photo manquante laisse sa place vide et le dit. */
  readonly dossierExemples: string;
  readonly sortie: string;
}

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

/** Chaque vue a sa description : deux pages, deux résumés différents pour les moteurs de recherche. */
function description(contenu: ContenuClub, vue: Vue): string {
  const { rue, ville } = contenu.reglages.adresse;
  if (vue === "accueil") return `Le No Name, bar et club au ${rue} à ${ville} : un mur de boules de lumière qui danse sur la musique.`;
  return `Prochaine nuit, soirées, rendez-vous, horaires d’ouverture, adresse et réservations du No Name, ${rue}, ${ville}.`;
}

/** Sous l'accueil : les soirées à venir, les rendez-vous et les infos pratiques, dans la disposition du 07.12.2026. */
function lesBlocs(contenu: ContenuClub, photos: PhotosVerifiees, maintenant: Date, racine: string): string {
  return gabaritRubriques({
    soirees: soireesAVenir(contenu.soirees, maintenant),
    rendezVous: photos.rendezVous,
    photosAttendues: photos.manquantes,
    reglages: contenu.reglages,
    racine,
  });
}

function rapportPhotos(photos: PhotosVerifiees): string {
  return photos.manquantes.size === 0 ? "" : ` Photos à déposer dans statique/ : ${[...photos.manquantes.values()].join(", ")}.`;
}

function rapportExemples(adresses: readonly string[]): string {
  return adresses.length === 0 ? "" : ` En attendant, images d'exemple, jamais sur le vrai site : ${adresses.join(", ")}.`;
}

function rapportMusique(musique: MusiqueDuSite | undefined): string {
  return musique === undefined ? "sans musique" : `avec la musique : ${musique.piste.artiste}, « ${musique.piste.titre} »`;
}

export async function construire({ maintenant, env, dossierContenu, dossierMusique, dossierExemples, sortie }: OptionsConstruction): Promise<string> {
  const { contenu, origine } = await chargerContenu(env, dossierContenu);
  const musique = await chargerMusique(dossierMusique);
  const exemples = await chargerExemples(dossierExemples);
  const photos = avecExemples(await verifierPhotos(contenu.rendezVous, join(RACINE, "statique")), exemples);
  const { reglages } = contenu;
  const nuit = prochaineNuit(reglages.horaires, contenu.soirees, maintenant);
  const aVenir = soireesAVenir(contenu.soirees, maintenant);
  const url = urlDuSite(env);
  const racine = racineDuSite(url);
  const commun = {
    url,
    phrase: phraseProchaineNuit(nuit),
    ...(nuit === undefined ? {} : { valableJusquA: nuit.fin }),
    blocs: lesBlocs(contenu, photos, maintenant, racine),
    pied: gabaritPied(reglages),
    arrivee: gabaritArrivee(reglages),
    son: gabaritSon(musique === undefined ? undefined : adressesMusique(musique), racine),
    jsonLd: donneesStructurees(reglages, aVenir, url),
  };
  const page = (vue: Vue): string => gabaritDocument({ ...commun, vue, description: description(contenu, vue) });

  await rm(sortie, { recursive: true, force: true });
  await mkdir(join(sortie, "infos"), { recursive: true });
  await cp(join(RACINE, "statique"), sortie, { recursive: true });
  if (musique !== undefined) await publierMusique(musique, sortie);
  const exemplesMontres = await publierExemples(photos, exemples, sortie);
  await writeFile(join(sortie, "index.html"), page("accueil"), "utf8");
  await writeFile(join(sortie, "infos", "index.html"), page("infos"), "utf8");
  await writeFile(join(sortie, "404.html"), gabaritIntrouvable(racine), "utf8");
  await writeFile(join(sortie, "programme.json"), donneesNavigateur(contenu, maintenant), "utf8");
  await writeFile(join(sortie, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`, "utf8");
  const adresses = Object.values(ADRESSE_DE_LA_VUE).map((chemin) => `<url><loc>${url}${chemin.slice(1)}</loc></url>`).join("");
  await writeFile(join(sortie, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${adresses}</urlset>\n`, "utf8");

  const archives = piecesArchives(soireesPassees(contenu.soirees, maintenant), contenu.archives).length;
  return `Site construit dans ${sortie} à partir de ${origine} : ${aVenir.length} soirée(s) à venir, ${contenu.rendezVous.length} rendez-vous régulier(s), ${archives} affiche(s) d'archives, ${rapportMusique(musique)}.${rapportPhotos(photos)}${rapportExemples(exemplesMontres)}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  construire({ maintenant: new Date(), env: process.env, dossierContenu: join(RACINE, "contenu"), dossierMusique: join(RACINE, "musique"), dossierExemples: join(RACINE, "exemples"), sortie: join(RACINE, "dist") })
    .then((rapport) => process.stdout.write(rapport))
    .catch((erreur: unknown) => {
      process.stderr.write(`Construction impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}\n`);
      process.exitCode = 1;
    });
}
