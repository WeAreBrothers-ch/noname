/* Les réglages du club : une seule fiche (adresse, téléphones, horaires
   habituels). Les horaires décident aussi de la date écrite sur le mur quand
   aucune soirée n'est annoncée. */

import { CogIcon } from "@sanity/icons/Cog";
import { defineArrayMember, defineField, defineType } from "sanity";
import { champHeure, champJour, champPhoto, LISTE_JOURS } from "./champs.ts";

const MOTIF_TELEPHONE = /^\+?[\d\s.]{9,20}$/;
const MESSAGE_TELEPHONE = "Un numéro de téléphone, en chiffres et espaces (ex. 077 410 19 91).";

export const reglages = defineType({
  name: "reglages",
  title: "Réglages du club",
  type: "document",
  icon: CogIcon,
  fields: [
    defineField({
      name: "adresse",
      type: "object",
      options: { columns: 3 },
      fields: [
        defineField({ name: "rue", type: "string", validation: (rule) => rule.required().error("Indiquer la rue.") }),
        defineField({ name: "npa", title: "NPA", type: "string", validation: (rule) => rule.required().regex(/^\d{4}$/).error("Quatre chiffres.") }),
        defineField({ name: "ville", type: "string", validation: (rule) => rule.required().error("Indiquer la ville.") }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "telephones",
      title: "Téléphones",
      description: "Dans l’ordre où ils doivent apparaître sur le site.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "telephone",
          fields: [
            defineField({ name: "numero", title: "Numéro", type: "string", validation: (rule) => rule.required().regex(MOTIF_TELEPHONE).error(MESSAGE_TELEPHONE) }),
            defineField({ name: "libelle", title: "Précision", description: "Par exemple « le soir » ou « réservations ».", type: "string" }),
          ],
          preview: { select: { title: "numero", subtitle: "libelle" } },
        }),
      ],
    }),
    defineField({
      name: "telephoneReservation",
      title: "Téléphone pour réserver",
      description: "Le numéro du lien « Réserver » en haut du site.",
      type: "string",
      validation: (rule) => rule.required().regex(MOTIF_TELEPHONE).error(MESSAGE_TELEPHONE),
    }),
    defineField({
      name: "email",
      title: "E-mail",
      type: "string",
      validation: (rule) => rule.required().email().error("Une adresse e-mail valide."),
    }),
    defineField({
      name: "instagram",
      title: "Compte Instagram",
      description: "Le nom du compte, sans @ (ex. chauderon18).",
      type: "string",
      validation: (rule) => rule.required().regex(/^@?[A-Za-z0-9._]{1,30}$/).error("Lettres, chiffres, points et tirets bas seulement."),
    }),
    defineField({
      name: "horaires",
      title: "Horaires habituels",
      description: "Un jour par ligne. Une fermeture plus tôt que l’ouverture (22h → 04h) veut dire le lendemain matin.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "horaire",
          fields: [champJour, champHeure("ouverture", "Ouverture", true), champHeure("fermeture", "Fermeture", true)],
          preview: {
            select: { jour: "jour", ouverture: "ouverture", fermeture: "fermeture" },
            prepare({ jour, ouverture, fermeture }) {
              const nom = LISTE_JOURS.find((j) => j.value === jour)?.title ?? "Jour à choisir";
              return { title: nom.charAt(0).toUpperCase() + nom.slice(1), subtitle: `${String(ouverture ?? "…")} → ${String(fermeture ?? "…")}` };
            },
          },
        }),
      ],
      validation: (rule) =>
        rule.custom((horaires) => {
          const jours = (horaires as Array<{ jour?: number }> | undefined)?.map((h) => h.jour) ?? [];
          return new Set(jours).size === jours.length ? true : "Chaque jour ne doit apparaître qu’une fois.";
        }),
    }),
    defineField({
      name: "horairesAConfirmer",
      title: "Horaires à confirmer",
      description: "Coché, le site affiche « À confirmer avec le club » sous les horaires. À décocher une fois les horaires vérifiés.",
      type: "boolean",
      initialValue: false,
    }),
    champPhoto("photoLieu", "Photo du lieu", "La porte du Chauderon 18 ou la salle : elle accompagne l’adresse, dans Venir."),
  ],
  preview: { prepare: () => ({ title: "Réglages du club" }) },
});
