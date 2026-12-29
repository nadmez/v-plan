import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import {
  afterAll,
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
const base = Date.parse("2099-01-10T19:30:00.000Z");

/** Hours relative to the original start of the match. */
function at(hours: number): string {
  return new Date(base + hours * 60 * 60 * 1000).toISOString();
}

let send: Send;
let owner: Player;
let main: Player;
let reserve: Player;
let offered: Player;
let otherOffered: Player;
let match: Match;

async function newPlayer(): Promise<Player> {
  const account = await createAccount();
  const { token } = await openSession(send, account);
  return { ...account, token };
}

beforeAll(async () => {
  const { app } = await import("../server/app");
  send = (path, init) => app.request(path, init);
  [owner, main, reserve, offered, otherOffered] = await Promise.all(
    Array.from({ length: 5 }, newPlayer)
  );
}, 30_000);

beforeEach(async () => {
  match = await createMatch(send, owner.token, {
    startsAt: at(0),
    leaveDeadline: at(-30),
  });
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

function update(
  body: unknown,
  token: string | null = owner.token,
  id: string = match.id
): Promise<ApiResult> {
  return requestJson(send, `/api/matches/${id}`, {
    method: "PATCH",
    headers: token === null ? {} : bearer(token),
    body,
  });
}

function change(fields: Record<string, unknown> = {}): Record<string, unknown> {
  return { venue: "Kadıköy Salonu", startsAt: at(-10), ...fields };
}

async function expectUpdated(
  result: ApiResult,
  expected: { venue?: string; startsAt: string; leaveDeadline: string }
): Promise<void> {
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  const returned = matchFrom(result);
  expect({
    ...returned,
    startsAt: new Date(returned.startsAt).toISOString(),
    leaveDeadline: new Date(returned.leaveDeadline).toISOString(),
  }).toEqual({
    ...match,
    venue: "Kadıköy Salonu",
    ...expected,
  });

  const read = await getMatch(send, owner.token, match.id);
  expect(read).toEqual({ status: 200, body: { match: returned } });
}

async function register(
  player: Player,
  status: "main" | "reserve" | "offer",
  offerExpiresAt?: string,
  matchId = match.id
): Promise<string> {
  return addRegistration(matchId, player.email, {
    status,
    confirmedAt: new Date(
      Date.now() - 60_000 - Math.floor(Math.random() * 1000)
    ),
    offerExpiresAt: offerExpiresAt ? new Date(offerExpiresAt) : undefined,
  });
}

async function registerEveryone(): Promise<void> {
  await register(main, "main");
  await register(reserve, "reserve");
  await register(offered, "offer", at(-2));
}

async function snapshot() {
  const matches = await pool.query(
    `SELECT * FROM "match"
     WHERE owner_id = (SELECT id FROM "user" WHERE email = $1)
     ORDER BY id`,
    [owner.email]
  );
  return {
    matches: matches.rows,
    registrations: await storedRegistrations(match.id),
  };
}

async function expectRejected(
  sendUpdate: () => Promise<ApiResult>,
  status: number,
  error?: string
): Promise<void> {
  await registerEveryone();
  const before = await snapshot();

  const result = await sendUpdate();

  if (error === undefined) {
    expect(result.status).toBe(status);
  } else {
    expect(result).toEqual({ status, body: { error } });
  }
  expect(await snapshot()).toEqual(before);
}

async function offerEnd(id: string): Promise<string | null> {
  const registration = (await storedRegistrations(match.id)).find(
    (item) => item.id === id
  );
  expect(registration).toBeDefined();
  return registration?.offerExpiresAt?.toISOString() ?? null;
}

describe("PATCH /api/matches/:id", () => {
  it("returns and stores the updated match with a trimmed venue", async () => {
    const result = await update(
      change({ venue: "  Kadıköy Salonu \n", startsAt: at(3) })
    );

    await expectUpdated(result, { startsAt: at(3), leaveDeadline: at(-27) });
    const { rows } = await pool.query(
      `SELECT venue FROM "match" WHERE id = $1`,
      [match.id]
    );
    expect(rows).toEqual([{ venue: "Kadıköy Salonu" }]);
  });

  it.each([
    ["later", 26.5],
    ["earlier", -5.25],
  ])(
    "shifts the leave deadline when the start moves %s",
    async (_case, delta) => {
      const result = await update(change({ startsAt: at(delta) }));

      await expectUpdated(result, {
        startsAt: at(delta),
        leaveDeadline: at(-30 + delta),
      });
    }
  );

  it.each([
    ["Z", "2099-01-10T19:30:00Z"],
    ["the same instant with an offset", "2099-01-10T22:30:00+03:00"],
  ])(
    "keeps the leave deadline when the start is unchanged (%s)",
    async (_case, startsAt) => {
      const result = await update(change({ startsAt }));

      await expectUpdated(result, { startsAt: at(0), leaveDeadline: at(-30) });
    }
  );

  it.each([
    ["a later start", 5],
    ["an earlier start", -5],
    ["the same start", 0],
  ])("stores an explicit leave deadline with %s", async (_case, delta) => {
    const result = await update(
      change({
        startsAt: at(delta),
        leaveDeadline: "2099-01-09T12:15:00+03:00",
      })
    );

    await expectUpdated(result, {
      startsAt: at(delta),
      leaveDeadline: "2099-01-09T09:15:00.000Z",
    });
  });

  it.each([
    ["an explicit past deadline", true],
    ["a deadline shifted into the past", false],
  ])(
    "accepts %s when the new start is in the future",
    async (_case, explicit) => {
      const startsAt = hoursFromNow(2);
      const past = hoursFromNow(-3);
      if (!explicit) {
        await alterMatch(match.id, {
          startsAt: hoursFromNow(48),
          leaveDeadline: hoursFromNow(24),
        });
        match = matchFrom(await getMatch(send, owner.token, match.id));
      }
      const expected = explicit
        ? past
        : new Date(
            Date.parse(match.leaveDeadline) +
              Date.parse(startsAt) -
              Date.parse(match.startsAt)
          ).toISOString();

      const result = await update(
        change({ startsAt, ...(explicit ? { leaveDeadline: past } : {}) })
      );

      await expectUpdated(result, { startsAt, leaveDeadline: expected });
    }
  );

  it("keeps the fixed capacity when the body sends other capacities", async () => {
    const result = await update(
      change({
        capacity: 30,
        mainCapacity: 20,
        reserveCapacity: 5,
        main_capacity: 20,
        reserve_capacity: 5,
      })
    );

    await expectUpdated(result, { startsAt: at(-10), leaveDeadline: at(-40) });
  });
});

describe("registrations and offers", () => {
  it("preserves every registration and its owner, status, and confirmation", async () => {
    await registerEveryone();
    const before = await storedRegistrations(match.id);

    const result = await update(change({ startsAt: at(4) }));

    expect(result.status).toBe(200);
    expect(await storedRegistrations(match.id)).toEqual(before);
  });

  it("shortens only the open offers that end after the new start", async () => {
    const late = await register(offered, "offer", at(-2));
    const early = await register(otherOffered, "offer", at(-12));
    const mainId = await register(main, "main", at(-1));
    const reserveId = await register(reserve, "reserve", at(-1));
    const another = await createMatch(send, owner.token, {
      startsAt: at(0),
      leaveDeadline: at(-30),
    });
    await register(offered, "offer", at(-2), another.id);
    const otherBefore = await storedRegistrations(another.id);
    const before = await storedRegistrations(match.id);

    const result = await update(change({ startsAt: at(-10) }));

    expect(result.status).toBe(200);
    expect(await offerEnd(late)).toBe(at(-10));
    expect(await offerEnd(early)).toBe(at(-12));
    const after = await storedRegistrations(match.id);
    expect(
      after.map(({ id, userId, status, confirmedAt }) => ({
        id,
        userId,
        status,
        confirmedAt,
      }))
    ).toEqual(
      before.map(({ id, userId, status, confirmedAt }) => ({
        id,
        userId,
        status,
        confirmedAt,
      }))
    );
    expect(await offerEnd(mainId)).toBe(at(-1));
    expect(await offerEnd(reserveId)).toBe(at(-1));
    expect(await storedRegistrations(another.id)).toEqual(otherBefore);
  });

  it("does not extend an offer when the start moves later", async () => {
    const offer = await register(offered, "offer", at(0));

    const result = await update(change({ startsAt: at(10) }));

    expect(result.status).toBe(200);
    expect(await offerEnd(offer)).toBe(at(0));
  });

  it("changes neither the match nor its registrations if an offer cannot be updated", async () => {
    await registerEveryone();
    const before = await snapshot();
    const name = `fail_offer_${randomUUID().replaceAll("-", "")}`;
    await pool.query(`
      CREATE FUNCTION ${name}() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'test offer update failure';
      END;
      $$;
      CREATE TRIGGER ${name} BEFORE UPDATE ON match_registration
      FOR EACH ROW WHEN (OLD.match_id = '${match.id}'::uuid)
      EXECUTE FUNCTION ${name}();
    `);
    try {
      const result = await update(change({ startsAt: at(-10) })).catch(
        (error: unknown) => ({ status: 500, body: String(error) })
      );

      expect(result.status).not.toBe(200);
      expect(await snapshot()).toEqual(before);
    } finally {
      await pool.query(`
        DROP TRIGGER IF EXISTS ${name} ON match_registration;
        DROP FUNCTION IF EXISTS ${name}();
      `);
    }

    // The same update succeeds once the offer can be changed.
    await expectUpdated(await update(change({ startsAt: at(-10) })), {
      startsAt: at(-10),
      leaveDeadline: at(-40),
    });
  });
});

describe("update access and match state", () => {
  it.each([
    ["no session", null],
    ["an invalid token", "gecersiz-belirtec"],
  ])("returns 401 with %s", async (_case, token) => {
    await expectRejected(() => update(change(), token), 401);

    // The same request from the owner succeeds.
    await expectUpdated(await update(change()), {
      startsAt: at(-10),
      leaveDeadline: at(-40),
    });
  });

  it("refuses an account that does not own the match", async () => {
    const stranger = await newPlayer();
    await createMatch(send, stranger.token);

    await expectRejected(
      () => update(change(), stranger.token),
      403,
      "not_match_owner"
    );
  });

  it("refuses a registered player who does not own the match", async () => {
    await expectRejected(
      () => update(change(), main.token),
      403,
      "not_match_owner"
    );
  });

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("returns match_not_found: %s id", async (_case, id) => {
    await expectRejected(
      () => update(change(), owner.token, id),
      404,
      "match_not_found"
    );
  });

  it("refuses a match that has started", async () => {
    await alterMatch(match.id, {
      startsAt: hoursFromNow(-1),
      leaveDeadline: hoursFromNow(-2),
    });

    await expectRejected(() => update(change()), 409, "match_started");
  });

  it("refuses a match at its exact start time", async () => {
    const start = new Date(Date.now() + 60_000);
    await alterMatch(match.id, {
      startsAt: start.toISOString(),
      leaveDeadline: hoursFromNow(-1),
    });
    await registerEveryone();
    const before = await snapshot();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(start);
    try {
      const result = await update(
        change({ startsAt: at(5), leaveDeadline: at(4) })
      );
      expect(result).toEqual({ status: 409, body: { error: "match_started" } });
    } finally {
      vi.useRealTimers();
    }
    expect(await snapshot()).toEqual(before);
  });

  it("refuses a canceled match", async () => {
    await alterMatch(match.id, { canceledAt: hoursFromNow(-1) });

    await expectRejected(() => update(change()), 409, "match_canceled");
  });
});

describe("update validation", () => {
  it.each<[string, string, Record<string, unknown>]>([
    ["venue_required", "missing venue", { venue: undefined }],
    ["venue_required", "numeric venue", { venue: 42 }],
    ["venue_required", "null venue", { venue: null }],
    ["venue_required", "empty venue", { venue: "" }],
    ["venue_required", "whitespace venue", { venue: " \t\n " }],
    ["starts_at_invalid", "missing start", { startsAt: undefined }],
    ["starts_at_invalid", "start that is not a time", { startsAt: "yarın" }],
    [
      "starts_at_invalid",
      "start on a day that does not exist",
      { startsAt: "2099-02-30T19:30:00Z" },
    ],
    [
      "starts_at_invalid",
      "start without a time zone",
      { startsAt: "2099-01-10T09:30:00" },
    ],
    [
      "starts_at_not_future",
      "past start",
      { startsAt: hoursFromNow(-1), leaveDeadline: hoursFromNow(-2) },
    ],
    [
      "leave_deadline_invalid",
      "deadline that is not a time",
      { leaveDeadline: "yarın" },
    ],
    [
      "leave_deadline_invalid",
      "deadline on a day that does not exist",
      { leaveDeadline: "2099-02-30T19:30:00Z" },
    ],
    [
      "leave_deadline_invalid",
      "deadline without a time zone",
      { leaveDeadline: "2099-01-09T19:30:00" },
    ],
    [
      "leave_deadline_not_before_start",
      "deadline equal to the new start",
      { leaveDeadline: at(-10) },
    ],
    [
      "leave_deadline_not_before_start",
      "deadline after the new start",
      { leaveDeadline: at(-9) },
    ],
  ])("returns %s and changes nothing: %s", async (error, _case, fields) => {
    await expectRejected(() => update(change(fields)), 400, error);
  });

  it("refuses a new start at the current time", async () => {
    await registerEveryone();
    const before = await snapshot();
    const now = new Date();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
    try {
      const result = await update(
        change({
          startsAt: now.toISOString(),
          leaveDeadline: new Date(now.getTime() - 60_000).toISOString(),
        })
      );
      expect(result).toEqual({
        status: 400,
        body: { error: "starts_at_not_future" },
      });
    } finally {
      vi.useRealTimers();
    }
    expect(await snapshot()).toEqual(before);
  });

  it.each([
    ["equal to", 0],
    ["after", 1],
  ])(
    "refuses a shifted leave deadline %s the new start",
    async (_case, offset) => {
      await alterMatch(match.id, { leaveDeadline: at(offset) });

      await expectRejected(
        () => update(change({ startsAt: at(-10) })),
        400,
        "leave_deadline_not_before_start"
      );
    }
  );
});
