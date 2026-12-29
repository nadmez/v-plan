import { randomUUID } from "node:crypto";
import type { Pool } from "pg";

import { databaseUrl, dbConfig } from "../../server/db/config";

export type Account = { email: string; password: string; authName: string };

/** Imports the sign-up instance only when it is sure to use the test database. */
async function loadSeedAuth() {
  if (process.env.DATABASE_URL !== databaseUrl(dbConfig.testDatabase)) {
    throw new Error("Tests must create accounts in the test database");
  }
  return (await import("../../lib/auth-seed")).auth;
}

/** Creates a new account that belongs to the calling test only. */
export async function createAccount(): Promise<Account> {
  const auth = await loadSeedAuth();
  const account = {
    email: `test-${randomUUID()}@vplan.local`,
    password: "Deneme1234",
    authName: "Kimlik Adı",
  };
  await auth.api.signUpEmail({
    body: {
      name: account.authName,
      email: account.email,
      password: account.password,
    },
  });
  return account;
}

/** Call in afterAll of every file that uses createAccount. */
export async function closeAccountPool(): Promise<void> {
  const auth = await loadSeedAuth();
  await (auth.options.database as Pool).end();
}
