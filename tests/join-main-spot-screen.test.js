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
import { connectionFailure, stubRequest } from "./helpers/fetch-stub";
import {
  connectionError,
  destinations,
  englishCopy,
  heldResponse,
  openScreen,
  pressWhenEnabled,
  resetNavigation,
  sessionExpired,
  signInNewAccount,
  watchPage,
} from "./helpers/match-screens";
import {
  alterMatch,
  closeMatchPool,
  createMatch,
  hoursFromNow,
} from "./helpers/matches";
import { navigation } from "./helpers/native-modules";
import {
  addRegistration,
  closeRegistrationPool,
  registerPlayers,
} from "./helpers/registrations";
import {
  button,
  touchTarget,
  unmountScreen,
  visibleText,
  waitFor,
} from "./helpers/screen";

vi.mock("react-native", async () =>
  (await import("./helpers/native-modules")).reactNativeMock()
);
vi.mock("expo-router", async () =>
  (await import("./helpers/native-modules")).expoRouterMock()
);

const venue = "Moda Spor Merkezi";
const joinLabel = "Katıl";
const waitlistLabel = "Yedek yazıl";
const confirmedLabel = "Asil yerin kesinleşti";
const mainFullError = "Asil yer kalmadı.";
const displayNameError = "Görünen ad gerekli.";
const joinFailedError = "Maça katılınamadı. Yeniden deneyin.";
const availabilityServerError = "Yer durumu yüklenemedi. Yeniden deneyin.";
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

function makeAvailability(overrides = {}) {
  return {
    mainAvailable: 12,
    reserveAvailable: 2,
    myStatus: null,
    offerExpiresAt: null,
    serverTime: new Date().toISOString(),
    ...overrides,
  };
}
function stubAvailability(id, availability) {
  let count = 0;
  stubRequest("GET", availabilityPath(id), async () => {
    count += 1;
    return Response.json(availability, { status: 200 });
  });
  return { calls: () => count };
}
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
async function publishAs(
  account,
  startsAt = localTime(7, 19, 30),
  leaveDeadline = localTime(5, 18, 15),
  matchVenue = venue
) {
  const { token } = await openSession(sendHttp, account);
  const match = await createMatch(sendHttp, token, {
    venue: matchVenue,
    startsAt: startsAt.toISOString(),
    leaveDeadline: leaveDeadline.toISOString(),
  });
  createdMatchIds.push(match.id);
  return match;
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
function expectTouchTarget(control, label) {
  expect(control, `${label} bulunamadı: ${visibleText()}`).toBeDefined();
  const { width, height } = touchTarget(control);
  expect(width, `${label} genişliği`).toBeGreaterThanOrEqual(48);
  expect(height, `${label} yüksekliği`).toBeGreaterThanOrEqual(48);
}
function expectNoJoinActions() {
  expect(button(joinLabel), `görünen: ${visibleText()}`).toBeUndefined();
  expect(visibleText()).not.toContain(joinLabel);
  expect(button(waitlistLabel)).toBeUndefined();
  expect(visibleText()).not.toContain(waitlistLabel);
}
async function expectJoinVisible() {
  await waitFor(() =>
    expect(button(joinLabel), `görünen: ${visibleText()}`).toBeDefined()
  );
  expect(button(waitlistLabel)).toBeUndefined();
  expect(visibleText()).not.toContain(waitlistLabel);
  expectTouchTarget(button(joinLabel), joinLabel);
  expectTurkish();
}
async function deleteRegistration(matchId, email) {
  await pool.query(
    `DELETE FROM match_registration
     WHERE match_id = $1
       AND user_id = (SELECT id FROM "user" WHERE email = $2)`,
    [matchId, email]
  );
}
async function expectJoinThenHide(id, prepareHide) {
  await openDetail(id);
  await waitFor(() => expect(visibleText()).toContain("asil yer açık"));
  await expectJoinVisible();
  unmountScreen();
  resetNavigation();
  await prepareHide();
  await openDetail(id);
}

describe("Katıl visibility", () => {
  it("shows Katıl near the bottom when a future match has an open main spot", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Açık Yer Oyuncusu");
    stubAvailability(id, makeAvailability({ mainAvailable: 3 }));
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("3 asil yer açık"));
    await expectJoinVisible();
    const text = visibleText();
    expect(text.indexOf(venue)).toBeGreaterThanOrEqual(0);
    expect(text.indexOf(venue)).toBeLessThan(text.lastIndexOf(joinLabel));
    expect(text.indexOf("3 asil yer açık")).toBeLessThan(
      text.lastIndexOf(joinLabel)
    );
  });

  it("lets the owner see Katıl on their own future match with an open main spot", async () => {
    const owner = await signInNamed("Katılacak Sahip");
    const { id } = await publishAs(owner);
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("12 asil yer açık"));
    await expectJoinVisible();
  });

  it("shows Katıl after the leave deadline without an extra warning", async () => {
    const owner = await createAccount();
    const startsAt = localTime(7, 19, 30);
    const leaveDeadline = localTime(-1, 18, 15);
    const { id } = await publishAs(owner, startsAt, leaveDeadline);
    await signInNamed("Süre Sonrası Oyuncu");
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("asil yer açık"));
    await expectJoinVisible();
    expect(visibleText()).toMatch(/son ayrılma/i);
    expect(visibleText()).not.toMatch(
      /son ayrılma saati geç|süre doldu|uyarı|geç kaldınız|artık katılamaz/i
    );
  });

  it.each([
    [
      "main is full and reserve is open",
      { mainAvailable: 0, reserveAvailable: 2, myStatus: null },
      "Asil dolu · 2 yedek yer açık",
    ],
    [
      "both main and reserve are full",
      { mainAvailable: 0, reserveAvailable: 0, myStatus: null },
      "Dolu",
    ],
    [
      "the viewer is already main",
      { mainAvailable: 3, reserveAvailable: 2, myStatus: "main" },
      confirmedLabel,
    ],
    [
      "the viewer is reserve",
      { mainAvailable: 0, reserveAvailable: 1, myStatus: "reserve" },
      "Yedek listesindesin",
    ],
    [
      "the viewer has an active offer",
      {
        mainAvailable: 3,
        reserveAvailable: 2,
        myStatus: "offer",
        offerExpiresAt: new Date(Date.now() + 90_000).toISOString(),
      },
      "Asil yer teklifi",
    ],
  ])("hides Katıl when %s", async (_case, availability, statusText) => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Gizli Katıl");
    await expectJoinThenHide(id, async () => {
      stubAvailability(id, makeAvailability(availability));
    });
    await waitFor(() => expect(visibleText()).toContain(statusText));
    await settle();
    expectNoJoinActions();
  });

  it("hides Katıl on a canceled match and still shows Maç iptal edildi", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("İptal İzleyici");
    await expectJoinThenHide(id, async () => {
      await alterMatch(id, { canceledAt: hoursFromNow(0) });
    });
    await waitFor(() => expect(visibleText()).toContain("Maç iptal edildi"));
    await settle();
    expectNoJoinActions();
  });

  it("hides Katıl on a started match and shows Maç başladı", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Başlamış İzleyici");
    await expectJoinThenHide(id, async () => {
      await alterMatch(id, {
        startsAt: hoursFromNow(-1),
        leaveDeadline: hoursFromNow(-2),
      });
    });
    await waitFor(() => expect(visibleText()).toContain("Maç başladı"));
    await settle();
    expectNoJoinActions();
  });

  it("hides Katıl while availability is loading", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Yüklenen Oyuncu");
    const { respond, release } = heldResponse();
    stubRequest("GET", availabilityPath(id), async () =>
      respond(async () =>
        Response.json(makeAvailability({ mainAvailable: 6 }), { status: 200 })
      )
    );
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain(venue));
    expectNoJoinActions();
    release();
    await expectJoinVisible();
  });

  it.each([
    ["connection failure", connectionFailure, connectionError],
    [
      "non-401 server failure",
      async () => new Response("Server Error", { status: 500 }),
      availabilityServerError,
    ],
  ])(
    "hides Katıl when availability fails with %s",
    async (_case, respond, error) => {
      const owner = await createAccount();
      const { id } = await publishAs(owner);
      await signInNamed("Hatalı Yer Durumu");
      await expectJoinThenHide(id, async () => {
        stubRequest("GET", availabilityPath(id), respond);
      });
      await waitFor(() => expect(visibleText()).toContain(error));
      expectNoJoinActions();
    }
  );

  it("lets a player who left see Katıl again while a main spot is open", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    const player = await signInNamed("Yeniden Katılan");
    await addRegistration(id, player.email, {
      status: "main",
      confirmedAt: new Date(Date.now() - 60_000),
    });
    await deleteRegistration(id, player.email);
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("asil yer açık"));
    await expectJoinVisible();
  });
});

describe("Katıl success", () => {
  it("confirms the main spot on the detail screen and hides Katıl", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Başarılı Katılan");
    await openDetail(id);
    await expectJoinVisible();
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    expect(button(joinLabel)).toBeUndefined();
    expect(visibleText()).not.toContain(joinLabel);
    expectTurkish();
  });

  it("shows Asil yerin kesinleşti on the upcoming list and GET /api/matches after join", async () => {
    const owner = await createAccount();
    const matchVenue = `Katılım Liste Salonu ${randomUUID()}`;
    const match = await publishAs(
      owner,
      localTime(7, 19, 30),
      localTime(5, 18, 15),
      matchVenue
    );
    const player = await signInNamed("Listeye Dönen");
    await openDetail(match.id);
    await expectJoinVisible();
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    unmountScreen();
    resetNavigation();
    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain(matchVenue));
    expect(matchCard(matchVenue).textContent).toContain(confirmedLabel);
    const list = await requestJson(sendHttp, "/api/matches", {
      headers: bearer(player.token),
    });
    expect(list.status).toBe(200);
    expect(
      list.body.matches.find((item) => item.id === match.id)?.myStatus
    ).toBe("main");
  });

  it("lets a player who left join again and shows Asil yerin kesinleşti", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    const player = await signInNamed("Tekrar Asil");
    await addRegistration(id, player.email, {
      status: "main",
      confirmedAt: new Date(Date.now() - 60_000),
    });
    await deleteRegistration(id, player.email);
    await openDetail(id);
    await expectJoinVisible();
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    expect(button(joinLabel)).toBeUndefined();
  });

  it("shows the owner's display name in the Asil group after the owner joins", async () => {
    const owner = await signInNamed("Sahip Asil Adı");
    const { id } = await publishAs(owner);
    await registerPlayers(sendHttp, id, [
      {
        displayName: "Diğer Asil",
        status: "main",
        confirmedAt: localTime(-1, 12, 0),
      },
    ]);
    await openDetail(id);
    await expectJoinVisible();
    await pressWhenEnabled(joinLabel);
    await waitFor(() => {
      const text = visibleText();
      expect(text).toContain(confirmedLabel);
      expect(text).toContain("Katılımcılar");
      expect(text).toContain("Sahip Asil Adı");
      expect(text).toMatch(/Asil \(\d+\)/);
    });
    expect(visibleText()).toContain("Diğer Asil");
  });
});

describe("Katıl request handling", () => {
  it("sends only one join request while the first is still running", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Çift Dokunuş");
    await openDetail(id);
    await expectJoinVisible();
    const { respond, release } = heldResponse();
    stubRequest("POST", joinPath(id), respond);
    const writes = trackRequests(
      (pathname, method) => method === "POST" && pathname === joinPath(id)
    );
    const control = button(joinLabel);
    try {
      control.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      control.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await waitFor(() => expect(writes.length).toBeGreaterThan(0));
      await settle();
      const again = button(joinLabel);
      if (again) {
        again.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
      await settle();
      expect(writes).toEqual([`POST ${joinPath(id)}`]);
    } finally {
      release();
    }
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    expect(writes).toEqual([`POST ${joinPath(id)}`]);
  });

  it("explains a connection failure, keeps the player unregistered, and allows another try", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    const player = await signInNamed("Bağlantı Hatası");
    await openDetail(id);
    await expectJoinVisible();
    stubRequest("POST", joinPath(id), connectionFailure);
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(connectionError));
    expect(visibleText()).not.toContain(confirmedLabel);
    const availability = await requestJson(sendHttp, availabilityPath(id), {
      headers: bearer(player.token),
    });
    expect(availability.body.myStatus).toBeNull();
    expectTurkish();
    vi.unstubAllGlobals();
    await waitFor(() =>
      expect(
        [joinLabel, "Yeniden dene"].some((label) => button(label)),
        `görünen: ${visibleText()}`
      ).toBe(true)
    );
    if (button(joinLabel)) {
      await pressWhenEnabled(joinLabel);
    } else {
      await pressWhenEnabled("Yeniden dene");
    }
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
  });

  it("shows Asil yer kalmadı, stays unconfirmed, and reloads availability after main_full", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Son Anda Dolu");
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("12 asil yer açık"));
    await expectJoinVisible();
    const confirmedAt = new Date(Date.now() - 10_000);
    for (let index = 0; index < 12; index += 1) {
      const occupant = await createAccount();
      await addRegistration(id, occupant.email, {
        status: "main",
        confirmedAt,
      });
    }
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(mainFullError));
    expect(visibleText()).not.toContain(confirmedLabel);
    await waitFor(() => expect(visibleText()).toMatch(/Dolu|Asil dolu/));
    expect(button(joinLabel)).toBeUndefined();
  });

  it("shows Maç iptal edildi when join returns match_canceled", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("İptal Sonrası");
    await openDetail(id);
    await expectJoinVisible();
    await alterMatch(id, { canceledAt: hoursFromNow(0) });
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain("Maç iptal edildi"));
    expect(visibleText()).not.toContain(confirmedLabel);
    expect(button(joinLabel)).toBeUndefined();
  });

  it("shows Maç başladı when join returns match_started", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Başlangıç Sonrası");
    await openDetail(id);
    await expectJoinVisible();
    await alterMatch(id, {
      startsAt: hoursFromNow(-1),
      leaveDeadline: hoursFromNow(-2),
    });
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain("Maç başladı"));
    expect(visibleText()).not.toContain(confirmedLabel);
    expect(button(joinLabel)).toBeUndefined();
  });

  it("shows Görünen ad gerekli when the account has no display name", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNewAccount();
    await openDetail(id);
    await expectJoinVisible();
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(displayNameError));
    expect(visibleText()).not.toContain(confirmedLabel);
  });

  it("shows a generic retry message when join is rejected for another reason", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    const player = await signInNamed("Genel Hata");
    await openDetail(id);
    await expectJoinVisible();
    stubRequest("POST", joinPath(id), async () =>
      Response.json({ error: "already_registered" }, { status: 409 })
    );
    await pressWhenEnabled(joinLabel);
    await waitFor(() => expect(visibleText()).toContain(joinFailedError));
    expect(visibleText()).not.toContain(confirmedLabel);
    const availability = await requestJson(sendHttp, availabilityPath(id), {
      headers: bearer(player.token),
    });
    expect(availability.body.myStatus).toBeNull();
  });
});

describe("Katıl session protection", () => {
  it("redirects to / without showing Katıl when signed out", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Önce Katıl Gören");
    await openDetail(id);
    await expectJoinVisible();
    unmountScreen();
    resetNavigation();
    await signOut();
    const sawJoin = watchPage(() => visibleText().includes(joinLabel));
    await openDetail(id);
    await waitFor(() => expect(destinations()).toContain("/"));
    expect(sawJoin()).toBe(false);
  });

  it("drops the session and redirects to / when join returns 401", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    await signInNamed("Oturumu Biten");
    await openDetail(id);
    await expectJoinVisible();
    stubRequest("POST", joinPath(id), sessionExpired);
    await pressWhenEnabled(joinLabel);
    await waitFor(() => {
      expect(hasSession()).toBe(false);
      expect(destinations()).toContain("/");
    });
  });
});
