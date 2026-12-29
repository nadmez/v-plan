import { randomUUID } from "node:crypto";
import { Pool } from "pg";

import { databaseUrl, dbConfig } from "../../server/db/config";
import { bearer, requestJson, type ApiResult, type Send } from "./api";

export type Match = {
  id: string;
  venue: string;
  startsAt: string;
  leaveDeadline: string;
  mainCapacity: number;
  reserveCapacity: number;
  canceledAt: string | null;
  isOwner: boolean;
};

export type PublishBody = {
  requestId: string;
  venue: string;
  startsAt: string;
  leaveDeadline: string;
};

export type StoredMatch = {
  id: string;
  venue: string;
  startsAt: Date;
  leaveDeadline: Date;
  canceledAt: Date | null;
};

// Always the test database, whatever DATABASE_URL says. Connects on first use.
const pool = new Pool({
  connectionString: databaseUrl(dbConfig.testDatabase),
});

/** Call in afterAll of every file that uses the SQL helpers below. */
export function closeMatchPool(): Promise<void> {
  return pool.end();
}

/** ISO time relative to now; a negative value is in the past. */
export function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

/** A valid body with a new requestId, starting in 48 hours. */
export function publishBody(overrides: Partial<PublishBody> = {}): PublishBody {
  return {
    requestId: randomUUID(),
    venue: "Merkez Spor Salonu",
    startsAt: hoursFromNow(48),
    leaveDeadline: hoursFromNow(24),
    ...overrides,
  };
}

/** Sends any body, so tests can also publish invalid ones. */
export function publishMatch(
  send: Send,
  token: string,
  body: unknown
): Promise<ApiResult> {
  return requestJson(send, "/api/matches", {
    method: "POST",
    headers: bearer(token),
    body,
  });
}

export function getMatch(
  send: Send,
  token: string,
  id: string
): Promise<ApiResult> {
  return requestJson(send, `/api/matches/${id}`, { headers: bearer(token) });
}

/** Check the status first: an error response has no match. */
export function matchFrom({ body }: ApiResult): Match {
  return (body as { match: Match }).match;
}

/** Publishes a new match as test setup and throws unless it was created. */
export async function createMatch(
  send: Send,
  token: string,
  overrides: Partial<PublishBody> = {}
): Promise<Match> {
  const result = await publishMatch(send, token, publishBody(overrides));
  if (result.status !== 201) {
    throw new Error(`Test publish failed with status ${result.status}`);
  }
  return matchFrom(result);
}

/** Reads the matches of one account by SQL; use the length to count them. */
export async function storedMatches(
  ownerEmail: string
): Promise<StoredMatch[]> {
  const { rows } = await pool.query<StoredMatch>(
    `SELECT id, venue, starts_at AS "startsAt",
            leave_deadline AS "leaveDeadline", canceled_at AS "canceledAt"
     FROM "match"
     WHERE owner_id = (SELECT id FROM "user" WHERE email = $1)
     ORDER BY created_at`,
    [ownerEmail]
  );
  return rows;
}

/** Changes times by SQL, for example to make a match started or canceled. */
export async function alterMatch(
  id: string,
  times: { startsAt?: string; leaveDeadline?: string; canceledAt?: string }
): Promise<void> {
  const { rowCount } = await pool.query(
    `UPDATE "match" SET
       starts_at = COALESCE($2, starts_at),
       leave_deadline = COALESCE($3, leave_deadline),
       canceled_at = COALESCE($4, canceled_at)
     WHERE id = $1`,
    [id, times.startsAt, times.leaveDeadline, times.canceledAt]
  );
  if (rowCount !== 1) {
    throw new Error("Test match to alter was not found");
  }
}
