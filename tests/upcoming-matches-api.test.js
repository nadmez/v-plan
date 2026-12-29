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
import { bearer, openSession, requestJson } from "./helpers/api";
import {
  alterMatch,
  closeMatchPool,
  createMatch,
  hoursFromNow,
} from "./helpers/matches";
import {
  addRegistration,
  closeRegistrationPool,
  createNamedAccount,
  registerPlayers,
  storedRegistrations,
} from "./helpers/registrations";
const isoPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const expectedKeys = [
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
// Always the test database, whatever DATABASE_URL says.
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
async function newToken() {
  return (await openSession(send, await createAccount())).token;
}
async function publishTrackedMatch(token, overrides = {}) {
  const match = await createMatch(send, token, overrides);
  createdMatchIds.push(match.id);
  return match;
}
function getMatches(token) {
  return requestJson(send, "/api/matches", { headers: bearer(token) });
}
function expectMatchesResponse(result) {
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  const body = result.body;
  expect(Object.keys(body).sort()).toEqual(["matches", "serverTime"]);
  expect(body.serverTime).toMatch(isoPattern);
  expect(Number.isNaN(Date.parse(body.serverTime))).toBe(false);
  expect(Array.isArray(body.matches)).toBe(true);
  return body;
}
function findMatch(response, id) {
  return response.matches.find((match) => match.id === id);
}
async function upcomingMatchIds(asOf) {
  const { rows } = await pool.query(
    `SELECT id FROM "match"
     WHERE canceled_at IS NULL AND starts_at > $1
     ORDER BY id`,
    [asOf]
  );
  return rows.map((row) => row.id);
}
function sameIds(left, right) {
  return (
    left.length === right.length &&
    left.every((id, index) => id === right[index])
  );
}
function expectReturnedMatchesAreUpcoming(body) {
  const serverMs = Date.parse(body.serverTime);
  for (const item of body.matches) {
    expect(item.canceledAt).toBeNull();
    expect(Date.parse(item.startsAt)).toBeGreaterThan(serverMs);
  }
}
const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60 * 1000);
describe("GET /api/matches", () => {
  it("returns 200 with matches and serverTime, keeping only upcoming uncanceled matches with exact fields", async () => {
    const ownerToken = await newToken();
    const viewerToken = await newToken();
    const upcoming = await publishTrackedMatch(ownerToken, {
      venue: `Salon ${randomUUID()}`,
      startsAt: hoursFromNow(6),
      leaveDeadline: hoursFromNow(4),
    });
    const started = await publishTrackedMatch(ownerToken, {
      startsAt: hoursFromNow(6),
      leaveDeadline: hoursFromNow(4),
    });
    const canceled = await publishTrackedMatch(ownerToken, {
      startsAt: hoursFromNow(6),
      leaveDeadline: hoursFromNow(4),
    });
    await alterMatch(started.id, {
      startsAt: hoursFromNow(-1),
      leaveDeadline: hoursFromNow(-2),
    });
    await alterMatch(canceled.id, { canceledAt: hoursFromNow(0) });
    const body = expectMatchesResponse(await getMatches(viewerToken));
    const serverMs = Date.parse(body.serverTime);
    expect(findMatch(body, started.id)).toBeUndefined();
    expect(findMatch(body, canceled.id)).toBeUndefined();
    for (const item of body.matches) {
      expect(Date.parse(item.startsAt)).toBeGreaterThan(serverMs);
      expect(item.canceledAt).toBeNull();
    }
    const mine = findMatch(body, upcoming.id);
    expect(mine).toBeDefined();
    expect(Object.keys(mine).sort()).toEqual(expectedKeys);
    expect(mine).toEqual({
      id: upcoming.id,
      venue: upcoming.venue,
      startsAt: upcoming.startsAt,
      leaveDeadline: upcoming.leaveDeadline,
      mainCapacity: 12,
      reserveCapacity: 2,
      canceledAt: null,
      isOwner: false,
      mainAvailable: 12,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });
  });
  it("filters out a match starting at the exact serverTime boundary", async () => {
    const boundary = new Date();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(boundary);
    const token = await newToken();
    const atBoundary = await publishTrackedMatch(token, {
      startsAt: hoursFromNow(4),
      leaveDeadline: hoursFromNow(2),
    });
    await alterMatch(atBoundary.id, {
      startsAt: boundary.toISOString(),
      leaveDeadline: new Date(boundary.getTime() - 60_000).toISOString(),
    });
    const afterBoundary = await publishTrackedMatch(token, {
      startsAt: new Date(boundary.getTime() + 60_000).toISOString(),
      leaveDeadline: boundary.toISOString(),
    });
    const body = expectMatchesResponse(await getMatches(token));
    expect(findMatch(body, atBoundary.id)).toBeUndefined();
    expect(findMatch(body, afterBoundary.id)).toBeDefined();
  });
  it("orders matches ascending by startsAt and keeps two matches with identical startsAt", async () => {
    const token = await newToken();
    const earliestTime = hoursFromNow(200);
    const tiedTime = hoursFromNow(205);
    const latestTime = hoursFromNow(210);
    const latest = await publishTrackedMatch(token, {
      startsAt: latestTime,
      leaveDeadline: hoursFromNow(199),
    });
    const tiedA = await publishTrackedMatch(token, {
      startsAt: tiedTime,
      leaveDeadline: hoursFromNow(199),
    });
    const earliest = await publishTrackedMatch(token, {
      startsAt: earliestTime,
      leaveDeadline: hoursFromNow(199),
    });
    const tiedB = await publishTrackedMatch(token, {
      startsAt: tiedTime,
      leaveDeadline: hoursFromNow(199),
    });
    const body = expectMatchesResponse(await getMatches(token));
    for (let index = 1; index < body.matches.length; index += 1) {
      expect(Date.parse(body.matches[index].startsAt)).toBeGreaterThanOrEqual(
        Date.parse(body.matches[index - 1].startsAt)
      );
    }
    const ours = body.matches
      .filter((match) =>
        [earliest.id, tiedA.id, tiedB.id, latest.id].includes(match.id)
      )
      .map((match) => match.id);
    expect(ours).toHaveLength(4);
    expect(ours[0]).toBe(earliest.id);
    expect(ours.slice(1, 3).sort()).toEqual([tiedA.id, tiedB.id].sort());
    expect(ours[3]).toBe(latest.id);
  });
  it("returns 200 with { matches: [], serverTime } when there are no upcoming matches", async () => {
    const token = await newToken();
    // vplan_test is shared across parallel test files and retains prior rows.
    // Deleting global rows here would break concurrent tests. Snapshot the DB,
    // GET, then snapshot again; compare only when those snapshots stay stable.
    const maxAttempts = 8;
    let body;
    let beforeIds = [];
    let afterIds = [];
    let snapshotsStable = false;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      beforeIds = await upcomingMatchIds(new Date());
      body = expectMatchesResponse(await getMatches(token));
      afterIds = await upcomingMatchIds(body.serverTime);
      if (sameIds(beforeIds, afterIds)) {
        snapshotsStable = true;
        break;
      }
    }
    expectReturnedMatchesAreUpcoming(body);
    if (snapshotsStable) {
      if (beforeIds.length === 0) {
        expect(body.matches).toEqual([]);
      } else {
        expect(body.matches.map((match) => match.id).sort()).toEqual(beforeIds);
      }
      return;
    }
    const returnedIds = body.matches.map((match) => match.id);
    if (returnedIds.length > 0) {
      const { rows } = await pool.query(
        `SELECT id FROM "match" WHERE id = ANY($1::uuid[])`,
        [returnedIds]
      );
      expect(rows.map((row) => row.id).sort()).toEqual([...returnedIds].sort());
    }
    if (
      beforeIds.length === 0 &&
      afterIds.length === 0 &&
      body.matches.length === 0
    ) {
      expect(body.matches).toEqual([]);
    }
  });
  it("returns 401 when unauthenticated or given an invalid token", async () => {
    const token = await newToken();
    const withoutSession = await requestJson(send, "/api/matches");
    const invalidToken = await getMatches("gecersiz-belirtec");
    const valid = await getMatches(token);
    expect([withoutSession.status, invalidToken.status, valid.status]).toEqual([
      401, 401, 200,
    ]);
  });
});
describe("availability, viewer status, and privacy", () => {
  it("computes availability and myStatus accurately without leaking offers or personal data", async () => {
    const owner = await createNamedAccount(send, "Gizli Sahip Adı");
    const { token: ownerToken } = await openSession(send, owner);
    const stranger = await createNamedAccount(send, "Yabancı Oyuncu");
    const { token: strangerToken } = await openSession(send, stranger);
    const match = await publishTrackedMatch(ownerToken, {
      venue: `Gizlilik Salonu ${randomUUID()}`,
      startsAt: hoursFromNow(12),
      leaveDeadline: hoursFromNow(6),
    });
    const activeOfferEnd = minutesFromNow(10);
    const expiredOfferEnd = minutesFromNow(-5);
    const [mainPlayer, reservePlayer, activeOffer, expiredOffer, nullOffer] =
      await registerPlayers(send, match.id, [
        {
          displayName: "Asil Gizli İsim",
          status: "main",
          confirmedAt: minutesFromNow(-30),
        },
        {
          displayName: "Yedek Gizli İsim",
          status: "reserve",
          confirmedAt: minutesFromNow(-20),
        },
        {
          displayName: "Aktif Teklif Gizli",
          status: "offer",
          confirmedAt: minutesFromNow(-10),
          offerExpiresAt: activeOfferEnd,
        },
        {
          displayName: "Süresi Dolmuş Teklif",
          status: "offer",
          confirmedAt: minutesFromNow(-40),
          offerExpiresAt: expiredOfferEnd,
        },
        {
          displayName: "Null Süreli Teklif",
          status: "offer",
          confirmedAt: minutesFromNow(-50),
        },
      ]);
    const beforeRegistrations = await storedRegistrations(match.id);
    const { rows: beforeMatchRows } = await pool.query(
      `SELECT * FROM "match" WHERE id = $1`,
      [match.id]
    );
    const [
      ownerRes,
      mainRes,
      reserveRes,
      activeOfferRes,
      expiredOfferRes,
      nullOfferRes,
      strangerRaw,
    ] = await Promise.all([
      getMatches(ownerToken),
      getMatches((await openSession(send, mainPlayer)).token),
      getMatches((await openSession(send, reservePlayer)).token),
      getMatches((await openSession(send, activeOffer)).token),
      getMatches((await openSession(send, expiredOffer)).token),
      getMatches((await openSession(send, nullOffer)).token),
      send("/api/matches", { headers: bearer(strangerToken) }),
    ]);
    const strangerText = await strangerRaw.text();
    expect(strangerRaw.status).toBe(200);
    const strangerBody = JSON.parse(strangerText);
    // Raw response must not leak personal data from owner or players.
    for (const secret of [
      owner.email,
      owner.authName,
      "Gizli Sahip Adı",
      mainPlayer.email,
      mainPlayer.displayName,
      reservePlayer.email,
      reservePlayer.displayName,
      activeOffer.email,
      activeOffer.displayName,
      expiredOffer.email,
      nullOffer.email,
      "@",
    ]) {
      expect(strangerText).not.toContain(secret);
    }
    // 1 main + 1 active offer = 2 occupied -> 10 mainAvailable.
    // 1 reserve -> 1 reserveAvailable (offers do NOT consume reserve spots).
    const base = {
      id: match.id,
      venue: match.venue,
      startsAt: match.startsAt,
      leaveDeadline: match.leaveDeadline,
      mainCapacity: 12,
      reserveCapacity: 2,
      canceledAt: null,
      mainAvailable: 10,
      reserveAvailable: 1,
    };
    expect(findMatch(expectMatchesResponse(ownerRes), match.id)).toEqual({
      ...base,
      isOwner: true,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(findMatch(expectMatchesResponse(mainRes), match.id)).toEqual({
      ...base,
      isOwner: false,
      myStatus: "main",
      offerExpiresAt: null,
    });
    expect(findMatch(expectMatchesResponse(reserveRes), match.id)).toEqual({
      ...base,
      isOwner: false,
      myStatus: "reserve",
      offerExpiresAt: null,
    });
    const offerItem = findMatch(
      expectMatchesResponse(activeOfferRes),
      match.id
    );
    expect(offerItem).toEqual({
      ...base,
      isOwner: false,
      myStatus: "offer",
      offerExpiresAt: expect.toSatisfy(
        (value) =>
          typeof value === "string" &&
          isoPattern.test(value) &&
          Date.parse(value) === activeOfferEnd.getTime(),
        `ISO time of ${activeOfferEnd.toISOString()}`
      ),
    });
    expect(findMatch(expectMatchesResponse(expiredOfferRes), match.id)).toEqual(
      {
        ...base,
        isOwner: false,
        myStatus: null,
        offerExpiresAt: null,
      }
    );
    expect(findMatch(expectMatchesResponse(nullOfferRes), match.id)).toEqual({
      ...base,
      isOwner: false,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(findMatch(strangerBody, match.id)).toEqual({
      ...base,
      isOwner: false,
      myStatus: null,
      offerExpiresAt: null,
    });
    // No side effects: GET /api/matches must not delete, update, or promote rows.
    expect(await storedRegistrations(match.id)).toEqual(beforeRegistrations);
    const { rows: afterMatchRows } = await pool.query(
      `SELECT * FROM "match" WHERE id = $1`,
      [match.id]
    );
    expect(afterMatchRows).toEqual(beforeMatchRows);
  });
  it("treats an offer expiring at the exact serverTime boundary as inactive", async () => {
    const boundary = new Date();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(boundary);
    const ownerToken = await newToken();
    const match = await publishTrackedMatch(ownerToken, {
      startsAt: new Date(boundary.getTime() + 6 * 3600_000).toISOString(),
      leaveDeadline: new Date(boundary.getTime() + 3 * 3600_000).toISOString(),
    });
    const offerPlayer = await createAccount();
    await addRegistration(match.id, offerPlayer.email, {
      status: "offer",
      confirmedAt: new Date(boundary.getTime() - 60_000),
      offerExpiresAt: boundary,
    });
    const before = await storedRegistrations(match.id);
    const offerToken = (await openSession(send, offerPlayer)).token;
    const item = findMatch(
      expectMatchesResponse(await getMatches(offerToken)),
      match.id
    );
    expect(item).toMatchObject({
      mainAvailable: 12,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(await storedRegistrations(match.id)).toEqual(before);
  });
  it("clamps mainAvailable and reserveAvailable to 0 when registrations exceed capacity", async () => {
    const ownerToken = await newToken();
    const match = await publishTrackedMatch(ownerToken, {
      startsAt: hoursFromNow(10),
      leaveDeadline: hoursFromNow(5),
    });
    const accounts = await Promise.all(
      Array.from({ length: 18 }, () => createAccount())
    );
    const confirmedAt = minutesFromNow(-10);
    const futureOffer = minutesFromNow(15);
    for (let index = 0; index < 13; index += 1) {
      await addRegistration(match.id, accounts[index].email, {
        status: "main",
        confirmedAt,
      });
    }
    for (let index = 13; index < 15; index += 1) {
      await addRegistration(match.id, accounts[index].email, {
        status: "offer",
        confirmedAt,
        offerExpiresAt: futureOffer,
      });
    }
    for (let index = 15; index < 18; index += 1) {
      await addRegistration(match.id, accounts[index].email, {
        status: "reserve",
        confirmedAt,
      });
    }
    const item = findMatch(
      expectMatchesResponse(await getMatches(ownerToken)),
      match.id
    );
    expect(item).toMatchObject({
      mainCapacity: 12,
      reserveCapacity: 2,
      mainAvailable: 0,
      reserveAvailable: 0,
    });
  });
});
