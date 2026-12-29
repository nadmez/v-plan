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
const availabilityPath = (matchId) => `/api/matches/${matchId}/availability`;
const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60 * 1000);

function joinMatch(token, matchId, via = send) {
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
function getParticipants(token, matchId) {
  return requestJson(send, `/api/matches/${matchId}/participants`, {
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
  const match = await createMatch(send, token, overrides);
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
function expectJoinSuccess(result, status) {
  expect(result.status, JSON.stringify(result.body)).toBe(status);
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
async function expectRejectedJoin(result, before, status, error) {
  if (error === undefined) {
    expect(result.status).toBe(status);
  } else {
    expect(result).toEqual({ status, body: { error } });
  }
  expect(await storedRegistrations(before.matchId)).toEqual(
    before.registrations
  );
}

describe("POST /api/matches/:id/join", () => {
  it("creates one main registration and returns the availability fields", async () => {
    const owner = await namedSession("Maç Sahibi");
    const player = await namedSession("Asil Katılan");
    const match = await publishTrackedMatch(owner.token, {
      startsAt: hoursFromNow(8),
      leaveDeadline: hoursFromNow(4),
    });
    const before = expectAvailabilityShape(
      (await getAvailability(player.token, match.id)).body
    );
    expect(before).toMatchObject({
      mainAvailable: 12,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });
    const joinedAt = Date.now();
    const raw = await send(joinPath(match.id), {
      method: "POST",
      headers: bearer(player.token),
    });
    const text = await raw.text();
    expect(raw.status, text).toBe(201);
    const body = expectJoinSuccess(
      { status: raw.status, body: JSON.parse(text) },
      201
    );
    expect(body).toMatchObject({
      mainAvailable: before.mainAvailable - 1,
      reserveAvailable: 2,
      myStatus: "main",
      offerExpiresAt: null,
    });
    for (const secret of [
      player.email,
      player.authName,
      player.displayName ?? "Asil Katılan",
      owner.email,
      "Asil Katılan",
      "Maç Sahibi",
      "@",
      "phone",
      "telefon",
    ]) {
      expect(text.toLowerCase()).not.toContain(secret.toLowerCase());
    }
    expect(
      expectAvailabilityShape(
        (await getAvailability(player.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 11,
      myStatus: "main",
      offerExpiresAt: null,
    });
    const rows = await registrationsOf(match.id, player.email);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("main");
    expect(rows[0].offerExpiresAt).toBeNull();
    expect(rows[0].confirmedAt).toBeInstanceOf(Date);
    expect(rows[0].confirmedAt.getTime()).toBeGreaterThanOrEqual(
      joinedAt - 1000
    );
    expect(rows[0].confirmedAt.getTime()).toBeLessThanOrEqual(
      Date.now() + 1000
    );
    const participants = await getParticipants(owner.token, match.id);
    expect(participants.status).toBe(200);
    expect(participants.body.main).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          displayName: "Asil Katılan",
          confirmedAt: expect.toSatisfy(
            (value) =>
              typeof value === "string" &&
              isoPattern.test(value) &&
              Date.parse(value) === rows[0].confirmedAt.getTime(),
            `ISO time of ${rows[0].confirmedAt.toISOString()}`
          ),
        }),
      ])
    );
  });

  it("lets the owner join and does not auto-register the owner on publish", async () => {
    const owner = await namedSession("Katılan Sahip");
    const match = await publishTrackedMatch(owner.token);
    expect(
      expectAvailabilityShape(
        (await getAvailability(owner.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 12,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(await registrationsOf(match.id, owner.email)).toEqual([]);
    const body = expectJoinSuccess(await joinMatch(owner.token, match.id), 201);
    expect(body).toMatchObject({
      mainAvailable: 11,
      myStatus: "main",
      offerExpiresAt: null,
    });
    expect(await registrationsOf(match.id, owner.email)).toHaveLength(1);
    expect((await registrationsOf(match.id, owner.email))[0].status).toBe(
      "main"
    );
  });

  it("accepts a new join after the leave deadline, including at the exact deadline", async () => {
    const owner = await namedSession("Süre Sahibi");
    const latePlayer = await namedSession("Geç Katılan");
    const exactPlayer = await namedSession("Tam Sınır");
    const lateMatch = await publishTrackedMatch(owner.token, {
      startsAt: hoursFromNow(6),
      leaveDeadline: hoursFromNow(3),
    });
    await alterMatch(lateMatch.id, { leaveDeadline: hoursFromNow(-1) });
    expectJoinSuccess(await joinMatch(latePlayer.token, lateMatch.id), 201);
    expect(
      (await registrationsOf(lateMatch.id, latePlayer.email))[0].status
    ).toBe("main");

    const boundary = new Date();
    const exactMatch = await publishTrackedMatch(owner.token, {
      startsAt: new Date(boundary.getTime() + 6 * 3600_000).toISOString(),
      leaveDeadline: new Date(boundary.getTime() + 3 * 3600_000).toISOString(),
    });
    await alterMatch(exactMatch.id, { leaveDeadline: boundary.toISOString() });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(boundary);
    expectJoinSuccess(await joinMatch(exactPlayer.token, exactMatch.id), 201);
    expect(
      (await registrationsOf(exactMatch.id, exactPlayer.email))[0].status
    ).toBe("main");
  });

  it("keeps an active offer occupying a main spot and refuses join when mainAvailable is 0", async () => {
    const owner = await namedSession("Teklif Sahibi");
    const player = await namedSession("Dolu Asil Adayı");
    const match = await publishTrackedMatch(owner.token);
    await fillMainSpots(match.id, 11);
    const offerPlayer = await createAccount();
    await addRegistration(match.id, offerPlayer.email, {
      status: "offer",
      confirmedAt: minutesFromNow(-5),
      offerExpiresAt: minutesFromNow(15),
    });
    expect(
      expectAvailabilityShape(
        (await getAvailability(player.token, match.id)).body
      )
    ).toMatchObject({ mainAvailable: 0 });
    const before = {
      matchId: match.id,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedJoin(
      await joinMatch(player.token, match.id),
      before,
      409,
      "main_full"
    );
    expect(await registrationsOf(match.id, player.email)).toEqual([]);
  });

  it("does not change existing reserve or offer rows when another player joins", async () => {
    const owner = await namedSession("Kayıt Sahibi");
    const player = await namedSession("Yeni Asil");
    const match = await publishTrackedMatch(owner.token);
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
    expectJoinSuccess(await joinMatch(player.token, match.id), 201);
    expect(await registrationsOf(match.id, reservePlayer.email)).toEqual(
      beforeReserve
    );
    expect(await registrationsOf(match.id, offerPlayer.email)).toEqual(
      beforeOffer
    );
  });

  it("keeps GET /api/matches, availability, and GET /api/matches/:id contracts after join", async () => {
    const owner = await namedSession("Sözleşme Sahibi");
    const player = await namedSession("Sözleşme Oyuncusu");
    const match = await publishTrackedMatch(owner.token, {
      venue: `Katılım Salonu ${randomUUID()}`,
      startsAt: hoursFromNow(10),
      leaveDeadline: hoursFromNow(5),
    });
    expectJoinSuccess(await joinMatch(player.token, match.id), 201);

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
      mainAvailable: 11,
      reserveAvailable: 2,
      myStatus: "main",
      offerExpiresAt: null,
    });

    const availability = await getAvailability(player.token, match.id);
    expect(availability.status).toBe(200);
    expectAvailabilityShape(availability.body);
    expect(availability.body).toMatchObject({
      mainAvailable: 11,
      reserveAvailable: 2,
      myStatus: "main",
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

describe("POST /api/matches/:id/join retries", () => {
  it("returns 200 for an existing main registration without creating a second row or changing confirmedAt", async () => {
    const owner = await namedSession("Tekrar Sahibi");
    const player = await namedSession("Tekrar Oyuncusu");
    const match = await publishTrackedMatch(owner.token);
    expectJoinSuccess(await joinMatch(player.token, match.id), 201);
    const first = await registrationsOf(match.id, player.email);
    expect(first).toHaveLength(1);
    const retry = expectJoinSuccess(
      await joinMatch(player.token, match.id),
      200
    );
    expect(retry).toMatchObject({
      myStatus: "main",
      offerExpiresAt: null,
      mainAvailable: 11,
    });
    const second = await registrationsOf(match.id, player.email);
    expect(second).toHaveLength(1);
    expect(second[0].id).toBe(first[0].id);
    expect(second[0].status).toBe("main");
    expect(second[0].confirmedAt.getTime()).toBe(
      first[0].confirmedAt.getTime()
    );
    expect(
      expectAvailabilityShape(
        (await getAvailability(player.token, match.id)).body
      ).myStatus
    ).toBe("main");
  });

  it("leaves a single active registration after two concurrent joins from the same account", async () => {
    const owner = await namedSession("Eşzamanlı Sahip");
    const player = await namedSession("Eşzamanlı Oyuncu");
    const match = await publishTrackedMatch(owner.token);
    const results = await Promise.all([
      joinMatch(player.token, match.id, sendHttp),
      joinMatch(player.token, match.id, sendHttp),
    ]);
    for (const result of results) {
      expect([200, 201], JSON.stringify(result)).toContain(result.status);
      expectAvailabilityShape(result.body);
      expect(result.body.myStatus).toBe("main");
    }
    const rows = await registrationsOf(match.id, player.email);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("main");
    expect(
      (await storedRegistrations(match.id)).filter(
        (row) => row.userId === rows[0].userId
      )
    ).toHaveLength(1);
  });
});

describe("POST /api/matches/:id/join errors", () => {
  it("returns 401 without a valid session", async () => {
    const owner = await namedSession("Oturum Sahibi");
    const player = await namedSession("Oturumlu Aday");
    const match = await publishTrackedMatch(owner.token);
    const before = {
      matchId: match.id,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedJoin(await joinMatch(null, match.id), before, 401);
    await expectRejectedJoin(
      await joinMatch("gecersiz-belirtec", match.id),
      before,
      401
    );
    expectJoinSuccess(await joinMatch(player.token, match.id), 201);
  });

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("answers match_not_found for %s id", async (_case, id) => {
    const player = await namedSession("Kayıp Maç");
    expect(await joinMatch(player.token, id)).toEqual({
      status: 404,
      body: { error: "match_not_found" },
    });
  });

  it("returns display_name_required and creates no registration", async () => {
    const owner = await namedSession("Adsız Sahip");
    const player = await unnamedSession();
    const match = await publishTrackedMatch(owner.token);
    const before = {
      matchId: match.id,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedJoin(
      await joinMatch(player.token, match.id),
      before,
      409,
      "display_name_required"
    );
    expect(await registrationsOf(match.id, player.email)).toEqual([]);
    expect(
      expectAvailabilityShape(
        (await getAvailability(player.token, match.id)).body
      )
    ).toMatchObject({ myStatus: null, mainAvailable: 12 });
  });

  it("returns match_canceled, creates no new row, and keeps existing registrations", async () => {
    const owner = await namedSession("İptal Sahibi");
    const player = await namedSession("İptal Adayı");
    const match = await publishTrackedMatch(owner.token);
    const [mainPlayer] = await registerPlayers(send, match.id, [
      {
        displayName: "İptal Asil",
        status: "main",
        confirmedAt: minutesFromNow(-10),
      },
    ]);
    await alterMatch(match.id, { canceledAt: hoursFromNow(0) });
    const before = {
      matchId: match.id,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedJoin(
      await joinMatch(player.token, match.id),
      before,
      409,
      "match_canceled"
    );
    expect(await registrationsOf(match.id, player.email)).toEqual([]);
    expect(await registrationsOf(match.id, mainPlayer.email)).toHaveLength(1);
    expect(
      expectAvailabilityShape(
        (await getAvailability(owner.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 11,
      myStatus: null,
    });
  });

  it.each([
    ["after the start", -60 * 60 * 1000],
    ["at the exact start time", 0],
  ])(
    "returns match_started %s and creates no registration",
    async (_case, offset) => {
      const owner = await namedSession("Başlamış Sahip");
      const player = await namedSession("Başlamış Aday");
      const match = await publishTrackedMatch(owner.token);
      const now = new Date();
      await alterMatch(match.id, {
        startsAt: new Date(now.getTime() + offset).toISOString(),
        leaveDeadline: new Date(
          now.getTime() - 2 * 60 * 60 * 1000
        ).toISOString(),
      });
      const before = {
        matchId: match.id,
        registrations: await storedRegistrations(match.id),
      };
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(now);
      const result = await joinMatch(player.token, match.id);
      vi.useRealTimers();
      await expectRejectedJoin(result, before, 409, "match_started");
      expect(await registrationsOf(match.id, player.email)).toEqual([]);
    }
  );

  it("returns main_full when main spots are gone, even if reserve spots remain", async () => {
    const owner = await namedSession("Dolu Sahip");
    const player = await namedSession("Yedeksiz Aday");
    const match = await publishTrackedMatch(owner.token);
    await fillMainSpots(match.id, 12);
    expect(
      expectAvailabilityShape(
        (await getAvailability(player.token, match.id)).body
      )
    ).toMatchObject({
      mainAvailable: 0,
      reserveAvailable: 2,
      myStatus: null,
    });
    const before = {
      matchId: match.id,
      registrations: await storedRegistrations(match.id),
    };
    await expectRejectedJoin(
      await joinMatch(player.token, match.id),
      before,
      409,
      "main_full"
    );
    expect(await registrationsOf(match.id, player.email)).toEqual([]);
  });

  it.each([
    ["reserve", { status: "reserve" }],
    [
      "offer",
      {
        status: "offer",
        offerExpiresAt: minutesFromNow(15),
      },
    ],
  ])(
    "returns already_registered for an active %s registration and leaves it unchanged",
    async (_case, registration) => {
      const owner = await namedSession("Kayıtlı Sahip");
      const player = await namedSession("Zaten Kayıtlı");
      const match = await publishTrackedMatch(owner.token);
      await addRegistration(match.id, player.email, {
        ...registration,
        confirmedAt: minutesFromNow(-8),
      });
      const before = {
        matchId: match.id,
        registrations: await storedRegistrations(match.id),
      };
      await expectRejectedJoin(
        await joinMatch(player.token, match.id),
        before,
        409,
        "already_registered"
      );
      expect((await registrationsOf(match.id, player.email))[0].status).toBe(
        registration.status
      );
      expect(
        expectAvailabilityShape(
          (await getAvailability(player.token, match.id)).body
        )
      ).toMatchObject({ myStatus: registration.status });
    }
  );
});
