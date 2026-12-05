import { frFRLocale } from "@sanity/locale-fr-fr";
import { defineConfig, defineSingleton } from "sanity";
import { structureTool } from "sanity/structure";
import { projet } from "./projet.ts";
import { typesDeContenu } from "./schemas/index.ts";
import { structure } from "./structure.ts";

export default defineConfig({
  name: "noname",
  title: "No Name",
  projectId: projet.id,
  dataset: projet.dataset,
  plugins: [structureTool({ structure }), frFRLocale()],
  schema: { types: typesDeContenu },
  document: {
    singletons: [defineSingleton({ documentId: "reglages", schemaType: "reglages", title: "Réglages du club" })],
  },
});
