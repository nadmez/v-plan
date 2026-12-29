/**
 * @vitest-environment jsdom
 */
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { hasSession } from "../src/lib/api";
import { signInWithEmail } from "../src/lib/sign-in";
import { signOut } from "../src/lib/sign-out";
import { databaseUrl, dbConfig } from "../server/db/config";
import { closeAccountPool, createAccount } from "./helpers/accounts";
import {
  bearer,
  openSession,
  putDisplayName,
  requestJson,
  sendHttp,
} from "./helpers/api";
import { localTime } from "./helpers/date-time-field";
import {
  englishCopy,
  openScreen,
  pressWhenEnabled,
  resetNavigation,
} from "./helpers/match-screens";
import { closeMatchPool, createMatch } from "./helpers/matches";
import { navigation } from "./helpers/native-modules";
import {
  addRegistration,
  closeRegistrationPool,
} from "./helpers/registrations";
import { button, unmountScreen, visibleText, waitFor } from "./helpers/screen";

vi.mock("react-native", async () =>
  (await import("./helpers/native-modules")).reactNativeMock()
);
vi.mock("expo-router", async () =>
  (await import("./helpers/native-modules")).expoRouterMock()
);

const joinLabel = "Katıl";
const waitlistLabel = "Yedek yazıl";
const confirmedLabel = "Asil yerin kesinleşti";
const waitlistedLabel = "Yedek listesindesin";
const mainFullError = "Asil yer kalmadı.";
const englishDetailCopy =
  /\b(availability|offer|offers|expires?|remaining|minutes?|full|canceled|cancelled|started|participant|participants|players?|edit|join|waitlist)\b/i;
const pool = new Pool({
  connectionString: databaseUrl(dbConfig.testDatabase),
});
const createdMatchIds = [];

afterEach(async () => {
  unmountScreen();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetNavigation();
  await signOut();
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
    await Promise.all([
      pool.end(),
      closeAccountPool(),
      closeMatchPool(),
      closeRegistrationPool(),
    ]);
  }
});

const joinPath = (id) => `/api/matches/${id}/join`;
const availabilityPath = (id) => `/api/matches/${id}/availability`;
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

function trackRequests(matchPath) {
  const requests = [];
  const currentFetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input, init) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request?.url ?? String(input));
    const method = (init?.method ?? request?.method ?? "GET").toUpperCase();
    if (matchPath(url.pathname, method)) {
      requests.push(`${method} ${url.pathname}`);
    }
    return currentFetch(input, init);
  });
  return requests;
}
async function signInNamed(displayName) {
  const account = await createAccount();
  const { token } = await openSession(sendHttp, account);
  expect((await putDisplayName(sendHttp, token, displayName)).status).toBe(200);
  expect(await signInWithEmail(account.email, account.password)).toEqual({
    ok: true,
  });
  return { ...account, token, displayName };
}
async function namedToken(displayName) {
  const account = await createAccount();
  const { token } = await openSession(sendHttp, account);
  expect((await putDisplayName(sendHttp, token, displayName)).status).toBe(200);
  return { ...account, token, displayName };
}
async function publishAs(account, matchVenue) {
  const { token } = await openSession(sendHttp, account);
  const match = await createMatch(sendHttp, token, {
    venue: matchVenue,
    startsAt: localTime(7, 19, 30).toISOString(),
    leaveDeadline: localTime(5, 18, 15).toISOString(),
  });
  createdMatchIds.push(match.id);
  return match;
}
async function fillMainSpots(matchId, count) {
  const confirmedAt = new Date(Date.now() - 10_000);
  for (let index = 0; index < count; index += 1) {
    const occupant = await createAccount();
    await addRegistration(matchId, occupant.email, {
      status: "main",
      confirmedAt,
    });
  }
}
async function fillReserveSpots(matchId, count) {
  const confirmedAt = new Date(Date.now() - 8_000);
  for (let index = 0; index < count; index += 1) {
    const occupant = await createAccount();
    await addRegistration(matchId, occupant.email, {
      status: "reserve",
      confirmedAt,
    });
  }
}
async function openDetail(id) {
  navigation.params = { id };
  await openScreen("match-detail-screen");
}
function matchCard(cardVenue) {
  const candidates = Array.from(
    document.querySelectorAll("button, [role='button']")
  ).filter((element) => element.textContent?.includes(cardVenue));
  expect(candidates, `kart bulunamadı: ${cardVenue}`).toHaveLength(1);
  return candidates[0];
}
function expectTurkish() {
  const text = visibleText();
  expect(text).not.toMatch(englishCopy);
  expect(text).not.toMatch(englishDetailCopy);
}
function expectNoJoinActions() {
  expect(button(joinLabel), `görünen: ${visibleText()}`).toBeUndefined();
  expect(visibleText()).not.toContain(joinLabel);
  expect(button(waitlistLabel)).toBeUndefined();
  expect(visibleText()).not.toContain(waitlistLabel);
}
async function joinLastSpot(token, matchId) {
  const joined = await requestJson(sendHttp, joinPath(matchId), {
    method: "POST",
    headers: bearer(token),
  });
  expect(joined.status, JSON.stringify(joined.body)).toBe(201);
  expect(joined.body.myStatus).toBe("main");
  return joined.body;
}

describe("last main spot race screens", () => {
  it("shows the winner Asil yerin kesinleşti on detail and on the upcoming list", async () => {
    const owner = await createAccount();
    const matchVenue = `Yarış Kazanan ${randomUUID()}`;
    const match = await publishAs(owner, matchVenue);
    await fillMainSpots(match.id, 11);
    await signInNamed("Kazanan Oyuncu");
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain("1 asil yer açık"));
    await waitFor(() =>
      expect(button(joinLabel), `görünen: ${visibleText()}`).toBeDefined()
    );
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    expect(button(joinLabel)).toBeUndefined();
    expect(visibleText()).not.toContain(mainFullError);
    expectTurkish();
    unmountScreen();
    resetNavigation();
    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain(matchVenue));
    expect(matchCard(matchVenue).textContent).toContain(confirmedLabel);
  });

  it("shows the loser Asil yer kalmadı, reloads availability, and hides join actions", async () => {
    const owner = await createAccount();
    const matchVenue = `Yarış Kaybeden ${randomUUID()}`;
    const match = await publishAs(owner, matchVenue);
    await fillMainSpots(match.id, 11);
    const winner = await namedToken("Listeyi Dolduran");
    const loser = await signInNamed("Kaybeden Oyuncu");
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain("1 asil yer açık"));
    await waitFor(() =>
      expect(button(joinLabel), `görünen: ${visibleText()}`).toBeDefined()
    );
    await joinLastSpot(winner.token, match.id);
    const availabilityReads = trackRequests(
      (pathname, method) =>
        method === "GET" && pathname === availabilityPath(match.id)
    );
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(mainFullError));
    expect(visibleText()).not.toContain(confirmedLabel);
    expect(visibleText()).not.toContain(waitlistedLabel);
    await waitFor(() =>
      expect(visibleText()).toContain("Asil dolu · 2 yedek yer açık")
    );
    await settle();
    expect(availabilityReads.length).toBeGreaterThan(0);
    expectNoJoinActions();
    expect(hasSession()).toBe(true);
    expectTurkish();
    const availability = await requestJson(
      sendHttp,
      availabilityPath(match.id),
      { headers: bearer(loser.token) }
    );
    expect(availability.body).toMatchObject({
      mainAvailable: 0,
      reserveAvailable: 2,
      myStatus: null,
    });
    unmountScreen();
    resetNavigation();
    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain(matchVenue));
    expect(matchCard(matchVenue).textContent).not.toContain(confirmedLabel);
    expect(matchCard(matchVenue).textContent).toContain(
      "Asil dolu · 2 yedek yer açık"
    );
  });

  it("shows Dolu to the loser when main and reserve are both full after main_full", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner, `Yarış Dolu ${randomUUID()}`);
    await fillMainSpots(match.id, 11);
    await fillReserveSpots(match.id, 2);
    const winner = await namedToken("Son Asili Alan");
    await signInNamed("Dolu Kaybeden");
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain("1 asil yer açık"));
    await joinLastSpot(winner.token, match.id);
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(mainFullError));
    expect(visibleText()).not.toContain(confirmedLabel);
    expect(visibleText()).not.toContain(waitlistedLabel);
    await waitFor(() => expect(visibleText()).toContain("Dolu"));
    await settle();
    expectNoJoinActions();
    expect(hasSession()).toBe(true);
    expectTurkish();
  });
});
