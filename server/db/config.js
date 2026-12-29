export const dbConfig = {
  host: "127.0.0.1",
  port: 54329,
  user: "vplan",
  password: "vplan",
  database: "vplan",
  testDatabase: "vplan_test",
  dataDir: "data/db",
};
export function databaseUrl(database = dbConfig.database) {
  return `postgres://${dbConfig.user}:${dbConfig.password}@${dbConfig.host}:${dbConfig.port}/${database}`;
}
