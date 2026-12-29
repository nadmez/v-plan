/**
 * @vitest-environment jsdom
 */
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { signInWithEmail } from "../src/lib/sign-in";
import { signOut } from "../src/lib/sign-out";
import {
  closeAccountPool,
  createAccount,
  type Account,
} from "./helpers/accounts";
import { openSession, sendHttp } from "./helpers/api";
import { localTime } from "./helpers/date-time-field";
import { connectionFailure, stubRequest } from "./helpers/fetch-stub";
import {
  connectionError,
  englishCopy,
  openScreen,
  pressWhenEnabled,
  resetNavigation,
  signInNewAccount,
  watchPage,
} from "./helpers/match-screens";
import { closeMatchPool, createMatch } from "./helpers/matches";
import { navigation } from "./helpers/native-modules";
import {
  closeRegistrationPool,
  registerPlayers,
  type NewPlayer,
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
const rejectionError = "Katılımcılar yüklenemedi. Yeniden deneyin.";
const emptyTexts = /Asil oyuncu yok|Yedek oyuncu yok|Bekleyen teklif yok/;
const englishListCopy = /\b(offers?|participants?|players?|empty)\b/i;
const turkishMonths =
  "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(
    " "
  );

afterEach(async () => {
  unmountScreen();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetNavigation();
  await signOut();
});

afterAll(async () => {
  await Promise.all([
    closeAccountPool(),
    closeMatchPool(),
    closeRegistrationPool(),
  ]);
});

function turkishDate(date: Date): string {
  const month = turkishMonths[date.getMonth()];
  return `${date.getDate()} ${month} ${date.getFullYear()}`;
}

function clockTime(date: Date): string {
  return [date.getHours(), date.getMinutes()]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

async function publishAs(account: Account): Promise<string> {
  const { token } = await openSession(sendHttp, account);
  const { id } = await createMatch(sendHttp, token, {
    venue,
    startsAt: localTime(7, 19, 30).toISOString(),
    leaveDeadline: localTime(5, 18, 15).toISOString(),
  });
  return id;
}

async function openDetail(id: string): Promise<void> {
  navigation.params = { id };
  await openScreen("match-detail-screen");
}

/** The text below each counted heading, such as `Asil (3)`. */
function groupTexts(): Record<string, string> {
  const [, ...parts] = visibleText().split(
    /((?:Asil|Yedek|Bekleyen teklif) \(\d+\))/
  );
  const groups: Record<string, string> = {};
  for (let index = 0; index < parts.length; index += 2) {
    groups[parts[index]] = parts[index + 1];
  }
  return groups;
}

async function expectHeadings(...headings: string[]): Promise<void> {
  await waitFor(() =>
    expect(
      Object.keys(groupTexts()).sort(),
      `görünen: ${visibleText()}`
    ).toEqual(headings.sort())
  );
}

/** Each player's heading, and whether one element holds only that player. */
function shownPlayers(players: NewPlayer[]) {
  const names = players.map(({ displayName }) => displayName);
  return players.map(({ displayName, confirmedAt }) => {
    const details = [
      displayName,
      turkishDate(confirmedAt),
      clockTime(confirmedAt),
    ];
    const others = names.filter((name) => name !== displayName);
    return {
      displayName,
      headings: Object.entries(groupTexts())
        .filter(([, text]) => text.includes(displayName))
        .map(([heading]) => heading),
      hasOwnTime: Array.from(document.querySelectorAll("body *")).some(
        ({ textContent }) =>
          details.every((detail) => textContent?.includes(detail)) &&
          !others.some((name) => textContent?.includes(name))
      ),
    };
  });
}

function expectMatchInfo(): void {
  const text = visibleText();
  expect(text).toContain(venue);
  expect(text).toContain(turkishDate(localTime(7, 19, 30)));
  expect(text).toContain("19:30");
  expect(text).toContain(turkishDate(localTime(5, 18, 15)));
  expect(text).toContain("18:15");
}

describe("participants of the owner's match", () => {
  // Late and early hours in two zones, so UTC cannot pass as local time.
  it.each(["Europe/Istanbul", "America/New_York"])(
    "shows main and reserve players in their groups in the local time of %s",
    async (timeZone) => {
      vi.stubEnv("TZ", timeZone);
      const players: NewPlayer[] = [
        {
          displayName: "Ayşe Yılmaz",
          status: "main",
          confirmedAt: localTime(-3, 23, 40),
        },
        {
          displayName: "Burak Demir",
          status: "main",
          confirmedAt: localTime(-2, 0, 15),
        },
        {
          displayName: "Cem Kaya",
          status: "main",
          confirmedAt: localTime(-4, 9, 5),
        },
        {
          displayName: "Deniz Şahin",
          status: "reserve",
          confirmedAt: localTime(-1, 18, 45),
        },
      ];
      const id = await publishAs(await signInNewAccount());
      await registerPlayers(sendHttp, id, players);

      await openDetail(id);

      await expectHeadings("Asil (3)", "Yedek (1)", "Bekleyen teklif (0)");
      const inMain = { headings: ["Asil (3)"], hasOwnTime: true };
      expect(shownPlayers(players), `görünen: ${visibleText()}`).toEqual([
        { displayName: "Ayşe Yılmaz", ...inMain },
        { displayName: "Burak Demir", ...inMain },
        { displayName: "Cem Kaya", ...inMain },
        {
          displayName: "Deniz Şahin",
          headings: ["Yedek (1)"],
          hasOwnTime: true,
        },
      ]);
      const mainText = groupTexts()["Asil (3)"];
      expect(mainText.indexOf("Cem Kaya")).toBeLessThan(
        mainText.indexOf("Ayşe Yılmaz")
      );
      expect(mainText.indexOf("Ayşe Yılmaz")).toBeLessThan(
        mainText.indexOf("Burak Demir")
      );
      expect(groupTexts()["Bekleyen teklif (0)"]).toContain(
        "Bekleyen teklif yok"
      );
      expect(visibleText()).not.toMatch(/Asil oyuncu yok|Yedek oyuncu yok/);
      expect(visibleText()).toContain("12 asil + 2 yedek");
      expect(visibleText()).not.toMatch(englishCopy);
      expect(visibleText()).not.toMatch(englishListCopy);
    }
  );

  it("shows a pending offer next to empty main and reserve groups", async () => {
    const players: NewPlayer[] = [
      {
        displayName: "Elif Arslan",
        status: "offer",
        confirmedAt: localTime(-1, 20, 10),
        offerExpiresAt: localTime(1, 20, 10),
      },
    ];
    const id = await publishAs(await signInNewAccount());
    await registerPlayers(sendHttp, id, players);

    await openDetail(id);

    await expectHeadings("Asil (0)", "Yedek (0)", "Bekleyen teklif (1)");
    expect(shownPlayers(players), `görünen: ${visibleText()}`).toEqual([
      {
        displayName: "Elif Arslan",
        headings: ["Bekleyen teklif (1)"],
        hasOwnTime: true,
      },
    ]);
    const groups = groupTexts();
    expect(groups["Asil (0)"]).toContain("Asil oyuncu yok");
    expect(groups["Yedek (0)"]).toContain("Yedek oyuncu yok");
    expect(visibleText()).not.toContain("Bekleyen teklif yok");
  });

  it.each([
    ["a registered player", true],
    ["an account without a registration", false],
  ])(
    "is hidden from %s and requested only by the owner",
    async (_case, registered) => {
      const owner = await createAccount();
      const id = await publishAs(owner);
      const [player] = await registerPlayers(sendHttp, id, [
        {
          displayName: "Fatma Çelik",
          status: "main",
          confirmedAt: localTime(-1, 12, 0),
        },
      ]);
      const viewer = registered ? player : await createAccount();
      const participantRequests: string[] = [];
      const currentFetch = globalThis.fetch;
      vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(
          input instanceof Request ? input.url : String(input)
        );
        if (url.pathname.includes("/participants")) {
          participantRequests.push(url.pathname);
        }
        return currentFetch(input, init);
      });

      await signInWithEmail(viewer.email, viewer.password);
      const sawList = watchPage(() =>
        /Asil \(\d+\)|Yedek \(\d+\)|Bekleyen teklif \(\d+\)|Katılımcılar|Fatma Çelik|Katılımcılar yüklenemedi/.test(
          visibleText()
        )
      );
      await openDetail(id);
      await waitFor(() => expectMatchInfo());
      // Leaves time for a request that starts only after the match is shown.
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(participantRequests).toEqual([]);
      expect(sawList()).toBe(false);

      // The same match and counter with the owner, so the checks above can fail.
      unmountScreen();
      await signOut();
      await signInWithEmail(owner.email, owner.password);
      await openDetail(id);
      await expectHeadings("Asil (1)", "Yedek (0)", "Bekleyen teklif (0)");
      expect(visibleText()).toContain("Fatma Çelik");
      expect(participantRequests).toContain(`/api/matches/${id}/participants`);
    }
  );
});

describe("participants that cannot be loaded", () => {
  it.each([
    ["the connection fails", connectionFailure, connectionError],
    [
      "the server refuses",
      async () => Response.json({ error: "not_match_owner" }, { status: 403 }),
      rejectionError,
    ],
    [
      "the server fails",
      async () => new Response("Server Error", { status: 500 }),
      rejectionError,
    ],
  ])(
    "keeps the match and offers a retry that works when %s",
    async (_case, respond, message) => {
      const id = await publishAs(await signInNewAccount());
      stubRequest("GET", `/api/matches/${id}/participants`, respond);
      await openDetail(id);

      await waitFor(() => expect(visibleText()).toContain(message));
      const otherMessage =
        message === connectionError ? rejectionError : connectionError;
      expect(visibleText()).not.toContain(otherMessage);
      expectMatchInfo();
      expect(groupTexts()).toEqual({});
      expect(visibleText()).not.toMatch(emptyTexts);
      expect(visibleText()).not.toMatch(englishCopy);
      expect(button("Yeniden dene")).toBeDefined();
      const { width, height } = touchTarget(button("Yeniden dene")!);
      expect(width).toBeGreaterThanOrEqual(48);
      expect(height).toBeGreaterThanOrEqual(48);

      vi.unstubAllGlobals();
      await pressWhenEnabled("Yeniden dene");

      await expectHeadings("Asil (0)", "Yedek (0)", "Bekleyen teklif (0)");
      expect(visibleText()).not.toContain(message);
      expect(button("Yeniden dene")).toBeUndefined();
      expectMatchInfo();
    }
  );
});
