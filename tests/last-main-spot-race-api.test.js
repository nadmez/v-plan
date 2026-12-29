import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { databaseUrl, dbConfig } from "../server/db/config";
import { closeAccountPool, createAccount } from "./helpers/accounts";
import { bearer, openSession, requestJson, sendHttp } from "./helpers/api";
import {
  alterMatch,
  closeMatchPool,
  createMatch,
  getMatch,
  hoursFromNow,
} from "./helpers/matches";
import {
  addRegistration,
  closeRegistrationPool,
  createNamedAccount,
  storedRegistrations,
} from "./helpers/registrations";

const isoPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const expectedAvailabilityKeys = [
  "mainAvailable",
  "myStatus",
  "offerExpiresAt",
  "reserveAvailable",
  "serverTime",
];
const expectedMatchKeys = [
  "canceledAt",
  "id",
  "isOwner",
  "leaveDeadline",
  "mainCapacity",
  "reserveCapacity",
  "startsAt",
  "venue",
];
const expectedListKeys = [
  "canceledAt",
  "id",
  "isOwner",
  "leaveDeadline",
  "mainAvailable",
  "mainCapacity",
  "myStatus",
  "offerExpiresAt",
  "reserveAvailable",
  "reserveCapacity",
  "startsAt",
  "venue",
];
const pool = new Pool({
  connectionString: databaseUrl(dbConfig.testDatabase),
});
const createdMatchIds = [];
let send;

beforeAll(async () => {
  const { app } = await import("../server/app");
  send = (path, init) => app.request(path, init);
});
afterEach(() => {
  vi.useRealTimers();
});
afterAll(async () => {
  try {
    if (createdMatchIds.length > 0) {
      await pool.query(
        `DELETE FROM match_registration WHERE match_id = ANY($1::uuid[])`,
        [createdMatchIds]
      );
      await pool.query(`DELETE FROM "match" WHERE id = ANY($1::uuid[])`, [
        createdMatchIds,
      ]);
    }
  } finally {
    const { authPool } = await import("../lib/auth");
    await Promise.all([
      pool.end(),
      closeAccountPool(),
      closeMatchPool(),
      closeRegistrationPool(),
      authPool.end(),
    ]);
  }
});

const joinPath = (matchId) => `/api/matches/${matchId}/join`;
const availabilityPath = (matchId) => `/api/matches/${matchId}/availability`;
const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60 * 1000);

function joinMatch(token, matchId, via = sendHttp) {
  return requestJson(via, joinPath(matchId), {
    method: "POST",
    headers: token === null ? {} : bearer(token),
  });
}
function getAvailability(token, matchId) {
  return requestJson(send, availabilityPath(matchId), {
    headers: bearer(token),
  });
}
function getMatches(token) {
  return requestJson(send, "/api/matches", { headers: bearer(token) });
}
function cancelMatch(token, matchId) {
  return requestJson(sendHttp, `/api/matches/${matchId}/cancel`, {
    method: "POST",
    headers: bearer(token),
  });
}
async function namedSession(displayName) {
  const account = await createNamedAccount(send, displayName);
  const { token } = await openSession(send, account);
  return { ...account, token };
}
async function unnamedSession() {
  const account = await createAccount();
  const { token } = await openSession(send, account);
  return { ...account, token };
}
async function publishTrackedMatch(token, overrides = {}) {
  const match = await createMatch(send, token, {
    venue: `Son Asil Yarış ${randomUUID()}`,
    startsAt: hoursFromNow(8),
    leaveDeadline: hoursFromNow(4),
    ...overrides,
  });
  createdMatchIds.push(match.id);
  return match;
}
function expectAvailabilityShape(body) {
  expect(Object.keys(body).sort()).toEqual(expectedAvailabilityKeys);
  expect(typeof body.serverTime).toBe("string");
  expect(body.serverTime).toMatch(isoPattern);
  expect(Number.isNaN(Date.parse(body.serverTime))).toBe(false);
  return body;
}
async function registrationsOf(matchId, email) {
  const { rows } = await pool.query(
    `SELECT id, user_id AS "userId", status, confirmed_at AS "confirmedAt",
            offer_expires_at AS "offerExpiresAt"
     FROM match_registration
     WHERE match_id = $1
       AND user_id = (SELECT id FROM "user" WHERE email = $2)
     ORDER BY id`,
    [matchId, email]
  );
  return rows;
}
async function fillMainSpots(matchId, count) {
  const confirmedAt = minutesFromNow(-10);
  const accounts = await Promise.all(
    Array.from({ length: count }, () => createAccount())
  );
  for (const account of accounts) {
    await addRegistration(matchId, account.email, {
      status: "main",
      confirmedAt,
    });
  }
  return accounts;
}
async function fillReserveSpots(matchId, count) {
  const confirmedAt = minutesFromNow(-8);
  const accounts = await Promise.all(
    Array.from({ length: count }, () => createAccount())
  );
  for (const account of accounts) {
    await addRegistration(matchId, account.email, {
      status: "reserve",
      confirmedAt,
    });
  }
  return accounts;
}
async function lastMainSpotMatch(ownerToken) {
  const match = await publishTrackedMatch(ownerToken);
  await fillMainSpots(match.id, 11);
  return match;
}
function expectNoSecrets(text, accounts) {
  const haystack = String(text).toLowerCase();
  for (const account of accounts) {
    for (const secret of [
      account.email,
      account.authName,
      account.displayName,
      "@",
      "phone",
      "telefon",
    ]) {
      if (secret) {
        expect(haystack).not.toContain(String(secret).toLowerCase());
      }
    }
  }
}
async function expectUnregistered(token, matchId, email) {
  expect(
    expectAvailabilityShape((await getAvailability(token, matchId)).body)
  ).toMatchObject({ myStatus: null, offerExpiresAt: null });
  expect(await registrationsOf(matchId, email)).toEqual([]);
}
async function raceLastMainSpot(first, second, matchId) {
  const results = await Promise.all([
    joinMatch(first.token, matchId, sendHttp),
    joinMatch(second.token, matchId, sendHttp),
  ]);
  const statuses = results.map((result) => result.status).sort();
  expect(statuses, JSON.stringify(results)).toEqual([201, 409]);
  const winnerIndex = results[0].status === 201 ? 0 : 1;
  const loserIndex = winnerIndex === 0 ? 1 : 0;
  const winner = winnerIndex === 0 ? first : second;
  const loser = loserIndex === 0 ? first : second;
  const winnerResult = results[winnerIndex];
  const loserResult = results[loserIndex];
  expect(loserResult).toEqual({
    status: 409,
    body: { error: "main_full" },
  });
  expectAvailabilityShape(winnerResult.body);
  expect(winnerResult.body).toMatchObject({
    myStatus: "main",
    offerExpiresAt: null,
    mainAvailable: 0,
  });
  return { winner, loser, winnerResult, loserResult, results };
}
async function expectRaceOutcome(match, winner, loser) {
  expect(
    expectAvailabilityShape(
      (await getAvailability(winner.token, match.id)).body
    )
  ).toMatchObject({
    mainAvailable: 0,
    myStatus: "main",
    offerExpiresAt: null,
  });
  expect(
    expectAvailabilityShape((await getAvailability(loser.token, match.id)).body)
  ).toMatchObject({
    mainAvailable: 0,
    myStatus: null,
    offerExpiresAt: null,
  });
  const winnerRows = await registrationsOf(match.id, winner.email);
  expect(winnerRows).toHaveLength(1);
  expect(winnerRows[0].status).toBe("main");
  expect(winnerRows[0].offerExpiresAt).toBeNull();
  await expectUnregistered(loser.token, match.id, loser.email);
  const stored = await storedRegistrations(match.id);
  expect(stored.filter((row) => row.status === "main")).toHaveLength(12);
  const { rows: loserIds } = await pool.query(
    `SELECT id FROM "user" WHERE email = $1`,
    [loser.email]
  );
  expect(stored.filter((row) => row.userId === loserIds[0].id)).toEqual([]);
  expect(
    stored.filter(
      (row) =>
        row.userId === winnerRows[0].userId &&
        (row.status === "reserve" || row.status === "offer")
    )
  ).toEqual([]);
}

describe("last main spot race", () => {
  it("gives the last main spot to exactly one of two concurrent joiners", async () => {
    const owner = await namedSession("Yarış Sahibi");
    const first = await namedSession("Yarışçı Bir");
    const second = await namedSession("Yarışçı İki");
    const match = await lastMainSpotMatch(owner.token);
    expect(
      expectAvailabilityShape(
        (await getAvailability(first.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 1,
      reserveAvailable: 2,
      myStatus: null,
    });
    const { winner, loser, winnerResult, loserResult } = await raceLastMainSpot(
      first,
      second,
      match.id
    );
    expectNoSecrets(JSON.stringify(winnerResult.body), [owner, first, second]);
    expectNoSecrets(JSON.stringify(loserResult.body), [owner, first, second]);
    await expectRaceOutcome(match, winner, loser);
    expect(
      expectAvailabilityShape(
        (await getAvailability(winner.token, match.id)).body
      ).reserveAvailable
    ).toBe(2);
  });

  it("keeps a single winner across repeated last-spot races", async () => {
    const owner = await namedSession("Tekrar Yarış Sahibi");
    for (let round = 0; round < 5; round += 1) {
      const first = await namedSession(`Tekrar Bir ${round}`);
      const second = await namedSession(`Tekrar İki ${round}`);
      const match = await lastMainSpotMatch(owner.token);
      const { winner, loser } = await raceLastMainSpot(first, second, match.id);
      await expectRaceOutcome(match, winner, loser);
    }
  });

  it("does not write the loser to reserve even when reserve spots remain", async () => {
    const owner = await namedSession("Yedek Açık Sahip");
    const first = await namedSession("Yedeksiz Bir");
    const second = await namedSession("Yedeksiz İki");
    const match = await lastMainSpotMatch(owner.token);
    const { winner, loser } = await raceLastMainSpot(first, second, match.id);
    await expectRaceOutcome(match, winner, loser);
    expect(await registrationsOf(match.id, loser.email)).toEqual([]);
    expect(
      (await storedRegistrations(match.id)).filter(
        (row) => row.status === "reserve"
      )
    ).toEqual([]);
    expect(
      expectAvailabilityShape(
        (await getAvailability(loser.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 0,
      reserveAvailable: 2,
      myStatus: null,
    });
  });

  it("refuses a third eligible join with main_full after the race", async () => {
    const owner = await namedSession("Üçüncü Sahip");
    const first = await namedSession("Üçüncü Bir");
    const second = await namedSession("Üçüncü İki");
    const third = await namedSession("Üçüncü Aday");
    const match = await lastMainSpotMatch(owner.token);
    const { winner, loser } = await raceLastMainSpot(first, second, match.id);
    await expectRaceOutcome(match, winner, loser);
    expect(await joinMatch(third.token, match.id)).toEqual({
      status: 409,
      body: { error: "main_full" },
    });
    await expectUnregistered(third.token, match.id, third.email);
    expect(
      (await storedRegistrations(match.id)).filter(
        (row) => row.status === "main"
      )
    ).toHaveLength(12);
  });

  it("keeps list, availability, and match detail contracts after the race", async () => {
    const owner = await namedSession("Sözleşme Sahibi");
    const first = await namedSession("Sözleşme Bir");
    const second = await namedSession("Sözleşme İki");
    const match = await lastMainSpotMatch(owner.token);
    const { winner, loser } = await raceLastMainSpot(first, second, match.id);
    await expectRaceOutcome(match, winner, loser);

    for (const [account, myStatus] of [
      [winner, "main"],
      [loser, null],
    ]) {
      const list = await getMatches(account.token);
      expect(list.status).toBe(200);
      expect(Object.keys(list.body).sort()).toEqual(["matches", "serverTime"]);
      const listed = list.body.matches.find((item) => item.id === match.id);
      expect(listed).toBeDefined();
      expect(Object.keys(listed).sort()).toEqual(expectedListKeys);
      expect(listed).toMatchObject({
        id: match.id,
        venue: match.venue,
        mainCapacity: 12,
        reserveCapacity: 2,
        canceledAt: null,
        isOwner: false,
        mainAvailable: 0,
        reserveAvailable: 2,
        myStatus,
        offerExpiresAt: null,
      });

      const availability = await getAvailability(account.token, match.id);
      expect(availability.status).toBe(200);
      expectAvailabilityShape(availability.body);
      expect(availability.body).toMatchObject({
        mainAvailable: 0,
        reserveAvailable: 2,
        myStatus,
        offerExpiresAt: null,
      });

      const detail = await getMatch(send, account.token, match.id);
      expect(detail.status).toBe(200);
      expect(Object.keys(detail.body)).toEqual(["match"]);
      expect(Object.keys(detail.body.match).sort()).toEqual(expectedMatchKeys);
      expect(detail.body.match).toEqual({
        id: match.id,
        venue: match.venue,
        startsAt: match.startsAt,
        leaveDeadline: match.leaveDeadline,
        mainCapacity: 12,
        reserveCapacity: 2,
        canceledAt: null,
        isOwner: false,
      });
    }
  });
});

describe("last main spot race errors", () => {
  it("lets the eligible joiner take the last spot when the other request has no session", async () => {
    const owner = await namedSession("Oturumsuz Sahip");
    const player = await namedSession("Oturumlu Yarışçı");
    const match = await lastMainSpotMatch(owner.token);
    const [unauthenticated, eligible] = await Promise.all([
      joinMatch(null, match.id, sendHttp),
      joinMatch(player.token, match.id, sendHttp),
    ]);
    expect(unauthenticated.status).toBe(401);
    expect(eligible.status, JSON.stringify(eligible.body)).toBe(201);
    expectAvailabilityShape(eligible.body);
    expect(eligible.body.myStatus).toBe("main");
    expect(
      expectAvailabilityShape(
        (await getAvailability(player.token, match.id)).body
      )
    ).toMatchObject({ myStatus: "main", mainAvailable: 0 });
    expect(
      (await storedRegistrations(match.id)).filter(
        (row) => row.status === "main"
      )
    ).toHaveLength(12);
  });

  it("lets the named joiner take the last spot when the other account has no display name", async () => {
    const owner = await namedSession("Adsız Yarış Sahibi");
    const named = await namedSession("Adlı Yarışçı");
    const unnamed = await unnamedSession();
    const match = await lastMainSpotMatch(owner.token);
    const [namedResult, unnamedResult] = await Promise.all([
      joinMatch(named.token, match.id, sendHttp),
      joinMatch(unnamed.token, match.id, sendHttp),
    ]);
    expect(unnamedResult).toEqual({
      status: 409,
      body: { error: "display_name_required" },
    });
    expect(namedResult.status, JSON.stringify(namedResult.body)).toBe(201);
    expect(namedResult.body.myStatus).toBe("main");
    expect(await registrationsOf(match.id, unnamed.email)).toEqual([]);
    expect(
      expectAvailabilityShape(
        (await getAvailability(named.token, match.id)).body
      )
    ).toMatchObject({ myStatus: "main", mainAvailable: 0 });
    expect(
      (await storedRegistrations(match.id)).filter(
        (row) => row.status === "main"
      )
    ).toHaveLength(12);
  });

  it("creates no new main row when the match is canceled during the race", async () => {
    const owner = await namedSession("İptal Yarış Sahibi");
    const first = await namedSession("İptal Yarışçı Bir");
    const second = await namedSession("İptal Yarışçı İki");
    const match = await lastMainSpotMatch(owner.token);
    const [firstResult, secondResult, canceled] = await Promise.all([
      joinMatch(first.token, match.id, sendHttp),
      joinMatch(second.token, match.id, sendHttp),
      cancelMatch(owner.token, match.id),
    ]);
    expect(canceled.status, JSON.stringify(canceled.body)).toBe(200);
    for (const [account, result] of [
      [first, firstResult],
      [second, secondResult],
    ]) {
      expect([201, 409], JSON.stringify(result)).toContain(result.status);
      if (result.status === 201) {
        expectAvailabilityShape(result.body);
        expect(result.body.myStatus).toBe("main");
        expect((await registrationsOf(match.id, account.email))[0].status).toBe(
          "main"
        );
      } else {
        expect(["main_full", "match_canceled"]).toContain(result.body.error);
        if (result.body.error === "match_canceled") {
          expect(await registrationsOf(match.id, account.email)).toEqual([]);
        }
      }
    }
    const mains = (await storedRegistrations(match.id)).filter(
      (row) => row.status === "main"
    );
    expect(mains.length).toBeLessThanOrEqual(12);
    expect(mains.length).toBeGreaterThanOrEqual(11);
    const successes = [firstResult, secondResult].filter(
      (result) => result.status === 201
    );
    expect(successes.length).toBeLessThanOrEqual(1);
  });

  it("creates no new main row when the match starts during the race", async () => {
    const owner = await namedSession("Başlangıç Yarış Sahibi");
    const first = await namedSession("Başlangıç Yarışçı Bir");
    const second = await namedSession("Başlangıç Yarışçı İki");
    const match = await lastMainSpotMatch(owner.token);
    const now = new Date();
    const [firstResult, secondResult] = await Promise.all([
      joinMatch(first.token, match.id, sendHttp),
      joinMatch(second.token, match.id, sendHttp),
      alterMatch(match.id, {
        startsAt: now.toISOString(),
        leaveDeadline: new Date(
          now.getTime() - 2 * 60 * 60 * 1000
        ).toISOString(),
      }),
    ]);
    for (const [account, result] of [
      [first, firstResult],
      [second, secondResult],
    ]) {
      expect([201, 409], JSON.stringify(result)).toContain(result.status);
      if (result.status === 201) {
        expect(result.body.myStatus).toBe("main");
        expect((await registrationsOf(match.id, account.email))[0].status).toBe(
          "main"
        );
      } else {
        expect(["main_full", "match_started"]).toContain(result.body.error);
        if (result.body.error === "match_started") {
          expect(await registrationsOf(match.id, account.email)).toEqual([]);
        }
      }
    }
    const mains = (await storedRegistrations(match.id)).filter(
      (row) => row.status === "main"
    );
    expect(mains.length).toBeLessThanOrEqual(12);
    expect(
      [firstResult, secondResult].filter((result) => result.status === 201)
        .length
    ).toBeLessThanOrEqual(1);
  });

  it("rejects joins to an already canceled last-spot match", async () => {
    const owner = await namedSession("İptalli Sahip");
    const first = await namedSession("İptalli Bir");
    const second = await namedSession("İptalli İki");
    const match = await lastMainSpotMatch(owner.token);
    await alterMatch(match.id, { canceledAt: hoursFromNow(0) });
    const results = await Promise.all([
      joinMatch(first.token, match.id, sendHttp),
      joinMatch(second.token, match.id, sendHttp),
    ]);
    for (const result of results) {
      expect(result).toEqual({
        status: 409,
        body: { error: "match_canceled" },
      });
    }
    expect(await registrationsOf(match.id, first.email)).toEqual([]);
    expect(await registrationsOf(match.id, second.email)).toEqual([]);
    expect(
      (await storedRegistrations(match.id)).filter(
        (row) => row.status === "main"
      )
    ).toHaveLength(11);
  });

  it("rejects joins to an already started last-spot match", async () => {
    const owner = await namedSession("Başlamış Sahip");
    const first = await namedSession("Başlamış Bir");
    const second = await namedSession("Başlamış İki");
    const match = await lastMainSpotMatch(owner.token);
    await alterMatch(match.id, {
      startsAt: hoursFromNow(-1),
      leaveDeadline: hoursFromNow(-2),
    });
    const results = await Promise.all([
      joinMatch(first.token, match.id, sendHttp),
      joinMatch(second.token, match.id, sendHttp),
    ]);
    for (const result of results) {
      expect(result).toEqual({
        status: 409,
        body: { error: "match_started" },
      });
    }
    expect(await registrationsOf(match.id, first.email)).toEqual([]);
    expect(await registrationsOf(match.id, second.email)).toEqual([]);
    expect(
      (await storedRegistrations(match.id)).filter(
        (row) => row.status === "main"
      )
    ).toHaveLength(11);
  });

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("answers match_not_found for %s id", async (_case, id) => {
    const player = await namedSession("Kayıp Yarış");
    expect(await joinMatch(player.token, id)).toEqual({
      status: 404,
      body: { error: "match_not_found" },
    });
  });

  it("does not write the loser to reserve when reserve is already full", async () => {
    const owner = await namedSession("Tam Dolu Sahip");
    const first = await namedSession("Tam Dolu Bir");
    const second = await namedSession("Tam Dolu İki");
    const match = await lastMainSpotMatch(owner.token);
    await fillReserveSpots(match.id, 2);
    const { winner, loser } = await raceLastMainSpot(first, second, match.id);
    await expectRaceOutcome(match, winner, loser);
    expect(
      expectAvailabilityShape(
        (await getAvailability(loser.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 0,
      reserveAvailable: 0,
      myStatus: null,
    });
    expect(await registrationsOf(match.id, loser.email)).toEqual([]);
  });
});
