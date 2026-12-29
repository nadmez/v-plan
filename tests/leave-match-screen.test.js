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
  isDisabled,
  openScreen,
  pressWhenEnabled,
  resetNavigation,
  sessionExpired,
} from "./helpers/match-screens";
import {
  alterMatch,
  closeMatchPool,
  createMatch,
  hoursFromNow,
} from "./helpers/matches";
import { navigation } from "./helpers/native-modules";
import {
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

const leaveLabel = "Ayrıl";
const joinLabel = "Katıl";
const dismissLabel = "Vazgeç";
const confirmLabel = "Evet, ayrıl";
const title = "Maçtan ayrılınsın mı?";
const confirmedLabel = "Asil yerin kesinleşti";
const deadlinePassed = "Son ayrılma saati geçti";
const leaveFailedError = "Maçtan ayrılınamadı. Yeniden deneyin.";
const englishLeaveCopy =
  /\b(leave|leaving|confirm|yes|no|close|cancel|canceled|cancelled|started|join|edit)\b/i;
const pool = new Pool({
  connectionString: databaseUrl(dbConfig.testDatabase),
});
const createdMatchIds = [];

afterEach(async () => {
  unmountScreen();
  vi.useRealTimers();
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
const leavePath = (id) => `/api/matches/${id}/leave`;
const availabilityPath = (id) => `/api/matches/${id}/availability`;
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

function isVisible(element) {
  if (!element.isConnected) return false;
  for (let node = element; node; node = node.parentElement) {
    const style = window.getComputedStyle(node);
    if (
      node.hidden ||
      style.display === "none" ||
      style.visibility === "hidden"
    ) {
      return false;
    }
  }
  return true;
}
function all(selector = "*") {
  return Array.from(document.body.querySelectorAll(selector)).filter(isVisible);
}
function pageText() {
  return (document.body.textContent ?? "").replace(/\s+/g, " ").trim();
}
function hasExactText(text) {
  return all().some((element) => element.textContent?.trim() === text);
}
function control(label) {
  return all("button, [role='button']").find(
    (element) =>
      element.textContent?.trim() === label ||
      element.getAttribute("aria-label") === label ||
      Array.from(element.querySelectorAll("*")).some(
        (child) => child.textContent?.trim() === label
      )
  );
}
function enabled(label) {
  const element = control(label);
  return (
    element !== undefined &&
    !element.matches(":disabled, [aria-disabled='true']")
  );
}
async function click(element) {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
}
async function press(label) {
  await waitFor(() =>
    expect(enabled(label), `"${label}" kullanılamıyor: ${pageText()}`).toBe(
      true
    )
  );
  await click(control(label));
}
function makeAvailability(overrides = {}) {
  return {
    mainAvailable: 11,
    reserveAvailable: 2,
    myStatus: "main",
    offerExpiresAt: null,
    serverTime: new Date().toISOString(),
    ...overrides,
  };
}
function stubAvailability(id, availability) {
  stubRequest("GET", availabilityPath(id), async () =>
    Response.json(availability, { status: 200 })
  );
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
  matchVenue = `Salon ${randomUUID()}`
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
async function joinAs(token, matchId) {
  const joined = await requestJson(sendHttp, joinPath(matchId), {
    method: "POST",
    headers: bearer(token),
  });
  expect(joined.status, JSON.stringify(joined.body)).toBe(201);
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
  const labels = all("[aria-label]").map(
    (element) => element.getAttribute("aria-label") ?? ""
  );
  const text = [pageText(), ...labels].join(" ");
  expect(text).not.toMatch(englishCopy);
  expect(text).not.toMatch(englishLeaveCopy);
}
function expectTouchTarget(controlElement, label) {
  expect(controlElement, `${label} bulunamadı: ${pageText()}`).toBeDefined();
  const { width, height } = touchTarget(controlElement);
  expect(width, `${label} genişliği`).toBeGreaterThanOrEqual(48);
  expect(height, `${label} yüksekliği`).toBeGreaterThanOrEqual(48);
}
function expectNoLeave() {
  expect(button(leaveLabel), `görünen: ${visibleText()}`).toBeUndefined();
  expect(visibleText()).not.toContain(leaveLabel);
}
async function expectLeaveVisible() {
  await waitFor(() =>
    expect(button(leaveLabel), `görünen: ${visibleText()}`).toBeDefined()
  );
  expect(isDisabled(leaveLabel)).toBe(false);
  expectTouchTarget(button(leaveLabel), leaveLabel);
  expectTurkish();
}
async function expectRegistered(token, matchId) {
  const availability = await requestJson(sendHttp, availabilityPath(matchId), {
    headers: bearer(token),
  });
  expect(availability.status).toBe(200);
  expect(availability.body.myStatus).toBe("main");
}
async function openLeaveConfirmation(id) {
  await openDetail(id);
  await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
  await expectLeaveVisible();
  await pressWhenEnabled(leaveLabel);
  await waitFor(() =>
    expect(hasExactText(title), `görünen: ${pageText()}`).toBe(true)
  );
}
function backdrop() {
  const heading = all().find(
    (element) =>
      element.textContent?.trim() === title &&
      !Array.from(element.children).some(
        (child) => child.textContent?.trim() === title
      )
  );
  for (
    let node = heading?.parentElement ?? null;
    node && node !== document.body;
    node = node.parentElement
  ) {
    const overlay = Array.from(node.children).find(
      (child) =>
        child instanceof HTMLElement &&
        child.matches("button, [role='button']") &&
        (child.textContent ?? "").trim() === ""
    );
    if (overlay) return overlay;
  }
  return undefined;
}

describe("Ayrıl visibility", () => {
  it("shows Ayrıl near the bottom when a main player can still leave", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Ayrılacak Oyuncu");
    await joinAs(player.token, match.id);
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    await expectLeaveVisible();
    const text = visibleText();
    expect(text.indexOf(match.venue)).toBeGreaterThanOrEqual(0);
    expect(text.indexOf(match.venue)).toBeLessThan(
      text.lastIndexOf(leaveLabel)
    );
    expect(text.indexOf(confirmedLabel)).toBeLessThan(
      text.lastIndexOf(leaveLabel)
    );
    expect(button(joinLabel)).toBeUndefined();
  });

  it("lets the owner see Ayrıl for their own main registration", async () => {
    const owner = await signInNamed("Ayrılacak Sahip");
    const match = await publishAs(owner);
    await joinAs(owner.token, match.id);
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    await expectLeaveVisible();
  });

  it("keeps Ayrıl enabled at the exact leave deadline", async () => {
    const owner = await createAccount();
    const leaveDeadline = localTime(5, 18, 15);
    const match = await publishAs(owner, localTime(7, 19, 30), leaveDeadline);
    const player = await signInNamed("Tam Sınır");
    await joinAs(player.token, match.id);
    stubAvailability(
      match.id,
      makeAvailability({ serverTime: leaveDeadline.toISOString() })
    );
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    await expectLeaveVisible();
    expect(visibleText()).not.toContain(deadlinePassed);
  });

  it("shows a disabled Ayrıl and Son ayrılma saati geçti after the leave deadline", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Süre Sonrası Asil");
    await joinAs(player.token, match.id);
    await alterMatch(match.id, { leaveDeadline: hoursFromNow(-1) });
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    await waitFor(() =>
      expect(button(leaveLabel), `görünen: ${visibleText()}`).toBeDefined()
    );
    expect(isDisabled(leaveLabel)).toBe(true);
    expect(visibleText()).toContain(deadlinePassed);
    expectTouchTarget(button(leaveLabel), leaveLabel);
    expectTurkish();
    const writes = trackRequests(
      (pathname, method) =>
        method === "POST" && pathname === leavePath(match.id)
    );
    await click(button(leaveLabel));
    await settle();
    expect(hasExactText(title)).toBe(false);
    expect(writes).toEqual([]);
    await expectRegistered(player.token, match.id);
  });

  it.each([
    ["the viewer is unregistered", { myStatus: null, mainAvailable: 12 }],
    ["the match is canceled", null],
    ["the match has started", null],
  ])("hides Ayrıl when %s", async (scenario, availability) => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Gizli Ayrıl");
    await joinAs(player.token, match.id);
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    await expectLeaveVisible();
    unmountScreen();
    resetNavigation();
    if (scenario === "the viewer is unregistered") {
      await signOut();
      await signInNamed("Kayıtsız İzleyici");
    }
    if (scenario === "the match is canceled") {
      await alterMatch(match.id, { canceledAt: hoursFromNow(0) });
    }
    if (scenario === "the match has started") {
      await alterMatch(match.id, {
        startsAt: hoursFromNow(-1),
        leaveDeadline: hoursFromNow(-2),
      });
    }
    if (availability) {
      stubAvailability(match.id, makeAvailability(availability));
    }
    await openDetail(match.id);
    if (scenario === "the match is canceled") {
      await waitFor(() => expect(visibleText()).toContain("Maç iptal edildi"));
    } else if (scenario === "the match has started") {
      await waitFor(() => expect(visibleText()).toContain("Maç başladı"));
    } else {
      await waitFor(() => expect(visibleText()).toContain("asil yer açık"));
    }
    await settle();
    expectNoLeave();
  });

  it("keeps owner participants visible on a canceled match without Ayrıl", async () => {
    const owner = await signInNamed("İptal Sahibi");
    const match = await publishAs(owner);
    await joinAs(owner.token, match.id);
    await registerPlayers(sendHttp, match.id, [
      {
        displayName: "Kalan Asil",
        status: "main",
        confirmedAt: localTime(-1, 12, 0),
      },
    ]);
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    await expectLeaveVisible();
    unmountScreen();
    resetNavigation();
    await alterMatch(match.id, { canceledAt: hoursFromNow(0) });
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain("Maç iptal edildi"));
    await waitFor(() => {
      const text = visibleText();
      expect(text).toContain("Katılımcılar");
      expect(text).toContain("İptal Sahibi");
      expect(text).toContain("Kalan Asil");
    });
    expectNoLeave();
  });
});

describe("leave confirmation", () => {
  it("asks the player to confirm without sending a leave request", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Onaylayan");
    await joinAs(player.token, match.id);
    await openDetail(match.id);
    await waitFor(() => expect(visibleText()).toContain(confirmedLabel));
    await expectLeaveVisible();
    expect(hasExactText(title)).toBe(false);
    const writes = trackRequests(
      (pathname, method) =>
        method === "POST" && pathname === leavePath(match.id)
    );
    await pressWhenEnabled(leaveLabel);
    await waitFor(() => {
      const dialog = all().find((element) => {
        const text = element.textContent ?? "";
        return (
          text.includes(title) &&
          text.includes(dismissLabel) &&
          text.includes(confirmLabel)
        );
      });
      expect(dialog, `görünen: ${pageText()}`).toBeDefined();
    });
    expect(pageText()).not.toContain("Bu işlem geri alınamaz.");
    expectTouchTarget(control(dismissLabel), dismissLabel);
    expectTouchTarget(control(confirmLabel), confirmLabel);
    expectTurkish();
    expect(writes).toEqual([]);
    await expectRegistered(player.token, match.id);
    expect(visibleText()).toContain(confirmedLabel);
  });

  it.each([
    ["Vazgeç", false],
    ["a touch outside the dialog", true],
  ])("closes with %s and changes nothing", async (_case, outside) => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Vazgeçen");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    const writes = trackRequests(
      (pathname, method) =>
        method === "POST" && pathname === leavePath(match.id)
    );
    if (outside) {
      const overlay = backdrop();
      expect(overlay, "onay penceresinin dış alanı yok").toBeDefined();
      await click(overlay);
    } else {
      await press(dismissLabel);
    }
    await waitFor(() => expect(hasExactText(title)).toBe(false));
    await settle();
    expect(writes).toEqual([]);
    await expectRegistered(player.token, match.id);
    expect(visibleText()).toContain(confirmedLabel);
    expect(button(leaveLabel)).toBeDefined();
  });
});

describe("Ayrıl success", () => {
  it("clears the main registration and shows Katıl when a spot is open", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Başarılı Ayrılan");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    await press(confirmLabel);
    await waitFor(() => expect(visibleText()).not.toContain(confirmedLabel));
    await waitFor(() =>
      expect(button(joinLabel), `görünen: ${visibleText()}`).toBeDefined()
    );
    expectNoLeave();
    expect(hasExactText(title)).toBe(false);
    expectTurkish();
    const availability = await requestJson(
      sendHttp,
      availabilityPath(match.id),
      { headers: bearer(player.token) }
    );
    expect(availability.body.myStatus).toBeNull();
  });

  it("hides Asil yerin kesinleşti on the upcoming list after leave", async () => {
    const owner = await createAccount();
    const matchVenue = `Liste Salonu ${randomUUID()}`;
    const match = await publishAs(
      owner,
      localTime(7, 19, 30),
      localTime(5, 18, 15),
      matchVenue
    );
    const player = await signInNamed("Listeye Dönen");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    await press(confirmLabel);
    await waitFor(() => expect(visibleText()).not.toContain(confirmedLabel));
    unmountScreen();
    resetNavigation();
    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain(matchVenue));
    expect(matchCard(matchVenue).textContent).not.toContain(confirmedLabel);
    const list = await requestJson(sendHttp, "/api/matches", {
      headers: bearer(player.token),
    });
    expect(list.status).toBe(200);
    expect(
      list.body.matches.find((item) => item.id === match.id)?.myStatus
    ).toBe(null);
  });

  it("removes the owner's display name from the Asil group after the owner leaves", async () => {
    const owner = await signInNamed("Sahip Ayrılan Adı");
    const match = await publishAs(owner);
    await joinAs(owner.token, match.id);
    await registerPlayers(sendHttp, match.id, [
      {
        displayName: "Diğer Asil",
        status: "main",
        confirmedAt: localTime(-1, 12, 0),
      },
    ]);
    await openDetail(match.id);
    await waitFor(() => {
      const text = visibleText();
      expect(text).toContain("Katılımcılar");
      expect(text).toContain("Sahip Ayrılan Adı");
      expect(text).toMatch(/Asil \(\d+\)/);
    });
    await expectLeaveVisible();
    await pressWhenEnabled(leaveLabel);
    await waitFor(() => expect(hasExactText(title)).toBe(true));
    await press(confirmLabel);
    await waitFor(() => {
      const text = visibleText();
      expect(text).not.toContain(confirmedLabel);
      expect(text).toContain("Katılımcılar");
      expect(text).toContain("Diğer Asil");
      expect(text).not.toContain("Sahip Ayrılan Adı");
    });
  });
});

describe("Ayrıl request handling", () => {
  it("sends only one leave request while the first is still running", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Çift Dokunuş");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    const { respond, release } = heldResponse();
    stubRequest("POST", leavePath(match.id), respond);
    const writes = trackRequests(
      (pathname, method) =>
        method === "POST" && pathname === leavePath(match.id)
    );
    const confirm = control(confirmLabel);
    try {
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await waitFor(() => expect(writes.length).toBeGreaterThan(0));
      await settle();
      const again = control(confirmLabel);
      if (again) {
        again.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
      const leave = button(leaveLabel);
      if (leave) {
        leave.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
      await settle();
      expect(writes).toEqual([`POST ${leavePath(match.id)}`]);
    } finally {
      release();
    }
    await waitFor(() => expect(visibleText()).not.toContain(confirmedLabel));
    expect(writes).toEqual([`POST ${leavePath(match.id)}`]);
  });

  it("explains a connection failure, keeps the player registered, and allows another try", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Bağlantı Hatası");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    stubRequest("POST", leavePath(match.id), connectionFailure);
    await press(confirmLabel);
    await waitFor(() => expect(pageText()).toContain(connectionError));
    expect(visibleText()).toContain(confirmedLabel);
    await expectRegistered(player.token, match.id);
    expectTurkish();
    vi.unstubAllGlobals();
    await waitFor(() =>
      expect(
        [confirmLabel, "Yeniden dene", leaveLabel].some(enabled),
        `görünen: ${pageText()}`
      ).toBe(true)
    );
    if (enabled(confirmLabel)) {
      await press(confirmLabel);
    } else if (enabled("Yeniden dene")) {
      await press("Yeniden dene");
    } else {
      await pressWhenEnabled(leaveLabel);
      await press(confirmLabel);
    }
    await waitFor(() => expect(visibleText()).not.toContain(confirmedLabel));
    await waitFor(() =>
      expect(button(joinLabel), `görünen: ${visibleText()}`).toBeDefined()
    );
  });

  it("shows Son ayrılma saati geçti and keeps the registration after leave_deadline_passed", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Süre Dolan");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    await alterMatch(match.id, { leaveDeadline: hoursFromNow(-1) });
    await press(confirmLabel);
    await waitFor(() => expect(pageText()).toContain(deadlinePassed));
    expect(visibleText()).toContain(confirmedLabel);
    await expectRegistered(player.token, match.id);
  });

  it("shows Maç iptal edildi when leave returns match_canceled", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("İptal Sonrası");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    await alterMatch(match.id, { canceledAt: hoursFromNow(0) });
    await press(confirmLabel);
    await waitFor(() => expect(pageText()).toContain("Maç iptal edildi"));
    await expectRegistered(player.token, match.id);
  });

  it("shows Maç başladı when leave returns match_started", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Başlangıç Sonrası");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    await alterMatch(match.id, {
      startsAt: hoursFromNow(-1),
      leaveDeadline: hoursFromNow(-2),
    });
    await press(confirmLabel);
    await waitFor(() => expect(pageText()).toContain("Maç başladı"));
    await expectRegistered(player.token, match.id);
  });

  it("shows a generic retry message when leave is rejected for another reason", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Genel Hata");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    stubRequest("POST", leavePath(match.id), async () =>
      Response.json({ error: "already_registered" }, { status: 409 })
    );
    await press(confirmLabel);
    await waitFor(() => expect(pageText()).toContain(leaveFailedError));
    expect(visibleText()).toContain(confirmedLabel);
    await expectRegistered(player.token, match.id);
  });
});

describe("Ayrıl session protection", () => {
  it("drops the session and redirects to / when leave returns 401", async () => {
    const owner = await createAccount();
    const match = await publishAs(owner);
    const player = await signInNamed("Oturumu Biten");
    await joinAs(player.token, match.id);
    await openLeaveConfirmation(match.id);
    stubRequest("POST", leavePath(match.id), sessionExpired);
    await press(confirmLabel);
    await waitFor(() => {
      expect(hasSession()).toBe(false);
      expect(destinations()).toContain("/");
    });
  });
});
