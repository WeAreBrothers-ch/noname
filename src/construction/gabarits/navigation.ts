/* Les rubriques du site, dans l'ordre de la page, partagées par la barre, le
   menu derrière la page et le pied de page. Rendez-vous et Archives n'y sont
   que si leur rubrique existe. */

export interface Presences {
  readonly avecRendezVous: boolean;
  readonly avecArchives: boolean;
}

export interface Rubrique {
  readonly href: string;
  readonly libelle: string;
}

export function rubriquesDuSite({ avecRendezVous, avecArchives }: Presences): Rubrique[] {
  return [
    { href: "#programme", libelle: "Programme" },
    ...(avecRendezVous ? [{ href: "#rendez-vous", libelle: "Rendez-vous" }] : []),
    { href: "#venir", libelle: "Venir" },
    ...(avecArchives ? [{ href: "#archives", libelle: "Archives" }] : []),
  ];
}
