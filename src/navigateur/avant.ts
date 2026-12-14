/* Lu dans le <head>, avant le premier affichage (script classique, sans
   module : il doit passer avant que la page se dessine). Il prévient la
   feuille de style que le navigateur va allumer le mur lui-même : le mur en
   CSS reste alors éteint, au lieu d'apparaître allumé une fraction de
   seconde avant de s'éteindre pour l'allumage (mur.css).
   Sécurité : si le mur n'a pas démarré après SECOURS_MS (script bloqué,
   erreur), la classe tombe et le mur en CSS s'allume. Une fois la toile en
   place, elle recouvre le mur en CSS : la classe n'y change plus rien.
   Il pose aussi la classe avec-script, qui fait paraître le bouton Son
   (son.css) : sans script, pas de musique, donc pas de bouton. */

{
  const SECOURS_MS = 4000;
  const racine = document.documentElement;
  racine.classList.add("mur-a-allumer", "avec-script");
  /* La couleur choisie avec la pastille lors d'une visite précédente (theme.ts), posée avant le premier affichage : pas d'éclair rose avant le vert. */
  try {
    if (localStorage.getItem("noname-couleur") === "vert") racine.dataset["couleur"] = "vert";
  } catch {
    /* Stockage refusé : le rose. */
  }
  setTimeout(() => racine.classList.remove("mur-a-allumer"), SECOURS_MS);
}
