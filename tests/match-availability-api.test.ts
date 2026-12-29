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
  type Match,
  type PublishBody,
} from "./helpers/matches";
import {
  addRegistration,
  closeRegistrationPool,
  createNamedAccount,
  registerPlayers,
  storedRegistrations,
} from "./helpers/registrations";

type AvailabilityResponse = {
  mainAvailable: number;
  reserveAvailable: number;
  myStatus: "main" | "reserve" | "offer" | null;
  offerExpiresAt: string | null;
  serverTime: string;
};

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

// Always the test database, whatever DATABASE_URL says.
const pool = new Pool({
  connectionString: databaseUrl(dbConfig.testDatabase),
});

const createdMatchIds: string[] = [];
let send: Send;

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

const availabilityPath = (matchId: string) =>
  `/api/matches/${matchId}/availability`;

function getAvailability(token: string, matchId: string): Promise<ApiResult> {
  return requestJson(send, availabilityPath(matchId), {
    headers: bearer(token),
  });
}

async function newToken(): Promise<string> {
  return (await openSession(send, await createAccount())).token;
}

async function publishTrackedMatch(
  token: string,
  overrides: Partial<PublishBody> = {}
): Promise<Match> {
  const match = await createMatch(send, token, overrides);
  createdMatchIds.push(match.id);
  return match;
}

const minutesFromNow = (minutes: number) =>
  new Date(Date.now() + minutes * 60 * 1000);

function expectAvailabilityResponse(result: ApiResult): AvailabilityResponse {
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  const body = result.body as AvailabilityResponse;
  expect(Object.keys(body).sort()).toEqual(expectedAvailabilityKeys);
  expect(typeof body.serverTime).toBe("string");
  expect(body.serverTime).toMatch(isoPattern);
  expect(Number.isNaN(Date.parse(body.serverTime))).toBe(false);
  return body;
}

describe("GET /api/matches/:id/availability", () => {
  it("returns 200 with exact keys and full capacity for a match with no registrations", async () => {
    const ownerToken = await newToken();
    const viewerToken = await newToken();
    const match = await publishTrackedMatch(ownerToken, {
      startsAt: hoursFromNow(8),
      leaveDeadline: hoursFromNow(4),
    });

    const body = expectAvailabilityResponse(
      await getAvailability(viewerToken, match.id)
    );
    expect(body).toMatchObject({
      mainAvailable: 12,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });
  });

  it("computes mainAvailable, reserveAvailable, myStatus, and offerExpiresAt without leaking offers or personal data", async () => {
    const owner = await createNamedAccount(send, "Gizli Sahip Adı");
    const { token: ownerToken } = await openSession(send, owner);
    const stranger = await createNamedAccount(send, "Yabancı İzleyici");
    const { token: strangerToken } = await openSession(send, stranger);

    const match = await publishTrackedMatch(ownerToken, {
      startsAt: hoursFromNow(12),
      leaveDeadline: hoursFromNow(6),
    });

    const activeOfferEnd1 = minutesFromNow(12);
    const activeOfferEnd2 = minutesFromNow(18);
    const activeOfferEnd3 = minutesFromNow(25);
    const expiredOfferEnd = minutesFromNow(-5);

    const [
      mainPlayer,
      reservePlayer,
      activeOffer1,
      activeOffer2,
      activeOffer3,
      expiredOffer,
      nullOffer,
    ] = await registerPlayers(send, match.id, [
      {
        displayName: "Asil Gizli Oyuncu",
        status: "main",
        confirmedAt: minutesFromNow(-40),
      },
      {
        displayName: "Yedek Gizli Oyuncu",
        status: "reserve",
        confirmedAt: minutesFromNow(-30),
      },
      {
        displayName: "Aktif Teklif Bir",
        status: "offer",
        confirmedAt: minutesFromNow(-15),
        offerExpiresAt: activeOfferEnd1,
      },
      {
        displayName: "Aktif Teklif İki",
        status: "offer",
        confirmedAt: minutesFromNow(-10),
        offerExpiresAt: activeOfferEnd2,
      },
      {
        displayName: "Aktif Teklif Üç",
        status: "offer",
        confirmedAt: minutesFromNow(-5),
        offerExpiresAt: activeOfferEnd3,
      },
      {
        displayName: "Süresi Dolmuş Teklif",
        status: "offer",
        confirmedAt: minutesFromNow(-50),
        offerExpiresAt: expiredOfferEnd,
      },
      {
        displayName: "Null Süreli Teklif",
        status: "offer",
        confirmedAt: minutesFromNow(-60),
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
      getAvailability(ownerToken, match.id),
      getAvailability((await openSession(send, mainPlayer)).token, match.id),
      getAvailability((await openSession(send, reservePlayer)).token, match.id),
      getAvailability((await openSession(send, activeOffer1)).token, match.id),
      getAvailability((await openSession(send, expiredOffer)).token, match.id),
      getAvailability((await openSession(send, nullOffer)).token, match.id),
      send(availabilityPath(match.id), { headers: bearer(strangerToken) }),
    ]);

    const strangerText = await strangerRaw.text();
    expect(strangerRaw.status).toBe(200);
    const strangerBody = expectAvailabilityResponse({
      status: strangerRaw.status,
      body: JSON.parse(strangerText),
    });

    // Privacy: no email, phone, displayName, or Better Auth name in raw response.
    for (const secret of [
      owner.email,
      owner.authName,
      "Gizli Sahip Adı",
      stranger.email,
      stranger.authName,
      "Yabancı İzleyici",
      mainPlayer.email,
      mainPlayer.displayName,
      reservePlayer.email,
      reservePlayer.displayName,
      activeOffer1.email,
      activeOffer1.displayName,
      activeOffer2.email,
      activeOffer2.displayName,
      activeOffer3.email,
      activeOffer3.displayName,
      expiredOffer.email,
      nullOffer.email,
      "@",
      "phone",
      "telefon",
    ]) {
      expect(strangerText.toLowerCase()).not.toContain(secret.toLowerCase());
    }

    // 1 main + 3 active offers = 4 occupied -> 8 mainAvailable.
    // 1 reserve -> 1 reserveAvailable (3 active offers do NOT consume reserve spots).
    const base = {
      mainAvailable: 8,
      reserveAvailable: 1,
    };

    expect(expectAvailabilityResponse(ownerRes)).toMatchObject({
      ...base,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(expectAvailabilityResponse(mainRes)).toMatchObject({
      ...base,
      myStatus: "main",
      offerExpiresAt: null,
    });
    expect(expectAvailabilityResponse(reserveRes)).toMatchObject({
      ...base,
      myStatus: "reserve",
      offerExpiresAt: null,
    });

    const offerBody = expectAvailabilityResponse(activeOfferRes);
    expect(offerBody).toMatchObject({
      ...base,
      myStatus: "offer",
      offerExpiresAt: expect.toSatisfy(
        (value: unknown) =>
          typeof value === "string" &&
          isoPattern.test(value) &&
          Date.parse(value) === activeOfferEnd1.getTime(),
        `ISO time of ${activeOfferEnd1.toISOString()}`
      ),
    });

    expect(expectAvailabilityResponse(expiredOfferRes)).toMatchObject({
      ...base,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(expectAvailabilityResponse(nullOfferRes)).toMatchObject({
      ...base,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(strangerBody).toMatchObject({
      ...base,
      myStatus: null,
      offerExpiresAt: null,
    });

    // No side effects: GET must not delete, update, or promote registrations or match rows.
    expect(await storedRegistrations(match.id)).toEqual(beforeRegistrations);
    const { rows: afterMatchRows } = await pool.query(
      `SELECT * FROM "match" WHERE id = $1`,
      [match.id]
    );
    expect(afterMatchRows).toEqual(beforeMatchRows);
  });

  it("ignores registrations belonging to other matches", async () => {
    const ownerToken = await newToken();
    const first = await publishTrackedMatch(ownerToken);
    const second = await publishTrackedMatch(ownerToken);

    const [player] = await registerPlayers(send, first.id, [
      {
        displayName: "Birinci Maç Oyuncusu",
        status: "main",
        confirmedAt: minutesFromNow(-10),
      },
    ]);
    await addRegistration(second.id, player.email, {
      status: "reserve",
      confirmedAt: minutesFromNow(-5),
    });
    const otherPlayer = await createAccount();
    await addRegistration(second.id, otherPlayer.email, {
      status: "offer",
      confirmedAt: minutesFromNow(-2),
      offerExpiresAt: minutesFromNow(10),
    });

    const viewerToken = (await openSession(send, player)).token;
    expect(
      expectAvailabilityResponse(await getAvailability(viewerToken, first.id))
    ).toMatchObject({
      mainAvailable: 11,
      reserveAvailable: 2,
      myStatus: "main",
      offerExpiresAt: null,
    });
    expect(
      expectAvailabilityResponse(await getAvailability(viewerToken, second.id))
    ).toMatchObject({
      mainAvailable: 11,
      reserveAvailable: 1,
      myStatus: "reserve",
      offerExpiresAt: null,
    });
  });

  it("keeps the existing GET /api/matches/:id response shape unchanged", async () => {
    const ownerToken = await newToken();
    const viewerToken = await newToken();
    const match = await publishTrackedMatch(ownerToken, {
      venue: `Uyum Salonu ${randomUUID()}`,
      startsAt: hoursFromNow(10),
      leaveDeadline: hoursFromNow(5),
    });

    const result = await getMatch(send, viewerToken, match.id);
    expect(result.status).toBe(200);
    const body = result.body as { match: Match };
    expect(Object.keys(body)).toEqual(["match"]);
    expect(Object.keys(body.match).sort()).toEqual(expectedMatchKeys);
    expect(body.match).toEqual({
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

  it("treats an offer expiring at the exact serverTime boundary as inactive without DB writes", async () => {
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

    const body = expectAvailabilityResponse(
      await getAvailability(offerToken, match.id)
    );
    expect(body).toMatchObject({
      mainAvailable: 12,
      reserveAvailable: 2,
      myStatus: null,
      offerExpiresAt: null,
    });
    expect(await storedRegistrations(match.id)).toEqual(before);
  });

  it("still returns 200 with all 5 availability keys for a canceled match", async () => {
    const ownerToken = await newToken();
    const match = await publishTrackedMatch(ownerToken);
    const [mainPlayer, reservePlayer] = await registerPlayers(send, match.id, [
      {
        displayName: "İptal Asil",
        status: "main",
        confirmedAt: minutesFromNow(-10),
      },
      {
        displayName: "İptal Yedek",
        status: "reserve",
        confirmedAt: minutesFromNow(-5),
      },
    ]);
    await alterMatch(match.id, { canceledAt: hoursFromNow(0) });

    const ownerBody = expectAvailabilityResponse(
      await getAvailability(ownerToken, match.id)
    );
    expect(ownerBody).toMatchObject({
      mainAvailable: 11,
      reserveAvailable: 1,
      myStatus: null,
      offerExpiresAt: null,
    });

    const mainToken = (await openSession(send, mainPlayer)).token;
    expect(
      expectAvailabilityResponse(await getAvailability(mainToken, match.id))
    ).toMatchObject({
      mainAvailable: 11,
      reserveAvailable: 1,
      myStatus: "main",
      offerExpiresAt: null,
    });

    const reserveToken = (await openSession(send, reservePlayer)).token;
    expect(
      expectAvailabilityResponse(await getAvailability(reserveToken, match.id))
    ).toMatchObject({
      mainAvailable: 11,
      reserveAvailable: 1,
      myStatus: "reserve",
      offerExpiresAt: null,
    });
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

    const body = expectAvailabilityResponse(
      await getAvailability(ownerToken, match.id)
    );
    expect(body).toMatchObject({
      mainAvailable: 0,
      reserveAvailable: 0,
    });
  });

  it("returns 401 without a valid session", async () => {
    const ownerToken = await newToken();
    const { id } = await publishTrackedMatch(ownerToken);

    const withoutSession = await requestJson(send, availabilityPath(id));
    const invalidToken = await getAvailability("gecersiz-belirtec", id);
    const valid = await getAvailability(ownerToken, id);

    expect([withoutSession.status, invalidToken.status, valid.status]).toEqual([
      401, 401, 200,
    ]);
  });

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("answers match_not_found for %s id", async (_case, id) => {
    expect(await getAvailability(await newToken(), id)).toEqual({
      status: 404,
      body: { error: "match_not_found" },
    });
  });
});
