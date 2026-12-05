/* L'ordre du menu de gauche : ce que le club modifie le plus souvent d'abord. */

import type { StructureResolver } from "sanity/structure";

export const structure: StructureResolver = (S) =>
  S.list()
    .id("__root__")
    .title("Contenu")
    .items([
      S.listItem()
        .id("soirees")
        .title("Soirées")
        .schemaType("soiree")
        .child(S.documentTypeList("soiree").title("Soirées").defaultOrdering([{ field: "date", direction: "desc" }])),
      S.documentTypeListItem("rendezVous").title("Rendez-vous réguliers"),
      S.listItem()
        .id("archives")
        .title("Affiches d’archives")
        .schemaType("archive")
        .child(S.documentTypeList("archive").title("Affiches d’archives").defaultOrdering([{ field: "date", direction: "desc" }])),
      S.divider(),
      S.listItem().singleton("reglages"),
    ]);
