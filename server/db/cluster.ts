import EmbeddedPostgres from "embedded-postgres";

import { dbConfig } from "./config";

export function createCluster(): EmbeddedPostgres {
  return new EmbeddedPostgres({
    databaseDir: dbConfig.dataDir,
    user: dbConfig.user,
    password: dbConfig.password,
    port: dbConfig.port,
    persistent: true,
    autoRehydrateSymlinks: true,
  });
}
