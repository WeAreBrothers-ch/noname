/* Une soirée annoncée : elle apparaît dans le programme jusqu'à sa fermeture,
   puis disparaît seule. Avec une affiche, elle rejoint ensuite les archives. */

import { CalendarIcon } from "@sanity/icons/Calendar";
import { defineField, defineType } from "sanity";
import { champAConfirmer, champAffiche, champDescription, champHeure, champsEntree, dateEnToutesLettres } from "./champs.ts";

export const soiree = defineType({
  name: "soiree",
  title: "Soirée",
  type: "document",
  icon: CalendarIcon,
  fields: [
    defineField({
      name: "nom",
      description: "Le nom tel qu’il doit apparaître, sur une ligne si possible.",
      type: "string",
      validation: (rule) => [rule.required().error("Donner un nom à la soirée."), rule.max(80).error("80 signes au plus.")],
    }),
    defineField({
      name: "date",
      description: "Le jour où la soirée commence, même si elle finit après minuit.",
      type: "date",
      options: { dateFormat: "DD.MM.YYYY" },
      validation: (rule) => rule.required().error("Choisir la date."),
    }),
    champHeure("ouverture", "Ouverture", true),
    champHeure("fermeture", "Fermeture", false, "Laisser vide si l’heure de fermeture n’est pas fixée : le site écrira « dès 22h »."),
    ...champsEntree,
    champAffiche(false, true),
    defineField({
      name: "billetterie",
      title: "Lien de billetterie",
      type: "url",
      validation: (rule) => rule.uri({ scheme: ["https", "http"] }).error("Une adresse web complète, qui commence par https://"),
    }),
    champDescription,
    champAConfirmer,
  ],
  initialValue: { ouverture: "22:00" },
  orderings: [
    { title: "Date, la plus récente en premier", name: "dateDesc", by: [{ field: "date", direction: "desc" }] },
    { title: "Date, la plus ancienne en premier", name: "dateAsc", by: [{ field: "date", direction: "asc" }] },
  ],
  preview: {
    select: { title: "nom", date: "date", media: "affiche", aConfirmer: "aConfirmer" },
    prepare({ title, date, media, aConfirmer }) {
      const jour = dateEnToutesLettres(date as string | undefined);
      return { title: title as string, subtitle: aConfirmer === true ? `${jour}, à confirmer` : jour, media };
    },
  },
});
