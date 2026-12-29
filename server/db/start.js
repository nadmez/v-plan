import { existsSync } from "node:fs";
import { dbConfig } from "./config.js";
import { createCluster } from "./cluster.js";
const cluster = createCluster();
if (!existsSync(`${dbConfig.dataDir}/PG_VERSION`)) {
  await cluster.initialise();
}
await cluster.start();
for (const database of [dbConfig.database, dbConfig.testDatabase]) {
  try {
    await cluster.createDatabase(database);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes("already exists")) {
      throw error;
    }
  }
}
console.log(
  `PostgreSQL ready on ${dbConfig.host}:${dbConfig.port} (${dbConfig.database}, ${dbConfig.testDatabase})`
);
