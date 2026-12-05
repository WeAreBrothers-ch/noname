/* Le projet Sanity du club. L'identifiant n'est pas secret (il est visible
   dans toute requête publique), mais il vient de l'environnement pour que le
   même code serve en essai et en production. Voir `.env.exemple`. */

function lire(nom: string, parDefaut?: string): string {
  const valeur = process.env[nom]?.trim() || parDefaut;
  if (valeur === undefined) {
    throw new Error(`${nom} manque. Copier studio/.env.exemple en studio/.env et y écrire l’identifiant du projet Sanity.`);
  }
  return valeur;
}

export const projet = {
  id: lire("SANITY_STUDIO_PROJECT_ID"),
  dataset: lire("SANITY_STUDIO_DATASET", "production"),
};
