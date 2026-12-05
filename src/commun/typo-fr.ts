/* La typographie française romande posée automatiquement (TYPO-30 à TYPO-36) :
   le club tape ses textes comme il veut, le site les corrige à l'affichage.
   À appliquer sur du texte brut, avant l'échappement HTML. */

const FINE = "\u202F";

export function typographier(texte: string): string {
  return texte
    .replace(/(\p{L})'(\p{L})/gu, (_, avant: string, apres: string) => `${avant}’${apres}`)
    .replace(/"([^"]*)"/g, (_, cite: string) => `«${cite}»`)
    .replace(/«[\s\u00A0\u202F]*/g, `«${FINE}`)
    .replace(/[\s\u00A0\u202F]*»/g, `${FINE}»`)
    .replace(/[ \u00A0\u202F]*([;!?])(?=\s|$|[»)])/g, (_, signe: string) => `${FINE}${signe}`)
    .replace(/(\S)[ \u00A0\u202F]*:(?=\s|$)/g, (_, avant: string) => `${avant}${FINE}:`);
}

/** « jeudi 3 décembre » → « Jeudi 3 décembre », en début de phrase ou de colonne. */
export function majusculeInitiale(texte: string): string {
  return texte.charAt(0).toLocaleUpperCase("fr-CH") + texte.slice(1);
}
