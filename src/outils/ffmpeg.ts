/* Les appels à ffmpeg et ffprobe, qui font tout le travail sur le son : la
   version pour le web (AAC à 128 kbit/s, sans pochette ni étiquettes ni
   silence au début, lisible dès les premiers octets) et le signal brut que
   l'analyse du rythme lit. */

import { spawn } from "node:child_process";

const DEBIT = "128k";
/* Le silence du début du morceau est coupé : le son part avec l'explosion
   du cœur du mur, au clic du visiteur, et non quelques secondes après. */
const SANS_SILENCE_AU_DEBUT = "silenceremove=start_periods=1:start_threshold=-60dB";

function executer(commande: string, args: readonly string[]): Promise<Buffer> {
  return new Promise((resoudre, rejeter) => {
    const processus = spawn(commande, args, { stdio: ["ignore", "pipe", "pipe"] });
    const sortie: Buffer[] = [];
    const erreurs: Buffer[] = [];
    processus.stdout.on("data", (morceau: Buffer) => sortie.push(morceau));
    processus.stderr.on("data", (morceau: Buffer) => erreurs.push(morceau));
    processus.on("error", (erreur: NodeJS.ErrnoException) => {
      rejeter(erreur.code === "ENOENT" ? new Error(`${commande} est introuvable : l'installer (brew install ffmpeg), puis relancer.`) : erreur);
    });
    processus.on("close", (code: number | null) => {
      if (code === 0) {
        resoudre(Buffer.concat(sortie));
        return;
      }
      const message = Buffer.concat(erreurs).toString("utf8").trim().split("\n").slice(-3).join(" ");
      rejeter(new Error(`${commande} a échoué (code ${String(code)}) : ${message}`));
    });
  });
}

/** L'encodeur AAC d'Apple quand ffmpeg l'a (meilleur à débit égal), sinon celui de ffmpeg. */
async function encodeurAac(): Promise<string> {
  const liste = (await executer("ffmpeg", ["-hide_banner", "-encoders"])).toString("utf8");
  return /\baac_at\b/.test(liste) ? "aac_at" : "aac";
}

export async function encoderPourLeWeb(source: string, destination: string): Promise<void> {
  const codec = await encodeurAac();
  await executer("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y", "-i", source,
    "-map", "0:a:0", "-map_metadata", "-1", "-ac", "2", "-af", SANS_SILENCE_AU_DEBUT,
    "-c:a", codec, "-b:a", DEBIT, "-movflags", "+faststart", destination,
  ]);
}

/** Le son en mono, en nombres à virgule de -1 à 1, à la fréquence demandée. */
export async function decoderEnMono(fichier: string, frequence: number): Promise<Float32Array> {
  const brut = await executer("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", fichier, "-ac", "1", "-ar", String(frequence), "-f", "f32le", "-"]);
  const signal = new Float32Array(Math.floor(brut.byteLength / 4));
  new Uint8Array(signal.buffer).set(brut.subarray(0, signal.length * 4));
  return signal;
}

export interface Etiquettes {
  readonly titre: string | undefined;
  readonly artiste: string | undefined;
}

function etiquette(valeurs: Record<string, unknown>, cle: string): string | undefined {
  const trouvee = Object.entries(valeurs).find(([nom]) => nom.toLowerCase() === cle)?.[1];
  return typeof trouvee === "string" && trouvee.trim() !== "" ? trouvee.trim() : undefined;
}

/** Le titre et l'artiste inscrits dans le fichier d'origine, s'il en a. */
export async function lireEtiquettes(fichier: string): Promise<Etiquettes> {
  const brut = await executer("ffprobe", ["-v", "error", "-show_entries", "format_tags=title,artist", "-of", "json", fichier]);
  const donnees: unknown = JSON.parse(brut.toString("utf8"));
  const format = typeof donnees === "object" && donnees !== null ? (donnees as Record<string, unknown>)["format"] : undefined;
  const tags = typeof format === "object" && format !== null ? (format as Record<string, unknown>)["tags"] : undefined;
  const valeurs = typeof tags === "object" && tags !== null ? (tags as Record<string, unknown>) : {};
  return { titre: etiquette(valeurs, "title"), artiste: etiquette(valeurs, "artist") };
}
