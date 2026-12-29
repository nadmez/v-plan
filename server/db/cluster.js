import EmbeddedPostgres from "embedded-postgres";
import { dbConfig } from "./config.js";
export function createCluster() {
  return new EmbeddedPostgres({
    databaseDir: dbConfig.dataDir,
    user: dbConfig.user,
    password: dbConfig.password,
    port: dbConfig.port,
    persistent: true,
    autoRehydrateSymlinks: true,
  });
}
