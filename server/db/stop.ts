import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

import { dbConfig } from "./config";

const require = createRequire(import.meta.url);
const platformPackage = `@embedded-postgres/${process.platform}-${process.arch}`;
const pgCtl = path.join(
  path.dirname(require.resolve(`${platformPackage}/package.json`)),
  "native/bin/pg_ctl"
);

const result = spawnSync(
  pgCtl,
  ["-D", dbConfig.dataDir, "stop", "-m", "fast"],
  {
    encoding: "utf8",
  }
);

if (result.status !== 0) {
  const detail = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  throw new Error(detail || "PostgreSQL stop failed");
}

console.log("PostgreSQL stopped");
