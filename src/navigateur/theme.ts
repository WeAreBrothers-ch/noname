/* La pastille en haut à gauche de la page d'arrivée (maquette d'Anaïs du
   12.12.2026) : elle passe du mode clair (celui de la maquette) au mode
   sombre, et retour. Le choix est gardé pour la visite suivante ; avant.ts
   le pose avant le premier affichage. */

const CLE = "noname-theme";

export function initTheme(): void {
  const pastille = document.querySelector<HTMLButtonElement>(".pastille");
  if (pastille === null) return;
  const racine = document.documentElement;
  const couleur = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  function appliquer(sombre: boolean): void {
    if (sombre) racine.dataset["theme"] = "sombre";
    else delete racine.dataset["theme"];
    pastille?.setAttribute("aria-pressed", String(sombre));
    couleur?.setAttribute("content", sombre ? "#000000" : "#ffffff");
  }

  appliquer(racine.dataset["theme"] === "sombre");
  pastille.addEventListener("click", () => {
    const sombre = racine.dataset["theme"] !== "sombre";
    appliquer(sombre);
    try {
      localStorage.setItem(CLE, sombre ? "sombre" : "clair");
    } catch {
      /* Stockage refusé : le mode vaut pour cette visite seulement. */
    }
  });
}
