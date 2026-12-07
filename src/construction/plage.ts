/* La part d'un fichier qu'un navigateur demande (en-tête Range), pour
   l'aperçu local. Les lecteurs audio la demandent pour lire un morceau sans
   le télécharger en entier ; Safari refuse même de le jouer si le serveur
   ne sait pas y répondre. Vercel le fait seul en ligne. */

export interface Plage {
  readonly debut: number;
  /** Dernier octet compris. */
  readonly fin: number;
}

/**
 * La plage demandée dans un fichier de `taille` octets : undefined s'il faut
 * envoyer tout le fichier (pas d'en-tête, ou un en-tête que l'aperçu ne lit
 * pas, comme plusieurs plages), "hors du fichier" si elle ne peut pas être
 * servie (réponse 416).
 */
export function plageDemandee(entete: string | undefined, taille: number): Plage | undefined | "hors du fichier" {
  const lue = /^bytes=(\d*)-(\d*)$/.exec(entete?.trim() ?? "");
  if (lue === null) return undefined;
  const [, debutEcrit = "", finEcrite = ""] = lue;
  if (debutEcrit === "" && finEcrite === "") return undefined;
  if (debutEcrit === "") {
    const derniers = Number(finEcrite);
    return derniers === 0 || taille === 0 ? "hors du fichier" : { debut: Math.max(0, taille - derniers), fin: taille - 1 };
  }
  const debut = Number(debutEcrit);
  const fin = finEcrite === "" ? taille - 1 : Math.min(Number(finEcrite), taille - 1);
  return debut >= taille || debut > fin ? "hors du fichier" : { debut, fin };
}
