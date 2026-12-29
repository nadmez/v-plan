import { randomUUID } from "node:crypto";
import { Pool } from "pg";

import { databaseUrl, dbConfig } from "../../server/db/config";
import { createAccount, type Account } from "./accounts";
import { openSession, putDisplayName, type Send } from "./api";

export type RegistrationStatus = "main" | "reserve" | "offer";

export type NewRegistration = {
  status: RegistrationStatus;
  confirmedAt: Date;
  offerExpiresAt?: Date;
};

export type NewPlayer = NewRegistration & { displayName: string };

/** `id` is the registration id. */
export type RegisteredPlayer = Account & NewPlayer & { id: string };

export type StoredRegistration = {
  id: string;
  userId: string;
  status: RegistrationStatus;
  confirmedAt: Date;
  offerExpiresAt: Date | null;
};

// Always the test database, whatever DATABASE_URL says. Connects on first use.
const pool = new Pool({
  connectionString: databaseUrl(dbConfig.testDatabase),
});

/** Call in afterAll of every file that uses the SQL helpers below. */
export function closeRegistrationPool(): Promise<void> {
  return pool.end();
}

/** Registers an existing account by SQL and returns the registration id. */
export async function addRegistration(
  matchId: string,
  email: string,
  { status, confirmedAt, offerExpiresAt }: NewRegistration
): Promise<string> {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO match_registration
       (id, match_id, user_id, status, confirmed_at, offer_expires_at)
     VALUES
       ($1, $2, (SELECT id FROM "user" WHERE email = $3), $4, $5, $6)`,
    [id, matchId, email, status, confirmedAt, offerExpiresAt ?? null]
  );
  return id;
}

/** Creates an account and saves its display name through the API. */
export async function createNamedAccount(
  send: Send,
  displayName: string
): Promise<Account> {
  const account = await createAccount();
  const { token } = await openSession(send, account);
  const { status } = await putDisplayName(send, token, displayName);
  if (status !== 200) {
    throw new Error(`Test display name failed with status ${status}`);
  }
  return account;
}

/** Registers a new named account for each player, inserted in this order. */
export async function registerPlayers(
  send: Send,
  matchId: string,
  players: NewPlayer[]
): Promise<RegisteredPlayer[]> {
  const accounts = await Promise.all(
    players.map(({ displayName }) => createNamedAccount(send, displayName))
  );
  const registered: RegisteredPlayer[] = [];
  for (const [index, player] of players.entries()) {
    const account = accounts[index];
    const id = await addRegistration(matchId, account.email, player);
    registered.push({ ...account, ...player, id });
  }
  return registered;
}

/** Reads every registration of a match, ordered by registration id. */
export async function storedRegistrations(
  matchId: string
): Promise<StoredRegistration[]> {
  const { rows } = await pool.query<StoredRegistration>(
    `SELECT id, user_id AS "userId", status, confirmed_at AS "confirmedAt",
            offer_expires_at AS "offerExpiresAt"
     FROM match_registration
     WHERE match_id = $1
     ORDER BY id`,
    [matchId]
  );
  return rows;
}
