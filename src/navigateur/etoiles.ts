/* Une traînée de petites étoiles à quatre branches, celles du bouton NO NAME
   (gabarits/nom.ts), qui naissent sous la souris et s'éteignent derrière elle
   (demande d'Anaïs du 14.12.2026). Seulement à la souris, jamais au doigt ;
   rien si la personne demande moins de mouvement. Les étoiles prennent la
   couleur de la pastille (--rose, rose ou vert) et ne gênent aucun clic. */

const ETOILE = "M0 -40 C0.6 -9 1.8 -2.5 34 0 C1.8 2.5 0.6 9 0 40 C-0.6 9 -1.8 2.5 -34 0 C-1.8 -2.5 -0.6 -9 0 -40 Z";
const SVG = "http://www.w3.org/2000/svg";
/** La distance (px) que la souris parcourt entre deux étoiles. */
const PAS = 60;
const VIE_MS = 2000;
const MAX = 40;

export function initEtoiles(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let dernierX = Number.NaN;
  let dernierY = Number.NaN;
  let vivantes = 0;
  document.addEventListener("pointermove", (evenement) => {
    if (evenement.pointerType !== "mouse") return;
    const { clientX: x, clientY: y } = evenement;
    if (Math.hypot(x - dernierX, y - dernierY) < PAS || vivantes >= MAX) return;
    dernierX = x;
    dernierY = y;
    poser(x, y);
  }, { passive: true });

  function poser(x: number, y: number): void {
    const taille = 38 + Math.random() * 74;
    const etoile = document.createElementNS(SVG, "svg");
    etoile.setAttribute("class", "etoile");
    etoile.setAttribute("viewBox", "-40 -40 80 80");
    etoile.setAttribute("aria-hidden", "true");
    const trace = document.createElementNS(SVG, "path");
    trace.setAttribute("d", ETOILE);
    etoile.append(trace);
    etoile.style.width = `${taille}px`;
    etoile.style.height = `${taille}px`;
    etoile.style.left = `${x - taille / 2}px`;
    etoile.style.top = `${y - taille / 2}px`;
    document.body.append(etoile);
    vivantes += 1;
    const derive = (Math.random() - 0.5) * 40;
    const tour = (Math.random() - 0.5) * 90;
    const animation = etoile.animate(
      [
        { opacity: 1, transform: "scale(1) rotate(0deg)" },
        { opacity: 0, transform: `translate(${derive}px, 30px) scale(0.2) rotate(${tour}deg)` },
      ],
      { duration: VIE_MS, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
    );
    animation.onfinish = () => {
      etoile.remove();
      vivantes -= 1;
    };
  }
}
