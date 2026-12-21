/* La page servie pour une adresse qui n'existe pas (404). Elle peut s'afficher
   à n'importe quelle adresse : ses fichiers sont donc liés depuis la racine
   du site (`racine` : « / », ou « /noname/ » sur GitHub Pages). */

import { adresseDeLaVue } from "../../commun/vues.ts";
import { feuillesDeStyle } from "./document.ts";

export function gabaritIntrouvable(racine: string): string {
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Page introuvable, No Name</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#040404">
<link rel="icon" href="${racine}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${racine}polices/offbit-dot.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${racine}polices/swissposters-vf.woff2" as="font" type="font/woff2" crossorigin>
${feuillesDeStyle(racine, ["polices", "jetons", "base", "introuvable"])}
</head>
<body>
<main class="introuvable teinte-5">
  <h1 class="introuvable__titre">Cette page n’existe pas</h1>
  <p class="introuvable__texte">Les horaires, l’adresse et la prochaine nuit du No Name sont sur la page des infos.</p>
  <a class="lien-action" href="${adresseDeLaVue("infos", racine)}">Voir les infos</a>
</main>
</body>
</html>
`;
}
