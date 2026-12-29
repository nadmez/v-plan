import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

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
  hoursFromNow,
} from "./helpers/matches";
import {
  addRegistration,
  closeRegistrationPool,
  createNamedAccount,
  registerPlayers,
  type RegisteredPlayer,
} from "./helpers/registrations";

const isoPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

let send: Send;

beforeAll(async () => {
  const { app } = await import("../server/app");
  send = (path, init) => app.request(path, init);
});

afterAll(async () => {
  const { authPool } = await import("../lib/auth");
  await Promise.all([
    closeAccountPool(),
    closeMatchPool(),
    closeRegistrationPool(),
    authPool.end(),
  ]);
});

const participantsPath = (matchId: string) =>
  `/api/matches/${matchId}/participants`;

function getParticipants(token: string, matchId: string): Promise<ApiResult> {
  return requestJson(send, participantsPath(matchId), {
    headers: bearer(token),
  });
}

async function newToken(): Promise<string> {
  return (await openSession(send, await createAccount())).token;
}

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60 * 1000);

/** The exact item of a player: any other field fails toEqual. */
function itemOf({ id, displayName, confirmedAt }: RegisteredPlayer) {
  return {
    id,
    displayName,
    confirmedAt: expect.toSatisfy(
      (value: string) =>
        isoPattern.test(value) && Date.parse(value) === confirmedAt.getTime(),
      `ISO time of ${confirmedAt.toISOString()}`
    ),
  };
}

describe("GET /api/matches/:id/participants", () => {
  it("groups the players by status, oldest first, with only the agreed fields", async () => {
    const token = await newToken();
    const { id } = await createMatch(send, token);
    // Neither the insert order nor its reverse is the order of the times.
    const [main2, reserve2, main3, offer2, main1, reserve1, offer1] =
      await registerPlayers(send, id, [
        {
          displayName: "Asil İki",
          status: "main",
          confirmedAt: minutesAgo(20),
        },
        {
          displayName: "Yedek İki",
          status: "reserve",
          confirmedAt: minutesAgo(5),
        },
        { displayName: "Asil Üç", status: "main", confirmedAt: minutesAgo(10) },
        {
          displayName: "Teklif İki",
          status: "offer",
          confirmedAt: minutesAgo(1),
          offerExpiresAt: minutesAgo(-60),
        },
        {
          displayName: "Asil Bir",
          status: "main",
          confirmedAt: minutesAgo(30),
        },
        {
          displayName: "Yedek Bir",
          status: "reserve",
          confirmedAt: minutesAgo(25),
        },
        {
          displayName: "Teklif Bir",
          status: "offer",
          confirmedAt: minutesAgo(15),
          offerExpiresAt: minutesAgo(-30),
        },
      ]);

    const result = await getParticipants(token, id);
    expect(result).toEqual({
      status: 200,
      body: {
        main: [main1, main2, main3].map(itemOf),
        reserve: [reserve1, reserve2].map(itemOf),
        offers: [offer1, offer2].map(itemOf),
      },
    });
    const groups = result.body as Record<string, object[]>;
    for (const item of Object.values(groups).flat()) {
      expect(Object.keys(item).sort()).toEqual([
        "confirmedAt",
        "displayName",
        "id",
      ]);
    }
  });

  it("returns three empty groups without the publisher", async () => {
    const owner = await createNamedAccount(send, "Maç Sahibi");
    const { token } = await openSession(send, owner);
    const { id } = await createMatch(send, token);

    expect(await getParticipants(token, id)).toEqual({
      status: 200,
      body: { main: [], reserve: [], offers: [] },
    });
  });

  it("excludes the registrations of another match", async () => {
    const token = await newToken();
    const first = await createMatch(send, token);
    const second = await createMatch(send, token);
    const [player] = await registerPlayers(send, first.id, [
      { displayName: "İki Maçlı", status: "main", confirmedAt: minutesAgo(9) },
    ]);
    const inSecond = { status: "reserve", confirmedAt: minutesAgo(3) } as const;
    const secondId = await addRegistration(second.id, player.email, inSecond);

    expect(await getParticipants(token, first.id)).toEqual({
      status: 200,
      body: { main: [itemOf(player)], reserve: [], offers: [] },
    });
    expect(await getParticipants(token, second.id)).toEqual({
      status: 200,
      body: {
        main: [],
        reserve: [itemOf({ ...player, ...inSecond, id: secondId })],
        offers: [],
      },
    });
  });

  it("has no e-mail address or Better Auth name in the raw body", async () => {
    const token = await newToken();
    const { id } = await createMatch(send, token);
    const [player] = await registerPlayers(send, id, [
      {
        displayName: "Görünen Oyuncu",
        status: "main",
        confirmedAt: new Date(),
      },
    ]);

    const response = await send(participantsPath(id), {
      headers: bearer(token),
    });
    const rawBody = await response.text();

    expect(response.status).toBe(200);
    expect(rawBody).toContain("Görünen Oyuncu");
    expect(rawBody).not.toContain("@");
    expect(rawBody).not.toContain(player.authName);
  });

  it("returns the same list after the match is canceled", async () => {
    const token = await newToken();
    const { id } = await createMatch(send, token);
    const [main, reserve] = await registerPlayers(send, id, [
      { displayName: "Asil", status: "main", confirmedAt: minutesAgo(8) },
      { displayName: "Yedek", status: "reserve", confirmedAt: minutesAgo(4) },
    ]);
    await alterMatch(id, { canceledAt: hoursFromNow(0) });

    expect(await getParticipants(token, id)).toEqual({
      status: 200,
      body: { main: [itemOf(main)], reserve: [itemOf(reserve)], offers: [] },
    });
  });
});

describe("participants access", () => {
  it.each([
    ["an account without a registration", false],
    ["a registered player", true],
  ])("refuses %s who owns another match", async (_case, registered) => {
    const ownerToken = await newToken();
    const { id } = await createMatch(send, ownerToken);
    const [player] = await registerPlayers(send, id, [
      { displayName: "Kayıtlı", status: "main", confirmedAt: minutesAgo(2) },
    ]);
    const token = registered
      ? (await openSession(send, player)).token
      : await newToken();
    await createMatch(send, token);

    expect(await getParticipants(ownerToken, id)).toEqual({
      status: 200,
      body: { main: [itemOf(player)], reserve: [], offers: [] },
    });
    // The exact body proves that a refusal carries no participant data.
    expect(await getParticipants(token, id)).toEqual({
      status: 403,
      body: { error: "not_match_owner" },
    });
  });

  it.each([
    ["unknown", randomUUID()],
    ["non-UUID", "mac-1"],
  ])("answers match_not_found: %s id", async (_case, id) => {
    expect(await getParticipants(await newToken(), id)).toEqual({
      status: 404,
      body: { error: "match_not_found" },
    });
  });

  // The owner's 200 shows that only the missing session causes the 401.
  it("returns 401 without a valid session", async () => {
    const token = await newToken();
    const { id } = await createMatch(send, token);

    const withoutSession = await requestJson(send, participantsPath(id));
    const invalidToken = await getParticipants("gecersiz-belirtec", id);
    const owner = await getParticipants(token, id);

    expect([withoutSession.status, invalidToken.status, owner.status]).toEqual([
      401, 401, 200,
    ]);
  });
});
