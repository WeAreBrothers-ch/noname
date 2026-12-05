/* Une affiche d'une soirée passée qui n'a pas été saisie comme soirée (les
   soirées passées avec affiche rejoignent les archives d'elles-mêmes). */

import { ImagesIcon } from "@sanity/icons/Images";
import { defineField, defineType } from "sanity";
import { champAffiche, dateEnToutesLettres } from "./champs.ts";

export const archive = defineType({
  name: "archive",
  title: "Affiche d’archive",
  type: "document",
  icon: ImagesIcon,
  fields: [
    defineField({
      name: "nom",
      title: "Nom de la soirée",
      type: "string",
      validation: (rule) => rule.required().error("Donner le nom de la soirée."),
    }),
    defineField({
      name: "date",
      type: "date",
      options: { dateFormat: "DD.MM.YYYY" },
      validation: (rule) => rule.required().error("Choisir la date de la soirée."),
    }),
    champAffiche(true, false),
  ],
  orderings: [{ title: "Date, la plus récente en premier", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: {
    select: { title: "nom", date: "date", media: "affiche" },
    prepare({ title, date, media }) {
      return { title: title as string, subtitle: dateEnToutesLettres(date as string | undefined), media };
    },
  },
});
