/* Le vocabulaire du club, partagé par la construction du site et par le
   navigateur. Les dates locales sont des chaînes « AAAA-MM-JJ » et les heures
   des chaînes « HH:MM », toujours à l'heure de Lausanne. */

/** Date du calendrier de Lausanne, au format « 2026-12-03 ». */
export type DateLocale = string;

/** Heure de Lausanne, au format « 22:00 ». */
export type Heure = string;

/** Jour de la semaine, lundi = 1 … dimanche = 7. */
export type JourSemaine = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Une image du club : affiche d'une soirée ou photo (salle, rendez-vous, lieu). */
/** Une affiche se montre en entier, pour qu'on lise tout ce qui y est écrit ; une photo remplit son bloc. */
export type GenreVisuel = "affiche" | "photo";

/** Le point d'une photo qui reste visible quand son bloc la recadre, de 0 à 1 depuis le coin en haut à gauche. */
export interface PointFocal {
  readonly x: number;
  readonly y: number;
}

export interface Visuel {
  readonly url: string;
  readonly largeur: number;
  readonly hauteur: number;
  readonly texteAlternatif: string;
  readonly genre: GenreVisuel;
  readonly pointFocal?: PointFocal;
}

export interface Entree {
  /** Entrée libre : aucun prix affiché. */
  readonly libre: boolean;
  /** Prix en francs suisses, s'il y en a un. */
  readonly prix?: number;
}

export interface Soiree {
  readonly id: string;
  readonly nom: string;
  readonly date: DateLocale;
  readonly ouverture: Heure;
  readonly fermeture?: Heure;
  readonly entree?: Entree;
  readonly affiche?: Visuel;
  readonly billetterie?: string;
  readonly description?: string;
  /** Contenu repris de l'ancien site, pas encore confirmé par le club. */
  readonly aConfirmer?: boolean;
}

export type Rang = 1 | 2 | 3 | 4 | "dernier";

export type Frequence =
  | { readonly type: "hebdomadaire"; readonly jour: JourSemaine }
  | { readonly type: "mensuelle"; readonly rang: Rang; readonly jour: JourSemaine };

export interface RendezVous {
  readonly id: string;
  readonly nom: string;
  readonly frequence: Frequence;
  readonly ouverture: Heure;
  readonly fermeture?: Heure;
  readonly entree?: Entree;
  readonly lien?: string;
  readonly description?: string;
  readonly photo?: Visuel;
  readonly aConfirmer?: boolean;
}

export interface Horaire {
  readonly jour: JourSemaine;
  readonly ouverture: Heure;
  readonly fermeture: Heure;
}

export interface Telephone {
  readonly numero: string;
  readonly libelle?: string;
}

export interface Reglages {
  readonly adresse: { readonly rue: string; readonly npa: string; readonly ville: string };
  readonly telephones: readonly Telephone[];
  /** Le numéro auquel on réserve. */
  readonly telephoneReservation: string;
  readonly email: string;
  readonly instagram: string;
  readonly horaires: readonly Horaire[];
  readonly horairesAConfirmer?: boolean;
  /** Une photo du lieu (la porte, la salle), montrée dans Venir. */
  readonly photoLieu?: Visuel;
}

export interface ArchiveAffiche {
  readonly id: string;
  readonly nom: string;
  readonly date: DateLocale;
  readonly affiche: Visuel;
}

/** Tout ce que le club publie, tel que la construction le reçoit. */
export interface ContenuClub {
  readonly reglages: Reglages;
  readonly soirees: readonly Soiree[];
  readonly rendezVous: readonly RendezVous[];
  readonly archives: readonly ArchiveAffiche[];
}

/** Une nuit d'ouverture précise, avec ses instants de début et de fin. */
export interface Nuit {
  readonly date: DateLocale;
  readonly debut: Date;
  readonly fin: Date;
  readonly ouverture: Heure;
  readonly fermeture?: Heure;
  /** La soirée annoncée cette nuit-là, s'il y en a une. */
  readonly soiree?: Soiree;
}
