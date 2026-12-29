/**
 * @vitest-environment jsdom
 */
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { signOut } from "../src/lib/sign-out";
import { closeAccountPool, createAccount } from "./helpers/accounts";
import { openSession, sendHttp } from "./helpers/api";
import { localTime } from "./helpers/date-time-field";
import { connectionFailure, stubRequest } from "./helpers/fetch-stub";
import {
  connectionError,
  destinations,
  englishCopy,
  heldResponse,
  loadDefault,
  openScreen,
  pressWhenEnabled,
  resetNavigation,
  sessionExpired,
  signInNewAccount,
  watchPage,
} from "./helpers/match-screens";
import { closeMatchPool, createMatch } from "./helpers/matches";
import { navigation } from "./helpers/native-modules";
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
const turkishMonths = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];
afterEach(async () => {
  unmountScreen();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetNavigation();
  await signOut();
});
afterAll(async () => {
  await Promise.all([closeAccountPool(), closeMatchPool()]);
});
const showsMatch = () => visibleText().includes(venue);
function turkishDate(date) {
  const month = turkishMonths[date.getMonth()];
  return `${date.getDate()} ${month} ${date.getFullYear()}`;
}
async function publishAs(
  account,
  startsAt = localTime(7, 19, 30),
  leaveDeadline = localTime(5, 18, 15)
) {
  const { token } = await openSession(sendHttp, account);
  return createMatch(sendHttp, token, {
    venue,
    startsAt: startsAt.toISOString(),
    leaveDeadline: leaveDeadline.toISOString(),
  });
}
async function openDetail(id) {
  navigation.params = { id };
  await openScreen("match-detail-screen");
}
async function expectMatchShown() {
  await waitFor(() => expect(visibleText()).toContain(venue));
}
/** True when one element holds the label and its values, but no others. */
function hasBlock(label, values, others) {
  return Array.from(document.querySelectorAll("body *")).some((element) => {
    const text = element.textContent ?? "";
    return (
      label.test(text) &&
      values.every((value) => text.includes(value)) &&
      !others.some((value) => text.includes(value))
    );
  });
}
describe("match details", () => {
  it("is the screen of the /matches/[id] route", async () => {
    expect(await loadDefault("src/app/matches/[id]")).toBe(
      await loadDefault("src/screens/match-detail-screen")
    );
  });
  // Two zones, so a fixed zone or UTC cannot pass as the device's local time.
  it.each(["Europe/Istanbul", "America/New_York"])(
    "shows labelled blocks in the local time of %s",
    async (timeZone) => {
      vi.stubEnv("TZ", timeZone);
      const account = await signInNewAccount();
      const startsAt = localTime(7, 19, 30);
      const leaveDeadline = localTime(5, 18, 15);
      const { id } = await publishAs(account, startsAt, leaveDeadline);
      await openDetail(id);
      await expectMatchShown();
      const date = turkishDate(startsAt);
      const deadline = [turkishDate(leaveDeadline), "18:15"];
      const blocks = {
        date: hasBlock(/tarih/i, [date], ["19:30", venue, ...deadline]),
        time: hasBlock(/saat/i, ["19:30"], [date, venue, ...deadline]),
        venue: hasBlock(/salon/i, [venue], [date, "19:30", ...deadline]),
        deadline: hasBlock(/son ayrılma/i, deadline, [date, "19:30", venue]),
      };
      expect(blocks, `görünen: ${visibleText()}`).toEqual({
        date: true,
        time: true,
        venue: true,
        deadline: true,
      });
      expect(visibleText()).toContain("12 asil + 2 yedek");
      expect(visibleText()).not.toMatch(englishCopy);
      expect(destinations()).toEqual([]);
    }
  );
  it("names every month in Turkish", async () => {
    const account = await signInNewAccount();
    const nextYear = new Date().getFullYear() + 1;
    for (const month of turkishMonths.keys()) {
      const startsAt = new Date(nextYear, month, 15, 19, 30);
      const { id } = await publishAs(
        account,
        startsAt,
        new Date(nextYear, month, 12, 18, 15)
      );
      await openDetail(id);
      await waitFor(() =>
        expect(visibleText()).toContain(turkishDate(startsAt))
      );
      unmountScreen();
    }
  }, 15_000);
  it("shows Yükleniyor until the match arrives", async () => {
    const { id } = await publishAs(await signInNewAccount());
    const { respond, release } = heldResponse();
    stubRequest("GET", `/api/matches/${id}`, respond);
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("Yükleniyor"));
    expect(showsMatch()).toBe(false);
    release();
    await expectMatchShown();
    // Match-load Yükleniyor is the loading-only screen. After the match
    // arrives, owner Katılımcılar may still show Yükleniyor while that
    // separate request is in flight.
    await waitFor(() => {
      const text = visibleText();
      expect(text).toContain(venue);
      expect(text).toContain("Tarih");
      expect(text).toContain("Saat");
      expect(text).toContain("Salon");
      expect(text).toContain("Son ayrılma");
      expect(text).toContain("12 asil + 2 yedek");
      expect(
        !text.includes("Yükleniyor") || text.includes("Katılımcılar")
      ).toBe(true);
    });
  });
});
describe("match that cannot be shown", () => {
  it.each([
    ["the connection fails", connectionFailure],
    [
      "the server fails",
      async () => new Response("Server Error", { status: 500 }),
    ],
  ])("offers a retry that works when %s", async (_case, respond) => {
    const { id } = await publishAs(await signInNewAccount());
    stubRequest("GET", `/api/matches/${id}`, respond);
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain(connectionError));
    expect(button("Yeniden dene")).toBeDefined();
    const { width, height } = touchTarget(button("Yeniden dene"));
    expect(width).toBeGreaterThanOrEqual(48);
    expect(height).toBeGreaterThanOrEqual(48);
    expect(visibleText()).not.toMatch(englishCopy);
    vi.unstubAllGlobals();
    await pressWhenEnabled("Yeniden dene");
    await expectMatchShown();
    expect(visibleText()).not.toContain(connectionError);
  });
  it("says that an unknown match was not found", async () => {
    await signInNewAccount();
    await openDetail(randomUUID());
    await waitFor(() => expect(visibleText()).toContain("Maç bulunamadı"));
    expect(visibleText()).not.toContain(connectionError);
    expect(visibleText()).not.toMatch(englishCopy);
  });
});
describe("session", () => {
  async function expectRedirectWithoutMatch(id) {
    const sawMatch = watchPage(showsMatch);
    await openDetail(id);
    await waitFor(() => expect(destinations()).toContain("/"));
    expect(sawMatch()).toBe(false);
  }
  it("redirects to / without showing the match when signed out", async () => {
    const { id } = await publishAs(await createAccount());
    await expectRedirectWithoutMatch(id);
  });
  it("drops the session and redirects to / on a 401 answer", async () => {
    const { id } = await publishAs(await signInNewAccount());
    stubRequest("GET", `/api/matches/${id}`, sessionExpired);
    await expectRedirectWithoutMatch(id);
    unmountScreen();
    vi.unstubAllGlobals();
    resetNavigation();
    await expectRedirectWithoutMatch(id);
  });
});
