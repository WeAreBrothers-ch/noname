/* Un rendez-vous qui revient (chaque vendredi, le 2e jeudi du mois…). Le site
   écrit la règle en français à partir de la fréquence, du rang et du jour. */

import { SyncIcon } from "@sanity/icons/Sync";
import { defineField, defineType } from "sanity";
import { champAConfirmer, champDescription, champHeure, champJour, champPhoto, champsEntree, LISTE_JOURS } from "./champs.ts";

const RANGS = [
  { title: "1er", value: "1" },
  { title: "2e", value: "2" },
  { title: "3e", value: "3" },
  { title: "4e", value: "4" },
  { title: "dernier", value: "dernier" },
];

type Parent = { frequence?: string } | undefined;

export const rendezVous = defineType({
  name: "rendezVous",
  title: "Rendez-vous régulier",
  type: "document",
  icon: SyncIcon,
  fields: [
    defineField({
      name: "nom",
      type: "string",
      validation: (rule) => [rule.required().error("Donner un nom au rendez-vous."), rule.max(80).error("80 signes au plus.")],
    }),
    defineField({
      name: "frequence",
      title: "Fréquence",
      type: "string",
      options: {
        list: [
          { title: "Chaque semaine", value: "hebdomadaire" },
          { title: "Une fois par mois", value: "mensuelle" },
        ],
        layout: "radio",
      },
      initialValue: "hebdomadaire",
      validation: (rule) => rule.required().error("Choisir la fréquence."),
    }),
    defineField({
      name: "rang",
      title: "Quel … du mois",
      description: "Par exemple « 2e » pour « le 2e jeudi du mois ».",
      type: "string",
      options: { list: RANGS, layout: "radio", direction: "horizontal" },
      hidden: ({ parent }) => (parent as Parent)?.frequence !== "mensuelle",
      validation: (rule) =>
        rule.custom((rang, contexte) =>
          (contexte.parent as Parent)?.frequence === "mensuelle" && rang === undefined ? "Choisir le rang dans le mois." : true,
        ),
    }),
    champJour,
    champHeure("ouverture", "Début", true),
    champHeure("fermeture", "Fin", false),
    ...champsEntree,
    defineField({
      name: "lien",
      title: "Site de l’organisateur",
      type: "url",
      validation: (rule) => rule.uri({ scheme: ["https", "http"] }).error("Une adresse web complète, qui commence par https://"),
    }),
    champDescription,
    champPhoto("photo", "Photo", "Une photo de ce rendez-vous au club."),
    defineField({
      name: "actif",
      title: "Affiché sur le site",
      description: "Décocher pour retirer ce rendez-vous du site sans l’effacer.",
      type: "boolean",
      initialValue: true,
    }),
    champAConfirmer,
  ],
  preview: {
    select: { title: "nom", frequence: "frequence", rang: "rang", jour: "jour", actif: "actif" },
    prepare({ title, frequence, rang, jour, actif }) {
      const nomJour = LISTE_JOURS.find((j) => j.value === jour)?.title ?? "jour à choisir";
      const rangTexte = RANGS.find((r) => r.value === rang)?.title ?? "…";
      const regle = frequence === "mensuelle" ? `le ${rangTexte} ${nomJour} du mois` : `chaque ${nomJour}`;
      return { title: title as string, subtitle: actif === false ? `${regle}, masqué` : regle };
    },
  },
});
