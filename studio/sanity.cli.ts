import { defineCliConfig } from "sanity/cli";
import { projet } from "./projet.ts";

export default defineCliConfig({
  api: { projectId: projet.id, dataset: projet.dataset },
  studioHost: "noname-chauderon18",
  deployment: { autoUpdates: true },
});
