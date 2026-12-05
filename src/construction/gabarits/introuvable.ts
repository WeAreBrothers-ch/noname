/* La page servie pour une adresse qui n'existe pas (404). Elle peut s'afficher
   à n'importe quelle adresse : ses fichiers sont donc liés depuis la racine. */

import { feuillesDeStyle } from "./document.ts";

export function gabaritIntrouvable(): string {
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Page introuvable, No Name</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#040404">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/polices/anybody.woff2" as="font" type="font/woff2" crossorigin>
${feuillesDeStyle("/", ["jetons", "base", "rubriques"])}
</head>
<body>
<main class="introuvable teinte-3">
  <h1 class="introuvable__titre">Cette page n’existe pas</h1>
  <p class="introuvable__texte">Le programme, les horaires et l’adresse du No Name sont sur la page d’accueil.</p>
  <a class="lien-action" href="/#programme">Voir le programme</a>
</main>
</body>
</html>
`;
}
