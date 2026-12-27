import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "erik-travel-atlas",
    compatibilityDate: "2026-12-27",
    workersDev: true,
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
