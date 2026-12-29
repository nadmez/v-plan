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
  getMatch,
  hoursFromNow,
} from "./helpers/matches";
import {
  closeRegistrationPool,
  createNamedAccount,
  registerPlayers,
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
const leavePath = (matchId) => `/api/matches/${matchId}/leave`;
const availabilityPath = (matchId) => `/api/matches/${matchId}/availability`;
const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60 * 1000);

function joinMatch(token, matchId) {
  return requestJson(send, joinPath(matchId), {
    method: "POST",
    headers: bearer(token),
  });
}
function leaveMatch(token, matchId) {
  return requestJson(send, leavePath(matchId), {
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
function getParticipants(token, matchId) {
  return requestJson(send, `/api/matches/${matchId}/participants`, {
    headers: bearer(token),
  });
}
function cancelMatch(token, matchId) {
  return requestJson(send, `/api/matches/${matchId}/cancel`, {
    method: "POST",
    headers: bearer(token),
  });
}
async function namedSession(displayName) {
  const account = await createNamedAccount(send, displayName);
  const { token } = await openSession(send, account);
  return { ...account, token };
}
async function publishTrackedMatch(token, overrides = {}) {
  const match = await createMatch(send, token, {
    venue: `Ayrılma Salonu ${randomUUID()}`,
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
function expectLeaveSuccess(result) {
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  return expectAvailabilityShape(result.body);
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
async function joinAsMain(token, matchId) {
  const joined = await joinMatch(token, matchId);
  expect(joined.status, JSON.stringify(joined.body)).toBe(201);
  expect(joined.body.myStatus).toBe("main");
  return joined.body;
}
async function expectUnregistered(token, matchId, email) {
  expect(
    expectAvailabilityShape((await getAvailability(token, matchId)).body)
  ).toMatchObject({ myStatus: null, offerExpiresAt: null });
  expect(await registrationsOf(matchId, email)).toEqual([]);
}
async function expectRejectedLeave(result, before, status, error) {
  if (error === undefined) {
    expect(result.status).toBe(status);
  } else {
    expect(result).toEqual({ status, body: { error } });
  }
  expect(await storedRegistrations(before.matchId)).toEqual(
    before.registrations
  );
  const availability = await getAvailability(before.token, before.matchId);
  expect(availability.status).toBe(200);
  expectAvailabilityShape(availability.body);
}

describe("POST /api/matches/:id/leave", () => {
  it("removes the main registration and returns the availability fields", async () => {
    const owner = await namedSession("Maç Sahibi");
    const player = await namedSession("Ayrılan Asil");
    const other = await namedSession("Kalan Asil");
    const match = await publishTrackedMatch(owner.token, {
      startsAt: hoursFromNow(8),
      leaveDeadline: hoursFromNow(4),
    });
    await joinAsMain(player.token, match.id);
    await joinAsMain(other.token, match.id);
    const before = expectAvailabilityShape(
      (await getAvailability(player.token, match.id)).body
    );
    expect(before).toMatchObject({
      mainAvailable: 10,
      reserveAvailable: 2,
      myStatus: "main",
      offerExpiresAt: null,
    });
    const otherBefore = await registrationsOf(match.id, other.email);
    const raw = await send(leavePath(match.id), {
      method: "POST",
      headers: bearer(player.token),
    });
    const text = await raw.text();
    expect(raw.status, text).toBe(200);
    const body = expectLeaveSuccess({
      status: raw.status,
      body: JSON.parse(text),
    });
    expect(body).toMatchObject({
      mainAvailable: before.mainAvailable + 1,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });
    for (const secret of [
      player.email,
      player.authName,
      player.displayName ?? "Ayrılan Asil",
      owner.email,
      other.email,
      "Ayrılan Asil",
      "Maç Sahibi",
      "Kalan Asil",
      "@",
      "phone",
      "telefon",
    ]) {
      expect(text.toLowerCase()).not.toContain(secret.toLowerCase());
    }
    await expectUnregistered(player.token, match.id, player.email);
    expect(await registrationsOf(match.id, other.email)).toEqual(otherBefore);
    expect(
      expectAvailabilityShape(
        (await getAvailability(other.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 11,
      myStatus: "main",
      offerExpiresAt: null,
    });
  });

  it("lets the owner leave their own main registration", async () => {
    const owner = await namedSession("Ayrılan Sahip");
    const match = await publishTrackedMatch(owner.token);
    await joinAsMain(owner.token, match.id);
    const body = expectLeaveSuccess(await leaveMatch(owner.token, match.id));
    expect(body).toMatchObject({
      mainAvailable: 12,
      myStatus: null,
      offerExpiresAt: null,
    });
    await expectUnregistered(owner.token, match.id, owner.email);
  });

  it("accepts leave at the exact leave deadline", async () => {
    const owner = await namedSession("Sınır Sahibi");
    const player = await namedSession("Tam Sınır Oyuncusu");
    const boundary = new Date();
    const match = await publishTrackedMatch(owner.token, {
      startsAt: new Date(boundary.getTime() + 6 * 3600_000).toISOString(),
      leaveDeadline: new Date(boundary.getTime() + 3 * 3600_000).toISOString(),
    });
    await joinAsMain(player.token, match.id);
    await alterMatch(match.id, { leaveDeadline: boundary.toISOString() });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(boundary);
    const body = expectLeaveSuccess(await leaveMatch(player.token, match.id));
    expect(body).toMatchObject({ myStatus: null, offerExpiresAt: null });
    expect(await registrationsOf(match.id, player.email)).toEqual([]);
  });

  it("keeps GET /api/matches, availability, and GET /api/matches/:id contracts after leave", async () => {
    const owner = await namedSession("Sözleşme Sahibi");
    const player = await namedSession("Sözleşme Oyuncusu");
    const match = await publishTrackedMatch(owner.token, {
      startsAt: hoursFromNow(10),
      leaveDeadline: hoursFromNow(5),
    });
    await joinAsMain(player.token, match.id);
    expectLeaveSuccess(await leaveMatch(player.token, match.id));

    const list = await getMatches(player.token);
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
      mainAvailable: 12,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });

    const availability = await getAvailability(player.token, match.id);
    expect(availability.status).toBe(200);
    expectAvailabilityShape(availability.body);
    expect(availability.body).toMatchObject({
      mainAvailable: 12,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });

    const detail = await getMatch(send, player.token, match.id);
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
  });
});

describe("POST /api/matches/:id/leave without a registration", () => {
  it("returns 200 for an unregistered account and creates no row", async () => {
    const owner = await namedSession("Kayıtsız Sahip");
    const player = await namedSession("Kayıtsız Oyuncu");
    const match = await publishTrackedMatch(owner.token);
    const body = expectLeaveSuccess(await leaveMatch(player.token, match.id));
    expect(body).toMatchObject({
      mainAvailable: 12,
      myStatus: null,
      offerExpiresAt: null,
    });
    await expectUnregistered(player.token, match.id, player.email);
  });

  it("treats a repeated leave after a lost response as already left", async () => {
    const owner = await namedSession("Tekrar Sahibi");
    const player = await namedSession("Tekrar Ayrılan");
    const match = await publishTrackedMatch(owner.token);
    await joinAsMain(player.token, match.id);
    expectLeaveSuccess(await leaveMatch(player.token, match.id));
    const retry = expectLeaveSuccess(await leaveMatch(player.token, match.id));
    expect(retry).toMatchObject({
      myStatus: null,
      offerExpiresAt: null,
      mainAvailable: 12,
    });
    await expectUnregistered(player.token, match.id, player.email);
  });

  it("does not restore a previous registration on a later leave", async () => {
    const owner = await namedSession("Geri Getirme Sahibi");
    const player = await namedSession("Eski Asil");
    const match = await publishTrackedMatch(owner.token);
    await joinAsMain(player.token, match.id);
    expectLeaveSuccess(await leaveMatch(player.token, match.id));
    expectLeaveSuccess(await leaveMatch(player.token, match.id));
    await expectUnregistered(player.token, match.id, player.email);
  });

  it.each([
    [
      "canceled",
      async (match) => {
        expect((await cancelMatch(match.ownerToken, match.id)).status).toBe(
          200
        );
      },
    ],
    [
      "after the leave deadline",
      async (match) => {
        await alterMatch(match.id, { leaveDeadline: hoursFromNow(-1) });
      },
    ],
    [
      "started",
      async (match) => {
        await alterMatch(match.id, {
          startsAt: hoursFromNow(-1),
          leaveDeadline: hoursFromNow(-2),
        });
      },
    ],
  ])(
    "returns 200 for an unregistered account when the match is %s",
    async (_case, prepare) => {
      const owner = await namedSession("Durum Sahibi");
      const player = await namedSession("Durum Kayıtsız");
      const match = await publishTrackedMatch(owner.token);
      await prepare({ ...match, ownerToken: owner.token });
      const body = expectLeaveSuccess(await leaveMatch(player.token, match.id));
      expect(body).toMatchObject({ myStatus: null, offerExpiresAt: null });
      expect(await registrationsOf(match.id, player.email)).toEqual([]);
    }
  );
});

describe("POST /api/matches/:id/leave errors", () => {
  it("returns 401 without a valid session", async () => {
    const owner = await namedSession("Oturum Sahibi");
    const player = await namedSession("Oturumlu Asil");
    const match = await publishTrackedMatch(owner.token);
    await joinAsMain(player.token, match.id);
    const before = {
      matchId: match.id,
      token: player.token,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedLeave(await leaveMatch(null, match.id), before, 401);
    await expectRejectedLeave(
      await leaveMatch("gecersiz-belirtec", match.id),
      before,
      401
    );
    expect((await registrationsOf(match.id, player.email))[0].status).toBe(
      "main"
    );
    expectLeaveSuccess(await leaveMatch(player.token, match.id));
    await expectUnregistered(player.token, match.id, player.email);
  });

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("answers match_not_found for %s id", async (_case, id) => {
    const player = await namedSession("Kayıp Maç");
    expect(await leaveMatch(player.token, id)).toEqual({
      status: 404,
      body: { error: "match_not_found" },
    });
  });

  it("returns match_canceled, keeps the main row, and still lists it for the owner", async () => {
    const owner = await namedSession("İptal Sahibi");
    const player = await namedSession("İptal Asil");
    const match = await publishTrackedMatch(owner.token);
    await joinAsMain(player.token, match.id);
    expect((await cancelMatch(owner.token, match.id)).status).toBe(200);
    const before = {
      matchId: match.id,
      token: player.token,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedLeave(
      await leaveMatch(player.token, match.id),
      before,
      409,
      "match_canceled"
    );
    expect(await registrationsOf(match.id, player.email)).toHaveLength(1);
    expect((await registrationsOf(match.id, player.email))[0].status).toBe(
      "main"
    );
    const participants = await getParticipants(owner.token, match.id);
    expect(participants.status).toBe(200);
    expect(participants.body.main).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ displayName: "İptal Asil" }),
      ])
    );
  });

  it("returns leave_deadline_passed after the deadline and keeps the main row", async () => {
    const owner = await namedSession("Süre Sahibi");
    const player = await namedSession("Geç Kalan Asil");
    const match = await publishTrackedMatch(owner.token, {
      startsAt: hoursFromNow(6),
      leaveDeadline: hoursFromNow(3),
    });
    await joinAsMain(player.token, match.id);
    await alterMatch(match.id, { leaveDeadline: hoursFromNow(-1) });
    const before = {
      matchId: match.id,
      token: player.token,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedLeave(
      await leaveMatch(player.token, match.id),
      before,
      409,
      "leave_deadline_passed"
    );
    expect((await registrationsOf(match.id, player.email))[0].status).toBe(
      "main"
    );
    expect(
      expectAvailabilityShape(
        (await getAvailability(player.token, match.id)).body
      )
    ).toMatchObject({ myStatus: "main", offerExpiresAt: null });
  });

  it.each([
    ["after the start", -60 * 60 * 1000],
    ["at the exact start time", 0],
  ])(
    "returns match_started %s and keeps the main row",
    async (_case, offset) => {
      const owner = await namedSession("Başlamış Sahip");
      const player = await namedSession("Başlamış Asil");
      const match = await publishTrackedMatch(owner.token);
      await joinAsMain(player.token, match.id);
      const now = new Date();
      await alterMatch(match.id, {
        startsAt: new Date(now.getTime() + offset).toISOString(),
        leaveDeadline: new Date(
          now.getTime() - 2 * 60 * 60 * 1000
        ).toISOString(),
      });
      const before = {
        matchId: match.id,
        token: player.token,
        registrations: await storedRegistrations(match.id),
      };
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(now);
      const result = await leaveMatch(player.token, match.id);
      vi.useRealTimers();
      await expectRejectedLeave(result, before, 409, "match_started");
      expect((await registrationsOf(match.id, player.email))[0].status).toBe(
        "main"
      );
    }
  );

  it("does not change reserve or offer rows when another player leaves", async () => {
    const owner = await namedSession("Kayıt Sahibi");
    const player = await namedSession("Ayrılan Oyuncu");
    const match = await publishTrackedMatch(owner.token);
    await joinAsMain(player.token, match.id);
    const [reservePlayer, offerPlayer] = await registerPlayers(send, match.id, [
      {
        displayName: "Mevcut Yedek",
        status: "reserve",
        confirmedAt: minutesFromNow(-20),
      },
      {
        displayName: "Mevcut Teklif",
        status: "offer",
        confirmedAt: minutesFromNow(-10),
        offerExpiresAt: minutesFromNow(20),
      },
    ]);
    const beforeReserve = await registrationsOf(match.id, reservePlayer.email);
    const beforeOffer = await registrationsOf(match.id, offerPlayer.email);
    expectLeaveSuccess(await leaveMatch(player.token, match.id));
    expect(await registrationsOf(match.id, reservePlayer.email)).toEqual(
      beforeReserve
    );
    expect(await registrationsOf(match.id, offerPlayer.email)).toEqual(
      beforeOffer
    );
    expect(await registrationsOf(match.id, player.email)).toEqual([]);
  });
});
