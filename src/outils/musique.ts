/* Prépare la musique du site, une fois par morceau :
     npm run musique -- "/chemin/vers/le morceau.mp3"
   Écrit dans musique/ (dossier gardé hors de Git, voir README) la version
   pour le web (piste.m4a) et son rythme (piste.json : battements, phrases,
   énergie, grosse caisse, claps), que le mur suit pendant que la musique joue.
   Il faut ffmpeg (brew install ffmpeg). La construction copie ensuite ces
   deux fichiers dans le site. */

import { access, mkdir, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FICHIER_RYTHME, validerPiste, VERSION_PISTE, type Piste } from "../commun/piste.ts";
import { decoderEnMono, encoderPourLeWeb, lireEtiquettes } from "./ffmpeg.ts";
import { analyserMorceau } from "./rythme/analyser.ts";

const RACINE = fileURLToPath(new URL("../../", import.meta.url));
const DOSSIER_MUSIQUE = join(RACINE, "musique");
const FICHIER_SON = "piste.m4a";
const FREQUENCE_ANALYSE = 22_050;

const arrondi = (decimales: number) => (v: number): number => Math.round(v * 10 ** decimales) / 10 ** decimales;

/** Le JSON de la piste, aux décimales utiles : la milliseconde pour les instants, le centième pour le reste. */
export function serialiserPiste(piste: Piste): string {
  return `${JSON.stringify({
    version: VERSION_PISTE,
    titre: piste.titre,
    artiste: piste.artiste,
    fichier: piste.fichier,
    duree: arrondi(3)(piste.duree),
    phrase: piste.phrase,
    battements: piste.battements.map(arrondi(3)),
    energie: piste.energie.map(arrondi(2)),
    frappe: piste.frappe.map(arrondi(2)),
    claque: piste.claque.map(arrondi(2)),
  })}\n`;
}

async function preparer(source: string): Promise<string> {
  await access(source).catch(() => {
    throw new Error(`Fichier introuvable : ${source}`);
  });
  await mkdir(DOSSIER_MUSIQUE, { recursive: true });
  const son = join(DOSSIER_MUSIQUE, FICHIER_SON);
  await encoderPourLeWeb(source, son);
  /* L'analyse lit le fichier encodé : ses instants sont exactement ceux que le navigateur jouera. */
  const [signal, etiquettes] = await Promise.all([decoderEnMono(son, FREQUENCE_ANALYSE), lireEtiquettes(source)]);
  const analyse = analyserMorceau(signal, FREQUENCE_ANALYSE);
  const piste = validerPiste(JSON.parse(serialiserPiste({
    titre: etiquettes.titre ?? basename(source, extname(source)),
    artiste: etiquettes.artiste ?? "Artiste inconnu",
    fichier: FICHIER_SON,
    duree: signal.length / FREQUENCE_ANALYSE,
    battements: analyse.battements,
    phrase: analyse.phrase,
    energie: analyse.energie,
    frappe: analyse.frappe,
    claque: analyse.claque,
  })));
  await writeFile(join(DOSSIER_MUSIQUE, FICHIER_RYTHME), serialiserPiste(piste), "utf8");
  const minutes = `${Math.floor(piste.duree / 60)} min ${String(Math.round(piste.duree % 60)).padStart(2, "0")} s`;
  return `${piste.artiste}, « ${piste.titre} » (${minutes}) : ${Math.round(analyse.tempo * 10) / 10} battements par minute, ${piste.battements.length} battements, première phrase au battement ${piste.phrase + 1}.\nÉcrit dans ${DOSSIER_MUSIQUE}. Relancer npm run apercu pour l'entendre sur le site.\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = process.argv[2];
  if (source === undefined || source.trim() === "") {
    process.stderr.write("Indiquer le morceau : npm run musique -- \"/chemin/vers/le morceau.mp3\"\n");
    process.exitCode = 1;
  } else {
    preparer(source)
      .then((rapport) => process.stdout.write(rapport))
      .catch((erreur: unknown) => {
        process.stderr.write(`Musique impossible à préparer : ${erreur instanceof Error ? erreur.message : String(erreur)}\n`);
        process.exitCode = 1;
      });
  }
}
