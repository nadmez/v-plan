export const dbConfig = {
  host: "127.0.0.1",
  port: 54329,
  user: "vplan",
  password: "vplan",
  database: "vplan",
  testDatabase: "vplan_test",
  dataDir: "data/db",
} as const;

export function databaseUrl(database: string = dbConfig.database): string {
  return `postgres://${dbConfig.user}:${dbConfig.password}@${dbConfig.host}:${dbConfig.port}/${database}`;
}
