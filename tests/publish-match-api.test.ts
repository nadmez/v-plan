import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { closeAccountPool, createAccount } from "./helpers/accounts";
import { openSession, requestJson, type Send } from "./helpers/api";
import {
  alterMatch,
  closeMatchPool,
  createMatch,
  getMatch,
  hoursFromNow,
  matchFrom,
  publishBody,
  publishMatch,
  storedMatches,
} from "./helpers/matches";

const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const isoPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

let send: Send;

beforeAll(async () => {
  const { app } = await import("../server/app");
  send = (path, init) => app.request(path, init);
});

afterAll(async () => {
  const { authPool } = await import("../lib/auth");
  await Promise.all([closeAccountPool(), closeMatchPool(), authPool.end()]);
});

async function newPlayer(): Promise<{ email: string; token: string }> {
  const account = await createAccount();
  const { token } = await openSession(send, account);
  return { email: account.email, token };
}

describe("POST /api/matches", () => {
  it("publishes a match with only the agreed fields", async () => {
    const { token } = await newPlayer();
    const body = publishBody({ venue: "  Kadıköy Salonu \n" });

    const result = await publishMatch(send, token, body);

    // Exact, so a participant or owner field would fail.
    expect(result).toEqual({
      status: 201,
      body: {
        match: {
          id: expect.stringMatching(uuidPattern),
          venue: "Kadıköy Salonu",
          startsAt: expect.stringMatching(isoPattern),
          leaveDeadline: expect.stringMatching(isoPattern),
          mainCapacity: 12,
          reserveCapacity: 2,
          canceledAt: null,
          isOwner: true,
        },
      },
    });
    const match = matchFrom(result);
    expect(Date.parse(match.startsAt)).toBe(Date.parse(body.startsAt));
    expect(Date.parse(match.leaveDeadline)).toBe(
      Date.parse(body.leaveDeadline)
    );
  });

  it("publishes two matches for the same venue and start", async () => {
    const { email, token } = await newPlayer();
    const body = publishBody();

    const first = await publishMatch(send, token, body);
    const second = await publishMatch(send, token, {
      ...body,
      requestId: randomUUID(),
    });

    expect([first.status, second.status]).toEqual([201, 201]);
    expect(matchFrom(second).id).not.toBe(matchFrom(first).id);
    expect(await storedMatches(email)).toHaveLength(2);
  });

  it("ignores capacities in the body", async () => {
    const { token } = await newPlayer();

    const result = await publishMatch(send, token, {
      ...publishBody(),
      mainCapacity: 20,
      reserveCapacity: 5,
    });

    expect(result).toMatchObject({
      status: 201,
      body: { match: { mainCapacity: 12, reserveCapacity: 2 } },
    });
  });

  it("accepts a past leave deadline when the start is in the future", async () => {
    const { token } = await newPlayer();
    const leaveDeadline = hoursFromNow(-1);

    const result = await publishMatch(
      send,
      token,
      publishBody({ leaveDeadline })
    );

    expect(result.status).toBe(201);
    expect(Date.parse(matchFrom(result).leaveDeadline)).toBe(
      Date.parse(leaveDeadline)
    );
  });

  it.each([
    ["Z", "2099-01-05T16:30:00Z", "2099-01-05T13:00:00Z"],
    ["+03:00", "2099-01-05T19:30:00+03:00", "2099-01-05T16:00:00+03:00"],
  ])(
    "keeps the instant of times written with %s",
    async (_zone, startsAt, leaveDeadline) => {
      const { email, token } = await newPlayer();

      const result = await publishMatch(
        send,
        token,
        publishBody({ startsAt, leaveDeadline })
      );

      expect(result.status).toBe(201);
      const match = matchFrom(result);
      const start = new Date("2099-01-05T16:30:00.000Z");
      const deadline = new Date("2099-01-05T13:00:00.000Z");
      expect(new Date(match.startsAt)).toEqual(start);
      expect(new Date(match.leaveDeadline)).toEqual(deadline);
      expect(await storedMatches(email)).toMatchObject([
        { id: match.id, startsAt: start, leaveDeadline: deadline },
      ]);
    }
  );

  // JSON.stringify drops undefined, so an undefined field is a missing field.
  it.each<[string, string, Record<string, unknown>]>([
    ["request_id_invalid", "missing requestId", { requestId: undefined }],
    ["request_id_invalid", "non-UUID requestId", { requestId: "istek-1" }],
    ["venue_required", "missing venue", { venue: undefined }],
    ["venue_required", "numeric venue", { venue: 42 }],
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
      { startsAt: "2099-01-05T19:30:00" },
    ],
    [
      "starts_at_not_future",
      "past start",
      { startsAt: hoursFromNow(-1), leaveDeadline: hoursFromNow(-2) },
    ],
    [
      "starts_at_not_future",
      "start at the current time",
      { startsAt: hoursFromNow(0), leaveDeadline: hoursFromNow(-2) },
    ],
    [
      "leave_deadline_invalid",
      "missing deadline",
      { leaveDeadline: undefined },
    ],
    [
      "leave_deadline_invalid",
      "deadline that is not a time",
      { leaveDeadline: "yarın" },
    ],
    [
      "leave_deadline_invalid",
      "deadline on a day that does not exist",
      { leaveDeadline: "2020-02-30T19:30:00Z" },
    ],
    [
      "leave_deadline_invalid",
      "deadline without a time zone",
      { leaveDeadline: "2020-01-05T19:30:00" },
    ],
    [
      "leave_deadline_not_before_start",
      "deadline after the start",
      { leaveDeadline: hoursFromNow(72) },
    ],
    [
      "leave_deadline_not_before_start",
      "deadline equal to the start",
      {
        startsAt: "2099-01-05T19:30:00Z",
        leaveDeadline: "2099-01-05T19:30:00Z",
      },
    ],
  ])("answers %s and saves nothing: %s", async (error, _case, fields) => {
    const { email, token } = await newPlayer();

    const result = await publishMatch(send, token, {
      ...publishBody(),
      ...fields,
    });

    expect(result).toEqual({ status: 400, body: { error } });
    expect(await storedMatches(email)).toEqual([]);
  });
});

describe("repeated POST /api/matches", () => {
  it.each([
    ["the same fields", {}],
    [
      "different fields",
      {
        venue: "Başka Salon",
        startsAt: hoursFromNow(96),
        leaveDeadline: hoursFromNow(90),
      },
    ],
  ])("returns the unchanged first match for %s", async (_case, changes) => {
    const { email, token } = await newPlayer();
    const body = publishBody();
    const first = await publishMatch(send, token, body);
    expect(first.status).toBe(201);

    const repeated = await publishMatch(send, token, { ...body, ...changes });

    expect(repeated).toEqual({ status: 200, body: first.body });
    expect(await getMatch(send, token, matchFrom(first).id)).toEqual(repeated);
    expect(await storedMatches(email)).toHaveLength(1);
  });

  it("creates one match for concurrent identical requests", async () => {
    const { email, token } = await newPlayer();
    const body = publishBody();

    const results = await Promise.all(
      Array.from({ length: 8 }, () => publishMatch(send, token, body))
    );

    expect(results.map(({ status }) => status).sort()).toEqual([
      ...Array(7).fill(200),
      201,
    ]);
    const stored = await storedMatches(email);
    expect(stored).toHaveLength(1);
    expect(results.map((result) => matchFrom(result).id)).toEqual(
      Array(8).fill(stored[0].id)
    );
  });

  it("creates a separate match for another account", async () => {
    const first = await newPlayer();
    const second = await newPlayer();
    const body = publishBody();

    const firstResult = await publishMatch(send, first.token, body);
    const secondResult = await publishMatch(send, second.token, body);

    expect([firstResult.status, secondResult.status]).toEqual([201, 201]);
    expect(matchFrom(secondResult).id).not.toBe(matchFrom(firstResult).id);
    expect(await storedMatches(first.email)).toHaveLength(1);
    expect(await storedMatches(second.email)).toHaveLength(1);
  });
});

describe("GET /api/matches/:id", () => {
  it("returns the match to its owner and to another account", async () => {
    const owner = await newPlayer();
    const other = await newPlayer();
    const match = await createMatch(send, owner.token);

    expect(await getMatch(send, owner.token, match.id)).toEqual({
      status: 200,
      body: { match: { ...match, isOwner: true } },
    });
    expect(await getMatch(send, other.token, match.id)).toEqual({
      status: 200,
      body: { match: { ...match, isOwner: false } },
    });
  });

  it("returns the cancel time of a canceled match", async () => {
    const { token } = await newPlayer();
    const match = await createMatch(send, token);
    const canceledAt = hoursFromNow(-1);
    await alterMatch(match.id, { canceledAt });

    const result = await getMatch(send, token, match.id);

    expect(result).toEqual({
      status: 200,
      body: {
        match: { ...match, canceledAt: expect.stringMatching(isoPattern) },
      },
    });
    expect(Date.parse(matchFrom(result).canceledAt ?? "")).toBe(
      Date.parse(canceledAt)
    );
  });

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("answers match_not_found: %s id", async (_case, id) => {
    const { token } = await newPlayer();

    expect(await getMatch(send, token, id)).toEqual({
      status: 404,
      body: { error: "match_not_found" },
    });
  });
});

describe("match privacy and session", () => {
  it("never returns the owner's email", async () => {
    const owner = await newPlayer();
    const other = await newPlayer();
    const body = publishBody();

    const published = await publishMatch(send, owner.token, body);
    expect(published.status).toBe(201);
    const { id } = matchFrom(published);
    const responses = [
      published,
      await publishMatch(send, owner.token, body),
      await getMatch(send, owner.token, id),
      await getMatch(send, other.token, id),
    ];

    expect(responses.map(({ status }) => status)).toEqual([201, 200, 200, 200]);
    expect(JSON.stringify(responses)).not.toContain(owner.email);
  });

  it.each<[string, Record<string, string>]>([
    ["no session", {}],
    ["an invalid token", { authorization: "Bearer gecersiz-belirtec" }],
  ])("returns 401 from both endpoints with %s", async (_case, headers) => {
    const write = await requestJson(send, "/api/matches", {
      method: "POST",
      headers,
      body: publishBody(),
    });
    const read = await requestJson(send, `/api/matches/${randomUUID()}`, {
      headers,
    });

    expect([write.status, read.status]).toEqual([401, 401]);
  });
});
