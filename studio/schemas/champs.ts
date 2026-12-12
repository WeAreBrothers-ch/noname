/* Les champs communs à plusieurs fiches : heures, jours, entrée, affiche,
   photo et mention « à confirmer ». Les heures se choisissent dans une liste (par
   demi-heure, en commençant l'après-midi) : pas de faute de frappe possible. */

import { defineField } from "sanity";

const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

export const LISTE_JOURS = JOURS.map((title, index) => ({ title, value: index + 1 }));

function heuresParDemiHeure(): Array<{ title: string; value: string }> {
  return Array.from({ length: 48 }, (_, index) => {
    const minutes = (16 * 60 + index * 30) % (24 * 60);
    const valeur = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    return { title: valeur.replace(":", "h"), value: valeur };
  });
}

export const LISTE_HEURES = heuresParDemiHeure();

export function champHeure(name: string, title: string, obligatoire: boolean, description?: string) {
  return defineField({
    name,
    title,
    type: "string",
    ...(description === undefined ? {} : { description }),
    options: { list: LISTE_HEURES, layout: "dropdown" },
    validation: (rule) => (obligatoire ? rule.required().error("Choisir une heure.") : rule),
  });
}

export const champJour = defineField({
  name: "jour",
  type: "number",
  options: { list: LISTE_JOURS, layout: "dropdown" },
  validation: (rule) => rule.required().error("Choisir un jour."),
});

export const champsEntree = [
  defineField({
    name: "entreeLibre",
    title: "Entrée libre",
    type: "boolean",
    initialValue: false,
  }),
  defineField({
    name: "prix",
    title: "Prix d’entrée (CHF)",
    description: "En francs, sans centimes. Le site l’écrit « 15.– ». Laisser vide si le prix n’est pas encore fixé.",
    type: "number",
    hidden: ({ parent }) => (parent as { entreeLibre?: boolean } | undefined)?.entreeLibre === true,
    validation: (rule) => rule.integer().min(0).error("Un nombre entier de francs, sans centimes."),
  }),
];

export const champDescription = defineField({
  name: "description",
  type: "text",
  rows: 3,
  description: "Deux ou trois phrases au plus. Les guillemets « », les apostrophes et les espaces avant : ; ! ? sont posés automatiquement.",
  validation: (rule) => [
    rule.max(500).error("500 signes au plus."),
    rule.max(280).warning("Plus court se lit mieux sur téléphone : 280 signes conseillés."),
  ],
});

export const champAConfirmer = defineField({
  name: "aConfirmer",
  title: "À confirmer",
  description: "Coché, le site affiche la mention « À confirmer avec le club » et ne l’annonce pas aux moteurs de recherche.",
  type: "boolean",
  initialValue: false,
});

interface Visuel {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  /** Ce que la description de l'image doit dire. */
  readonly aide: string;
  readonly obligatoire: boolean;
  /** Le club dit si c'est une affiche (montrée en entier) ou une photo (recadrée pour remplir sa place). */
  readonly avecGenre: boolean;
}

const POINT_A_GARDER = "Pour une photo : cliquer sur l’image puis sur le crayon, et poser le cercle sur ce qui doit rester visible (un visage, la scène) quand le site la recadre.";

const champGenre = defineField({
  name: "genre",
  title: "Comment la montrer ?",
  type: "string",
  options: {
    list: [
      { title: "Affiche : montrée en entier, sur fond noir, pour qu’on lise tout", value: "affiche" },
      { title: "Photo : elle remplit sa place, recadrée si besoin", value: "photo" },
    ],
    layout: "radio",
  },
  initialValue: "affiche",
});

/** Une image et sa description pour les personnes qui ne la voient pas. */
function champVisuel({ name, title, description, aide, obligatoire, avecGenre }: Visuel) {
  return defineField({
    name,
    title,
    type: "image",
    description,
    options: { accept: "image/jpeg,image/png,image/webp", hotspot: true },
    fields: [
      ...(avecGenre ? [champGenre] : []),
      defineField({
        name: "texteAlternatif",
        title: "Description de l’image",
        description: aide,
        type: "string",
        validation: (rule) => rule.required().error("Décrire l’image en une phrase."),
      }),
    ],
    validation: (rule) => (obligatoire ? rule.required().error(`Ajouter : ${title.toLocaleLowerCase("fr-CH")}.`) : rule),
  });
}

/** `photoPossible` : une soirée peut montrer une photo à la place de son affiche ; une archive est toujours une affiche. */
export function champAffiche(obligatoire: boolean, photoPossible: boolean) {
  return champVisuel({
    name: "affiche",
    title: photoPossible ? "Affiche ou photo" : "Affiche",
    description: photoPossible
      ? `L’affiche de la soirée ou une photo, en JPEG ou PNG, 1600 px de large au moins. Dire plus bas s’il s’agit d’une affiche (montrée en entier) ou d’une photo (recadrée pour remplir sa place). ${POINT_A_GARDER}`
      : "L’affiche, en JPEG ou PNG, 1600 px de large au moins.",
    aide: "Pour les personnes qui ne voient pas l’image : ce qu’elle montre et ce qui y est écrit (artistes, date).",
    obligatoire,
    avecGenre: photoPossible,
  });
}

/** Une photo facultative : sur le site, elle suit le texte. */
export function champPhoto(name: string, title: string, description: string) {
  return champVisuel({
    name,
    title,
    description: `${description} En JPEG, 1600 px de large au moins. Elle est recadrée pour remplir sa place. ${POINT_A_GARDER}`,
    aide: "Pour les personnes qui ne voient pas l’image : ce qu’elle montre, en une phrase.",
    obligatoire: false,
    avecGenre: false,
  });
}

/** « jeudi 3 décembre 2026 », pour les aperçus des listes. */
export function dateEnToutesLettres(date: string | undefined): string {
  if (date === undefined) return "Date à choisir";
  const format = new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return format.format(new Date(`${date}T00:00:00Z`));
}
