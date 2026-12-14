/* Le bouton NO NAME envoie une vague de couleur dans le mur quand la
   souris arrive dessus, ou quand le clavier s'y pose (demande d'Eliott du
   08.12.2026 : « ça envoie des couleurs dans les lumières »). La vague est
   un anneau parti du bouton, comme un toucher (lumieres/spectacle.ts) :
   une par seconde au plus, et sur la musique, au temps suivant. */

/** `envoyer` : fait partir un anneau de ce point de l'écran (pixels CSS). */
export function initNom(envoyer: (x: number, y: number) => void): void {
  const nom = document.querySelector<HTMLElement>("a.nom");
  if (nom === null) return;
  const depuisLeBouton = (): void => {
    const cadre = nom.getBoundingClientRect();
    envoyer(cadre.left + cadre.width / 2, cadre.top + cadre.height / 2);
  };
  nom.addEventListener("pointerenter", (evenement) => {
    if (evenement.pointerType === "mouse") depuisLeBouton();
  });
  /* La lumière du survol suit la souris (nom.css). */
  nom.addEventListener("pointermove", (evenement) => {
    if (evenement.pointerType !== "mouse") return;
    const cadre = nom.getBoundingClientRect();
    nom.style.setProperty("--lumiere-x", `${(((evenement.clientX - cadre.left) / cadre.width) * 100).toFixed(1)}%`);
    nom.style.setProperty("--lumiere-y", `${(((evenement.clientY - cadre.top) / cadre.height) * 100).toFixed(1)}%`);
  });
  nom.addEventListener("focus", () => {
    if (nom.matches(":focus-visible")) depuisLeBouton();
  });
}
