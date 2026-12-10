/* Les deux vues du site, dans une seule page (demande d'Eliott du
   08.12.2026) : l'accueil, le mur et le bouton NO NAME ; et les infos, le
   bouton posé parmi les carrés. Chacune a sa propre adresse, sa page
   construite (pour arriver directement ou sans script) et son titre. Le
   navigateur passe de l'une à l'autre sans recharger la page : la musique
   et le mur continuent (navigateur/vues.ts). Partagé par la construction
   et le navigateur. */

export type Vue = "accueil" | "infos";

export const ADRESSE_DE_LA_VUE: Readonly<Record<Vue, string>> = { accueil: "/", infos: "/infos/" };

export const TITRE_DE_LA_VUE: Readonly<Record<Vue, string>> = {
  accueil: "No Name, bar et club au Chauderon 18, Lausanne",
  infos: "Horaires, adresse et rendez-vous : No Name, Chauderon 18, Lausanne",
};

/** Ce que le bouton NO NAME ouvre depuis cette vue, dit aux lecteurs d'écran. */
export const OU_MENE_LE_NOM: Readonly<Record<Vue, string>> = {
  accueil: "les infos, les horaires et l’adresse",
  infos: "retour au mur",
};

export function autreVue(vue: Vue): Vue {
  return vue === "accueil" ? "infos" : "accueil";
}

/** La vue d'une adresse du site, ou undefined si l'adresse n'est pas l'une des deux. */
export function vueDeLAdresse(chemin: string): Vue | undefined {
  if (chemin === "/" || chemin === "/index.html") return "accueil";
  if (chemin === "/infos" || chemin === "/infos/" || chemin === "/infos/index.html") return "infos";
  return undefined;
}
