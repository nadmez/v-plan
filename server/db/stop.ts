import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

import { dbConfig } from "./config";

const require = createRequire(import.meta.resolve("embedded-postgres"));
const platform = process.platform === "win32" ? "windows" : process.platform;
const platformEntry = require.resolve(
  `@embedded-postgres/${platform}-${process.arch}`
);
const { pg_ctl: pgCtl } = await import(pathToFileURL(platformEntry).href);

const result = spawnSync(
  pgCtl,
  ["-D", dbConfig.dataDir, "stop", "-m", "fast", "-w"],
  {
    encoding: "utf8",
  }
);

if (result.error) {
  throw new Error("Could not run PostgreSQL stop", { cause: result.error });
}

if (result.status !== 0) {
  const detail = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  throw new Error(detail || "PostgreSQL stop failed");
}

console.log("PostgreSQL stopped");
