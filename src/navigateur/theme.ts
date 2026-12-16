/* La pastille en haut à gauche (maquette d'Anaïs du 12.12.2026). Depuis
   le 14.12.2026, elle ne passe plus du clair au sombre : elle passe le rose
   du site (bouton NO NAME, bandes, cartes, pied de page) au vert, et
   retour. Le choix est gardé pour la visite suivante ; avant.ts le pose
   avant le premier affichage. */

const CLE = "noname-couleur";

export function initTheme(): void {
  const pastille = document.querySelector<HTMLButtonElement>(".pastille");
  if (pastille === null) return;
  const racine = document.documentElement;

  function appliquer(vert: boolean): void {
    if (vert) racine.dataset["couleur"] = "vert";
    else delete racine.dataset["couleur"];
    pastille?.setAttribute("aria-pressed", String(vert));
  }

  appliquer(racine.dataset["couleur"] === "vert");
  suivreLeDefilement(pastille);
  /* Au clic, un tour complet (arrivee.css) : la classe s'enlève à la fin, pour pouvoir le refaire. */
  pastille.addEventListener("animationend", () => pastille.classList.remove("pastille--tour"));
  pastille.addEventListener("click", () => {
    pastille.classList.remove("pastille--tour");
    void pastille.offsetWidth;
    pastille.classList.add("pastille--tour");
    const vert = racine.dataset["couleur"] !== "vert";
    appliquer(vert);
    try {
      localStorage.setItem(CLE, vert ? "vert" : "rose");
    } catch {
      /* Stockage refusé : la couleur vaut pour cette visite seulement. */
    }
  });
}

/** Un tour complet de la pastille pour 900 pixels de défilement (demande d'Anaïs du 16.12.2026). */
const DEGRES_PAR_PIXEL = 360 / 900;

function suivreLeDefilement(pastille: HTMLElement): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let attente = false;
  const tourner = (): void => {
    attente = false;
    pastille.style.setProperty("--defilement", `${(window.scrollY * DEGRES_PAR_PIXEL).toFixed(1)}deg`);
  };
  window.addEventListener("scroll", () => {
    if (attente) return;
    attente = true;
    requestAnimationFrame(tourner);
  }, { passive: true });
  tourner();
}
