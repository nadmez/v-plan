import { defineConfig } from "vitest/config";

import { databaseUrl, dbConfig } from "./server/db/config.ts";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js", "tests/**/*.test.ts"],
    globalSetup: "./scripts/vitest-api.mjs",
    setupFiles: "./scripts/vitest-env.mjs",
    env: {
      DATABASE_URL: databaseUrl(dbConfig.testDatabase),
    },
  },
});
