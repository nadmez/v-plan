import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Pool } from "pg";

/** Creates the missing application tables. Needs the Better Auth tables. */
export async function migrateAppTables(pool: Pool): Promise<void> {
  const schema = await readFile(new URL("./schema.sql", import.meta.url), {
    encoding: "utf8",
  });
  await pool.query(schema);
}

const isScript = process.argv[1] === fileURLToPath(import.meta.url);

if (isScript) {
  // Loaded here because lib/auth reads the database URL when it is imported.
  await import("../load-env");
  const { authPool } = await import("../../lib/auth");
  try {
    await migrateAppTables(authPool);
    console.log("application tables ready");
  } finally {
    await authPool.end();
  }
}
