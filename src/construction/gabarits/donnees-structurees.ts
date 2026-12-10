/* Les données structurées (schema.org) lues par les moteurs de recherche :
   le club et ses soirées confirmées. Rien d'inventé : les horaires et les
   soirées encore « à confirmer » n'y figurent pas. */

import { finDeNuit, instantLausanne } from "../../commun/dates.ts";
import type { Reglages, Soiree } from "../../commun/types.ts";
import { idDeSoiree } from "./carres-nuits.ts";

const JOURS_SCHEMA = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

function lieu(reglages: Reglages): Record<string, unknown> {
  return {
    "@type": "PostalAddress",
    streetAddress: reglages.adresse.rue,
    postalCode: reglages.adresse.npa,
    addressLocality: reglages.adresse.ville,
    addressCountry: "CH",
  };
}

function evenement(soiree: Soiree, reglages: Reglages, url: string): Record<string, unknown> {
  const fermeture = finDeNuit(soiree.date, soiree.ouverture, soiree.fermeture);
  return {
    "@type": "Event",
    name: soiree.nom,
    startDate: instantLausanne(soiree.date, soiree.ouverture).toISOString(),
    endDate: fermeture.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "NightClub", name: "No Name", address: lieu(reglages) },
    url: `${url}infos/#${idDeSoiree(soiree.id)}`,
    ...(soiree.description === undefined ? {} : { description: soiree.description }),
    ...(soiree.affiche === undefined ? {} : { image: soiree.affiche.url }),
    ...(soiree.entree?.libre ? { isAccessibleForFree: true } : {}),
    ...(soiree.entree?.prix === undefined ? {} : { offers: { "@type": "Offer", price: soiree.entree.prix, priceCurrency: "CHF", url: soiree.billetterie ?? url } }),
  };
}

export function donneesStructurees(reglages: Reglages, soirees: readonly Soiree[], url: string): string {
  const club: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "NightClub",
    name: "No Name",
    url,
    address: lieu(reglages),
    telephone: reglages.telephones[0]?.numero,
    email: reglages.email,
    sameAs: [`https://www.instagram.com/${reglages.instagram}/`],
    ...(reglages.horairesAConfirmer ? {} : {
      openingHoursSpecification: reglages.horaires.map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: JOURS_SCHEMA[h.jour - 1],
        opens: h.ouverture,
        closes: h.fermeture,
      })),
    }),
    event: soirees.filter((s) => !s.aConfirmer).map((s) => evenement(s, reglages, url)),
  };
  /* Aucun « < » brut dans la balise script : un nom de soirée ne peut pas la fermer. */
  return JSON.stringify(club).replace(/</g, "\\u003c");
}
