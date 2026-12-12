/* Une image saisie par le club : son adresse, sa taille, sa description, et
   la façon de la montrer. Une affiche se montre en entier ; une photo remplit
   sa place, recadrée autour du point que le club a choisi dans l'interface. */

import type { GenreVisuel, PointFocal, Visuel } from "../../commun/types.ts";
import { DonneeInvalide, adresseImage, nombre, objet, texte } from "./primitives.ts";

const GENRES: readonly GenreVisuel[] = ["affiche", "photo"];

function genre(valeur: unknown, chemin: string, parDefaut: GenreVisuel): GenreVisuel {
  if (valeur === null || valeur === undefined) return parDefaut;
  const trouve = GENRES.find((g) => g === valeur);
  if (trouve === undefined) throw new DonneeInvalide(chemin, "« affiche » ou « photo » est attendu");
  return trouve;
}

function fraction(valeur: unknown, chemin: string): number {
  const n = nombre(valeur, chemin);
  if (n > 1) throw new DonneeInvalide(chemin, "un nombre entre 0 et 1 est attendu");
  return n;
}

function pointFocal(valeur: unknown, chemin: string): PointFocal | undefined {
  if (valeur === null || valeur === undefined) return undefined;
  const brut = objet(valeur, chemin);
  return { x: fraction(brut["x"], `${chemin}.x`), y: fraction(brut["y"], `${chemin}.y`) };
}

/** `genreParDefaut` : ce qu'est l'image quand le club ne l'a pas précisé (une affiche pour une soirée, une photo pour un lieu). */
export function visuel(valeur: unknown, chemin: string, genreParDefaut: GenreVisuel): Visuel | undefined {
  if (valeur === null || valeur === undefined) return undefined;
  const brut = objet(valeur, chemin);
  if (brut["url"] === null || brut["url"] === undefined) return undefined;
  const resultat: Visuel = {
    url: adresseImage(brut["url"], `${chemin}.url`),
    largeur: nombre(brut["largeur"], `${chemin}.largeur`),
    hauteur: nombre(brut["hauteur"], `${chemin}.hauteur`),
    texteAlternatif: texte(brut["texteAlternatif"], `${chemin}.texteAlternatif`),
    genre: genre(brut["genre"], `${chemin}.genre`, genreParDefaut),
  };
  const point = pointFocal(brut["pointFocal"], `${chemin}.pointFocal`);
  return point === undefined ? resultat : { ...resultat, pointFocal: point };
}
