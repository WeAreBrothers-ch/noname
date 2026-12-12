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
<link rel="preload" href="/polices/special-elite.woff2" as="font" type="font/woff2" crossorigin>
${feuillesDeStyle(["polices", "jetons", "base", "introuvable"])}
</head>
<body>
<main class="introuvable teinte-3">
  <h1 class="introuvable__titre">Cette page n’existe pas</h1>
  <p class="introuvable__texte">Les horaires, l’adresse et la prochaine nuit du No Name sont sur la page des infos.</p>
  <a class="lien-action" href="/infos/">Voir les infos</a>
</main>
</body>
</html>
`;
}
