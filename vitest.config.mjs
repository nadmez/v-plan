import { defineConfig } from "vitest/config";

import { databaseUrl, dbConfig } from "./server/db/config.js";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js", "tests/**/*.test.jsx"],
    globalSetup: "./scripts/vitest-api.mjs",
    setupFiles: "./scripts/vitest-env.mjs",
    env: {
      DATABASE_URL: databaseUrl(dbConfig.testDatabase),
    },
  },
});
