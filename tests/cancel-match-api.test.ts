import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { databaseUrl, dbConfig } from "../server/db/config";
import {
  closeAccountPool,
  createAccount,
  type Account,
} from "./helpers/accounts";
import {
  bearer,
  openSession,
  requestJson,
  sendHttp,
  type ApiResult,
  type Send,
} from "./helpers/api";
import {
  alterMatch,
  closeMatchPool,
  createMatch,
  getMatch,
  hoursFromNow,
  matchFrom,
  storedMatches,
  type Match,
} from "./helpers/matches";
import {
  addRegistration,
  closeRegistrationPool,
  storedRegistrations,
} from "./helpers/registrations";

type Player = Account & { token: string };

const pool = new Pool({
  connectionString: databaseUrl(dbConfig.testDatabase),
});

let send: Send;
let owner: Player;
let main: Player;
let reserve: Player;
let offered: Player;
let stranger: Player;
let match: Match;

async function newPlayer(): Promise<Player> {
  const account = await createAccount();
  const { token } = await openSession(send, account);
  return { ...account, token };
}

beforeAll(async () => {
  const { app } = await import("../server/app");
  send = (path, init) => app.request(path, init);
  [owner, main, reserve, offered, stranger] = await Promise.all(
    Array.from({ length: 5 }, newPlayer)
  );
}, 30_000);

beforeEach(async () => {
  match = await createMatch(send, owner.token);
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  const { authPool } = await import("../lib/auth");
  await Promise.all([
    closeAccountPool(),
    closeMatchPool(),
    closeRegistrationPool(),
    pool.end(),
    authPool.end(),
  ]);
});

function cancel(
  token: string | null = owner.token,
  id: string = match.id,
  via: Send = send
): Promise<ApiResult> {
  return requestJson(via, `/api/matches/${id}/cancel`, {
    method: "POST",
    headers: token === null ? {} : bearer(token),
  });
}

function canceledAtFrom(result: ApiResult): string {
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  const returned = matchFrom(result);
  expect(returned.id).toBe(match.id);
  expect(typeof returned.canceledAt).toBe("string");
  expect(Number.isNaN(Date.parse(returned.canceledAt!))).toBe(false);
  return returned.canceledAt!;
}

async function registerEveryone(): Promise<void> {
  const confirmedAt = new Date(Date.now() - 60_000);
  await addRegistration(match.id, main.email, { status: "main", confirmedAt });
  await addRegistration(match.id, reserve.email, {
    status: "reserve",
    confirmedAt,
  });
  await addRegistration(match.id, offered.email, {
    status: "offer",
    confirmedAt,
    offerExpiresAt: new Date(Date.now() + 15 * 60_000),
  });
}

async function snapshot() {
  const { rows } = await pool.query(`SELECT * FROM "match" WHERE id = $1`, [
    match.id,
  ]);
  return {
    matches: rows,
    registrations: await storedRegistrations(match.id),
  };
}

async function expectRejected(
  result: ApiResult,
  before: Awaited<ReturnType<typeof snapshot>>,
  status: number,
  error?: string
): Promise<void> {
  if (error === undefined) {
    expect(result.status).toBe(status);
  } else {
    expect(result).toEqual({ status, body: { error } });
  }
  expect(await snapshot()).toEqual(before);
  const read = await getMatch(send, owner.token, match.id);
  expect(read.status).toBe(200);
  expect(matchFrom(read).canceledAt).toBeNull();
}

describe("POST /api/matches/:id/cancel", () => {
  it("cancels the owner's future match and shows the same time to every account", async () => {
    const before = Date.now();

    const result = await cancel();

    const canceledAt = canceledAtFrom(result);
    expect(matchFrom(result)).toEqual({ ...match, canceledAt });
    expect(Date.parse(canceledAt)).toBeGreaterThanOrEqual(before - 1000);
    expect(Date.parse(canceledAt)).toBeLessThanOrEqual(Date.now() + 1000);

    expect(await getMatch(send, owner.token, match.id)).toEqual({
      status: 200,
      body: { match: { ...match, canceledAt, isOwner: true } },
    });
    expect(await getMatch(send, stranger.token, match.id)).toEqual({
      status: 200,
      body: { match: { ...match, canceledAt, isOwner: false } },
    });
    const stored = (await storedMatches(owner.email)).find(
      (item) => item.id === match.id
    );
    expect(stored?.canceledAt).toBeInstanceOf(Date);
    expect(
      Math.abs(stored!.canceledAt!.getTime() - Date.parse(canceledAt))
    ).toBeLessThan(1000);
  });

  it("cancels a future match whose leave deadline has passed", async () => {
    await alterMatch(match.id, { leaveDeadline: hoursFromNow(-1) });

    canceledAtFrom(await cancel());
  });

  it.each([
    ["before the start", false],
    ["after the start", true],
  ])(
    "keeps the first cancellation time when repeated %s",
    async (_case, started) => {
      const first = canceledAtFrom(await cancel());

      if (started) {
        await alterMatch(match.id, {
          startsAt: hoursFromNow(-1),
          leaveDeadline: hoursFromNow(-2),
        });
      } else {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(Date.now() + 60_000));
      }

      expect(canceledAtFrom(await cancel())).toBe(first);
      const read = await getMatch(send, owner.token, match.id);
      expect(matchFrom(read).canceledAt).toBe(first);
    }
  );

  it("preserves every registration and still lists them for the owner", async () => {
    await registerEveryone();
    const before = await storedRegistrations(match.id);
    const path = `/api/matches/${match.id}/participants`;
    const listBefore = await requestJson(send, path, {
      headers: bearer(owner.token),
    });
    expect(listBefore.status).toBe(200);

    canceledAtFrom(await cancel());

    expect(await storedRegistrations(match.id)).toEqual(before);
    expect(
      await requestJson(send, path, { headers: bearer(owner.token) })
    ).toEqual(listBefore);
  });

  it("prevents updating the canceled match", async () => {
    canceledAtFrom(await cancel());
    const before = await snapshot();

    const result = await requestJson(send, `/api/matches/${match.id}`, {
      method: "PATCH",
      headers: bearer(owner.token),
      body: { venue: "Kadıköy Salonu", startsAt: match.startsAt },
    });

    expect(result).toEqual({ status: 409, body: { error: "match_canceled" } });
    expect(await snapshot()).toEqual(before);
  });

  it("returns the same cancellation time to two concurrent requests", async () => {
    const client = await pool.connect();
    let requests: Promise<ApiResult[]> | undefined;
    try {
      await client.query("BEGIN");
      await client.query(`SELECT id FROM "match" WHERE id = $1 FOR UPDATE`, [
        match.id,
      ]);
      const { rows } = await client.query<{ pid: number }>(
        "SELECT pg_backend_pid() AS pid"
      );
      const pid = rows[0].pid;
      let finished = 0;
      requests = Promise.all(
        [0, 1].map(async () => {
          try {
            return await cancel(owner.token, match.id, sendHttp);
          } finally {
            finished += 1;
          }
        })
      );

      // Hold the row until both requests overlap, unless a request ends early.
      const deadline = Date.now() + 3000;
      while (Date.now() < deadline && finished === 0) {
        const waiting = await pool.query<{ count: number }>(
          `WITH RECURSIVE blocked AS (
             SELECT pid FROM pg_stat_activity
             WHERE $1 = ANY(pg_blocking_pids(pid))
             UNION
             SELECT a.pid FROM pg_stat_activity a
             JOIN blocked b ON b.pid = ANY(pg_blocking_pids(a.pid))
           )
           SELECT count(*)::int AS count FROM blocked`,
          [pid]
        );
        if (waiting.rows[0].count >= 2) break;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }

    const results = await requests!;
    const times = results.map(canceledAtFrom);
    expect(times[1]).toBe(times[0]);
    const read = await getMatch(send, owner.token, match.id);
    expect(matchFrom(read).canceledAt).toBe(times[0]);
  });
});

describe("cancellation access and match state", () => {
  it.each([
    ["no session", null],
    ["an invalid token", "gecersiz-belirtec"],
  ])("returns 401 with %s", async (_case, token) => {
    const before = await snapshot();

    await expectRejected(await cancel(token), before, 401);

    // The same request from the owner succeeds.
    canceledAtFrom(await cancel());
  });

  it.each(["stranger", "registered player"])(
    "refuses a %s and leaves the match unchanged",
    async (kind) => {
      await registerEveryone();
      const before = await snapshot();
      const player = kind === "stranger" ? stranger : main;

      await expectRejected(
        await cancel(player.token),
        before,
        403,
        "not_match_owner"
      );
    }
  );

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("returns match_not_found: %s id", async (_case, id) => {
    const before = await snapshot();

    await expectRejected(
      await cancel(owner.token, id),
      before,
      404,
      "match_not_found"
    );
  });

  it.each([
    ["after the start", -60 * 60 * 1000],
    ["at the exact start time", 0],
  ])("refuses a match %s and leaves it unchanged", async (_case, offset) => {
    const now = new Date();
    await alterMatch(match.id, {
      startsAt: new Date(now.getTime() + offset).toISOString(),
      leaveDeadline: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
    });
    await registerEveryone();
    const before = await snapshot();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);

    const result = await cancel();

    vi.useRealTimers();
    await expectRejected(result, before, 409, "match_started");
  });
});
