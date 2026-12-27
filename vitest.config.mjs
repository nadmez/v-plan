import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js", "tests/**/*.test.ts"],
    env: {
      DATABASE_URL: "postgres://vplan:vplan@127.0.0.1:54329/vplan_test",
    },
  },
});
