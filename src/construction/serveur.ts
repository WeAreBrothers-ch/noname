/* Aperçu local du dossier `dist/`.
   Sert le dossier sur http://localhost:8010 (port modifiable par PORT=…). Les modules JavaScript ne se chargent pas en ouvrant le fichier directement. */

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const DOSSIER = fileURLToPath(new URL("../../dist/", import.meta.url));
const PORT = Number(process.env["PORT"] ?? "8010");

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function cheminDemande(url: string | undefined): string | undefined {
  const brut = decodeURIComponent(new URL(url ?? "/", "http://localhost").pathname);
  const relatif = brut.endsWith("/") ? `${brut}index.html` : brut;
  const complet = normalize(join(DOSSIER, relatif));
  return complet.startsWith(DOSSIER.endsWith(sep) ? DOSSIER : DOSSIER + sep) ? complet : undefined;
}

const serveur = createServer((requete, reponse) => {
  const chemin = cheminDemande(requete.url);
  if (chemin === undefined) {
    reponse.writeHead(403).end("Accès refusé");
    return;
  }
  readFile(chemin)
    .then((contenu) => {
      reponse.writeHead(200, { "Content-Type": TYPES[extname(chemin)] ?? "application/octet-stream", "Cache-Control": "no-store" });
      reponse.end(contenu);
    })
    .catch(() =>
      /* Comme Vercel : une adresse inconnue reçoit la page 404.html du site. */
      readFile(join(DOSSIER, "404.html"))
        .then((page) => reponse.writeHead(404, { "Content-Type": TYPES[".html"] ?? "text/html" }).end(page))
        .catch(() => reponse.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Page introuvable")),
    );
});

serveur.on("error", (erreur: NodeJS.ErrnoException) => {
  const message = erreur.code === "EADDRINUSE"
    ? `Le port ${PORT} est déjà utilisé. Relancer avec un autre port : PORT=8020 npm run apercu\n`
    : `Aperçu impossible : ${erreur.message}\n`;
  process.stderr.write(message);
  process.exitCode = 1;
});

serveur.listen(PORT, () => {
  process.stdout.write(`Aperçu du site : http://localhost:${PORT}\n`);
});
