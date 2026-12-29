/**
 * @vitest-environment jsdom
 */
import { createElement } from "react";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { hasSession } from "../src/lib/api";
import { signOut } from "../src/lib/sign-out";
import { closeAccountPool, createAccount } from "./helpers/accounts";
import { openSession, putDisplayName, sendHttp } from "./helpers/api";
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
import { navigation } from "./helpers/native-modules";
import {
  button,
  field,
  fill,
  press,
  renderScreen,
  touchTarget,
  unmountScreen,
  visibleText,
  waitFor,
} from "./helpers/screen";

type OnRefreshFn = () => void | Promise<void>;
const refreshState = vi.hoisted(() => ({
  handlers: [] as OnRefreshFn[],
}));

vi.mock("react-native", async () => {
  const web = await (
    await import("./helpers/native-modules")
  ).reactNativeMock();
  const OriginalFlatList = web.FlatList;
  const OriginalRefreshControl = web.RefreshControl;

  function WrappedFlatList(props: Record<string, unknown>) {
    if (typeof props.onRefresh === "function") {
      refreshState.handlers.push(props.onRefresh as OnRefreshFn);
    }
    const control = props.refreshControl as
      { props?: { onRefresh?: unknown } } | undefined;
    if (typeof control?.props?.onRefresh === "function") {
      refreshState.handlers.push(control.props.onRefresh as OnRefreshFn);
    }
    return createElement(OriginalFlatList, props as never);
  }

  function WrappedRefreshControl(props: Record<string, unknown>) {
    if (typeof props.onRefresh === "function") {
      refreshState.handlers.push(props.onRefresh as OnRefreshFn);
    }
    return createElement(OriginalRefreshControl, props as never);
  }

  return {
    ...web,
    FlatList: WrappedFlatList,
    RefreshControl: WrappedRefreshControl,
  };
});

vi.mock("expo-router", async () =>
  (await import("./helpers/native-modules")).expoRouterMock()
);

type MatchItem = {
  id: string;
  venue: string;
  startsAt: string;
  leaveDeadline: string;
  mainCapacity: number;
  reserveCapacity: number;
  canceledAt: string | null;
  isOwner: boolean;
  mainAvailable: number;
  reserveAvailable: number;
  myStatus: "main" | "reserve" | "offer" | null;
  offerExpiresAt: string | null;
};

const serverError = "Maçlar yüklenemedi. Yeniden deneyin.";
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
  refreshState.handlers = [];
  unmountScreen();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetNavigation();
  await signOut();
});

afterAll(closeAccountPool);

function turkishDate(date: Date): string {
  return `${date.getDate()} ${turkishMonths[date.getMonth()]} ${date.getFullYear()}`;
}

function makeMatch(overrides: Partial<MatchItem> = {}): MatchItem {
  const startsAt = localTime(7, 19, 30);
  const leaveDeadline = localTime(5, 18, 15);
  return {
    id: "match-1",
    venue: "Moda Spor Merkezi",
    startsAt: startsAt.toISOString(),
    leaveDeadline: leaveDeadline.toISOString(),
    mainCapacity: 12,
    reserveCapacity: 2,
    canceledAt: null,
    isOwner: false,
    mainAvailable: 12,
    reserveAvailable: 2,
    myStatus: null,
    offerExpiresAt: null,
    ...overrides,
  };
}

function stubMatches(
  matches: MatchItem[],
  serverTime = new Date().toISOString()
): { calls: () => number } {
  let count = 0;
  stubRequest("GET", "/api/matches", async () => {
    count += 1;
    return Response.json({ matches, serverTime }, { status: 200 });
  });
  return { calls: () => count };
}

function matchCard(venue: string): HTMLElement | undefined {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>("button, [role='button']")
  ).filter((element) => element.textContent?.includes(venue));
  return candidates[candidates.length - 1];
}

function expectTouchTarget(
  control: HTMLElement | undefined,
  name: string
): void {
  expect(control, `${name} bulunamadı: ${visibleText()}`).toBeDefined();
  const { width, height } = touchTarget(control!);
  expect(width, `${name} genişliği >= 48 dp olmalı`).toBeGreaterThanOrEqual(48);
  expect(height, `${name} yüksekliği >= 48 dp olmalı`).toBeGreaterThanOrEqual(
    48
  );
}

function triggerPullToRefresh(): void {
  const onRefresh = refreshState.handlers[refreshState.handlers.length - 1];
  expect(onRefresh, "Pull-to-refresh onRefresh tanımlı olmalı").toBeTypeOf(
    "function"
  );
  void onRefresh();
}

describe("entry, navigation, and layout", () => {
  it("takes a named user to Yaklaşan maçlar (not Giriş yapıldı) after sign-in", async () => {
    const account = await createAccount();
    const { token } = await openSession(sendHttp, account);
    expect((await putDisplayName(sendHttp, token, "Ayşe")).status).toBe(200);
    stubMatches([makeMatch()]);

    await renderScreen(await loadDefault("src/screens/sign-in-screen"));
    await fill("E-posta", account.email);
    await fill("Parola", account.password);
    await press("Giriş");

    await waitFor(() => expect(visibleText()).toContain("Yaklaşan maçlar"));
    expect(visibleText()).not.toContain("Giriş yapıldı");
    expect(button("Çıkış")).toBeDefined();
    expect(button("Maç yayımla")).toBeDefined();
  });

  it("takes a first-time user to Yaklaşan maçlar after saving their display name", async () => {
    const account = await createAccount();
    stubMatches([makeMatch()]);

    await renderScreen(await loadDefault("src/screens/sign-in-screen"));
    await fill("E-posta", account.email);
    await fill("Parola", account.password);
    await press("Giriş");
    await waitFor(() => expect(field("Görünen ad")).toBeDefined());

    await fill("Görünen ad", "Mehmet");
    await press("Kaydet");

    await waitFor(() => expect(visibleText()).toContain("Yaklaşan maçlar"));
    expect(visibleText()).not.toContain("Giriş yapıldı");
  });

  it.each([
    ["network failure", connectionFailure],
    ["server failure", async () => new Response("Error", { status: 500 })],
  ])(
    "signs out to the sign-in screen even on %s",
    async (_case, failSignOut) => {
      const account = await createAccount();
      const { token } = await openSession(sendHttp, account);
      expect((await putDisplayName(sendHttp, token, "Deniz")).status).toBe(200);
      stubMatches([makeMatch()]);

      await renderScreen(await loadDefault("src/screens/sign-in-screen"));
      await fill("E-posta", account.email);
      await fill("Parola", account.password);
      await press("Giriş");
      await waitFor(() => expect(visibleText()).toContain("Yaklaşan maçlar"));

      stubRequest("POST", "/api/auth/sign-out", failSignOut);
      await press("Çıkış");

      await waitFor(() => expect(field("E-posta")).toBeDefined());
      expect(field("Parola")).toBeDefined();
      expect(visibleText()).not.toContain("Yaklaşan maçlar");
      expect(button("Çıkış")).toBeUndefined();
    }
  );

  it("navigates to /matches/new when Maç yayımla is pressed and enforces >= 48 dp touch targets", async () => {
    await signInNewAccount();
    stubMatches([makeMatch({ id: "m-1", venue: "Moda Spor Merkezi" })]);

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Moda Spor Merkezi"));

    expectTouchTarget(button("Çıkış"), "Çıkış");
    expectTouchTarget(button("Maç yayımla"), "Maç yayımla");
    expectTouchTarget(matchCard("Moda Spor Merkezi"), "Maç kartı");

    await press("Maç yayımla");
    await waitFor(() => expect(destinations()).toEqual(["/matches/new"]));
  });

  it("has no bottom tabs, no images, no filter/search controls, and Turkish-only copy", async () => {
    await signInNewAccount();
    stubMatches([makeMatch()]);

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Moda Spor Merkezi"));

    expect(
      document.querySelectorAll("[role='tablist'], [role='tab']")
    ).toHaveLength(0);
    expect(document.querySelectorAll("img")).toHaveLength(0);
    expect(
      document.querySelectorAll(
        "input, textarea, select, [role='searchbox'], [role='search']"
      )
    ).toHaveLength(0);
    const controlLabels = Array.from(
      document.querySelectorAll("button, [role='button']"),
      (el) => `${el.getAttribute("aria-label") ?? ""} ${el.textContent ?? ""}`
    );
    expect(
      controlLabels.filter((text) =>
        /\b(ara|filtre|filter|search)\b/i.test(text)
      )
    ).toEqual([]);
    expect(visibleText()).not.toMatch(englishCopy);
  });

  it("navigates to /matches/<id> when a match card is pressed", async () => {
    await signInNewAccount();
    stubMatches([makeMatch({ id: "abc-123", venue: "Kadıköy Salonu" })]);

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(matchCard("Kadıköy Salonu")).toBeDefined());

    matchCard("Kadıköy Salonu")!.dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );

    await waitFor(() => expect(destinations()).toContain("/matches/abc-123"));
  });
});

describe("day grouping, ordering, and card layout", () => {
  it.each(["Europe/Istanbul", "America/New_York"])(
    "groups by local calendar day in %s and orders ascending within each day",
    async (timeZone) => {
      vi.stubEnv("TZ", timeZone);
      await signInNewAccount();

      const day1Late = localTime(2, 23, 45);
      const day2Early = localTime(3, 0, 15);
      const day2Later = localTime(3, 19, 30);

      stubMatches([
        makeMatch({
          id: "d2-later",
          venue: "Salon İkinci Gün Geç",
          startsAt: day2Later.toISOString(),
        }),
        makeMatch({
          id: "d1-late",
          venue: "Salon İlk Gün",
          startsAt: day1Late.toISOString(),
        }),
        makeMatch({
          id: "d2-early",
          venue: "Salon İkinci Gün Erken",
          startsAt: day2Early.toISOString(),
        }),
      ]);

      await openScreen("upcoming-matches-screen");
      await waitFor(() =>
        expect(visibleText()).toContain("Salon İkinci Gün Erken")
      );

      const text = visibleText();
      const h1 = turkishDate(day1Late);
      const h2 = turkishDate(day2Early);
      expect(text).toContain(h1);
      expect(text).toContain(h2);
      // Each day heading should appear once (grouped, not repeated per card).
      expect(text.split(h2)).toHaveLength(2);

      // Day 1 heading < Day 1 card < Day 2 heading < Day 2 early card < Day 2 late card
      expect(text.indexOf(h1)).toBeLessThan(text.indexOf("Salon İlk Gün"));
      expect(text.indexOf("Salon İlk Gün")).toBeLessThan(text.indexOf(h2));
      expect(text.indexOf(h2)).toBeLessThan(
        text.indexOf("Salon İkinci Gün Erken")
      );
      expect(text.indexOf("Salon İkinci Gün Erken")).toBeLessThan(
        text.indexOf("Salon İkinci Gün Geç")
      );

      // Venue precedes 24h time and status inside each card.
      const card = matchCard("Salon İkinci Gün Geç")!;
      const cardText = (card.textContent ?? "").replace(/\s+/g, " ").trim();
      expect(cardText.indexOf("Salon İkinci Gün Geç")).toBeLessThan(
        cardText.indexOf("19:30")
      );
      expect(cardText).toContain("12 asil yer açık");
      expect(text).not.toMatch(englishCopy);
    }
  );

  it("renders Turkish month names for all 12 months", async () => {
    await signInNewAccount();
    const nextYear = new Date().getFullYear() + 1;
    const matches = turkishMonths.map((_month, index) =>
      makeMatch({
        id: `m-${index}`,
        venue: `Salon ${index + 1}`,
        startsAt: new Date(nextYear, index, 15, 19, 30).toISOString(),
        leaveDeadline: new Date(nextYear, index, 14, 18, 0).toISOString(),
      })
    );
    stubMatches(matches);

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Salon 12"));

    for (let index = 0; index < turkishMonths.length; index += 1) {
      expect(visibleText()).toContain(`15 ${turkishMonths[index]} ${nextYear}`);
    }
  });
});

describe("status priority and offer countdown", () => {
  it("shows all 6 status variants with the agreed priority", async () => {
    await signInNewAccount();
    const serverNow = Date.now();
    const serverTime = new Date(serverNow).toISOString();
    const baseTime = localTime(5, 19, 0);

    stubMatches(
      [
        makeMatch({
          id: "s-offer",
          venue: "Teklif Salonu",
          startsAt: new Date(baseTime.getTime()).toISOString(),
          mainAvailable: 0,
          reserveAvailable: 0,
          myStatus: "offer",
          offerExpiresAt: new Date(serverNow + 30_000).toISOString(),
        }),
        makeMatch({
          id: "s-main",
          venue: "Asil Salonu",
          startsAt: new Date(baseTime.getTime() + 60_000).toISOString(),
          mainAvailable: 0,
          reserveAvailable: 0,
          myStatus: "main",
        }),
        makeMatch({
          id: "s-reserve",
          venue: "Yedek Salonu",
          startsAt: new Date(baseTime.getTime() + 120_000).toISOString(),
          mainAvailable: 0,
          reserveAvailable: 0,
          myStatus: "reserve",
        }),
        makeMatch({
          id: "s-open-main",
          venue: "Boş Yer Salonu",
          startsAt: new Date(baseTime.getTime() + 180_000).toISOString(),
          mainAvailable: 5,
          reserveAvailable: 2,
          myStatus: null,
        }),
        makeMatch({
          id: "s-open-reserve",
          venue: "Sıra Salonu",
          startsAt: new Date(baseTime.getTime() + 240_000).toISOString(),
          mainAvailable: 0,
          reserveAvailable: 2,
          myStatus: null,
        }),
        makeMatch({
          id: "s-full",
          venue: "Dolu Salonu",
          startsAt: new Date(baseTime.getTime() + 300_000).toISOString(),
          mainAvailable: 0,
          reserveAvailable: 0,
          myStatus: null,
        }),
      ],
      serverTime
    );

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Dolu Salonu"));

    const cardText = (venue: string) =>
      (matchCard(venue)?.textContent ?? "").replace(/\s+/g, " ").trim();

    expect(cardText("Teklif Salonu")).toContain("Asil yer teklifi");
    expect(cardText("Teklif Salonu")).toContain("Kalan süre: 1 dk");
    expect(cardText("Teklif Salonu")).not.toContain("Dolu");

    expect(cardText("Asil Salonu")).toContain("Asil yerin kesinleşti");
    expect(cardText("Asil Salonu")).not.toContain("Dolu");

    expect(cardText("Yedek Salonu")).toContain("Yedek listesindesin");
    expect(cardText("Yedek Salonu")).not.toContain("Dolu");

    expect(cardText("Boş Yer Salonu")).toContain("5 asil yer açık");
    expect(cardText("Sıra Salonu")).toContain("Asil dolu · 2 yedek yer açık");
    expect(cardText("Dolu Salonu")).toContain("Dolu");
    expect(cardText("Dolu Salonu")).not.toContain("asil yer açık");
    expect(cardText("Dolu Salonu")).not.toContain("yedek yer açık");
  });

  it("computes remaining minutes from offerExpiresAt - serverTime (ceiling) even when client clock is skewed", async () => {
    await signInNewAccount();
    // Server clock is 5 minutes behind the client clock.
    const serverNow = Date.now() - 5 * 60_000;
    stubMatches(
      [
        makeMatch({
          id: "offer-skew",
          venue: "Saat Farkı Salonu",
          myStatus: "offer",
          offerExpiresAt: new Date(serverNow + 61_000).toISOString(),
        }),
        makeMatch({
          id: "offer-exact",
          venue: "Tam Dakika Salonu",
          myStatus: "offer",
          offerExpiresAt: new Date(serverNow + 120_000).toISOString(),
        }),
      ],
      new Date(serverNow).toISOString()
    );

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Saat Farkı Salonu"));

    expect(matchCard("Saat Farkı Salonu")?.textContent).toContain(
      "Kalan süre: 2 dk"
    );
    expect(matchCard("Tam Dakika Salonu")?.textContent).toContain(
      "Kalan süre: 2 dk"
    );
  });

  it("updates the live offer countdown as time passes", async () => {
    await signInNewAccount();
    const serverNow = Date.now();
    stubMatches(
      [
        makeMatch({
          id: "offer-tick",
          venue: "Sayaç Salonu",
          myStatus: "offer",
          offerExpiresAt: new Date(serverNow + 61_500).toISOString(),
        }),
      ],
      new Date(serverNow).toISOString()
    );

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Kalan süre: 2 dk"));

    await waitFor(() => expect(visibleText()).toContain("Kalan süre: 1 dk"));
  }, 6000);

  it("never shows 0 dk or negative minutes when an offer expires and reloads from the server", async () => {
    await signInNewAccount();
    let callCount = 0;
    const serverNow = Date.now();
    stubRequest("GET", "/api/matches", async () => {
      callCount += 1;
      if (callCount === 1) {
        return Response.json(
          {
            matches: [
              makeMatch({
                id: "offer-expire",
                venue: "Süre Dolum Salonu",
                myStatus: "offer",
                mainAvailable: 11,
                offerExpiresAt: new Date(serverNow + 1_200).toISOString(),
              }),
            ],
            serverTime: new Date(serverNow).toISOString(),
          },
          { status: 200 }
        );
      }
      return Response.json(
        {
          matches: [
            makeMatch({
              id: "offer-expire",
              venue: "Süre Dolum Salonu",
              myStatus: null,
              mainAvailable: 12,
              offerExpiresAt: null,
            }),
          ],
          serverTime: new Date().toISOString(),
        },
        { status: 200 }
      );
    });

    const sawZeroOrNegative = watchPage(() =>
      /Kalan süre:\s*(0|-\d+)\s*dk/.test(visibleText())
    );
    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Kalan süre: 1 dk"));

    await waitFor(() => {
      expect(callCount).toBeGreaterThanOrEqual(2);
      expect(visibleText()).toContain("12 asil yer açık");
    });
    expect(sawZeroOrNegative()).toBe(false);
  }, 6000);
});

describe("refresh, loading, empty, error, and 401 states", () => {
  it("shows Yükleniyor until the first response arrives", async () => {
    await signInNewAccount();
    const { respond, release } = heldResponse();
    stubRequest("GET", "/api/matches", async () =>
      respond(async () =>
        Response.json(
          {
            matches: [makeMatch({ venue: "Beklenen Salon" })],
            serverTime: new Date().toISOString(),
          },
          { status: 200 }
        )
      )
    );

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Yükleniyor"));
    expect(visibleText()).not.toContain("Yaklaşan maç yok");
    expect(visibleText()).not.toContain(connectionError);

    release();
    await waitFor(() => expect(visibleText()).toContain("Beklenen Salon"));
    expect(visibleText()).not.toContain("Yükleniyor");
  });

  it("shows Yaklaşan maç yok without loading or error text when empty", async () => {
    await signInNewAccount();
    stubMatches([]);

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Yaklaşan maç yok"));

    expect(visibleText()).not.toContain("Yükleniyor");
    expect(visibleText()).not.toContain(connectionError);
    expect(visibleText()).not.toContain(serverError);
    expect(button("Yeniden dene")).toBeUndefined();
  });

  it.each([
    ["connection failure", connectionFailure, connectionError, serverError],
    [
      "non-401 server error",
      async () => new Response("Server Error", { status: 500 }),
      serverError,
      connectionError,
    ],
  ])(
    "shows %s with Yeniden dene (no empty text) and recovers on retry",
    async (_case, respond, expectedError, otherError) => {
      await signInNewAccount();
      stubRequest("GET", "/api/matches", respond);

      await openScreen("upcoming-matches-screen");
      await waitFor(() => expect(visibleText()).toContain(expectedError));

      expect(visibleText()).not.toContain(otherError);
      expect(visibleText()).not.toContain("Yaklaşan maç yok");
      expectTouchTarget(button("Yeniden dene"), "Yeniden dene");

      stubMatches([makeMatch({ venue: "Kurtarılan Salon" })]);
      await pressWhenEnabled("Yeniden dene");

      await waitFor(() => expect(visibleText()).toContain("Kurtarılan Salon"));
      expect(visibleText()).not.toContain(expectedError);
    }
  );

  it("reloads GET /api/matches on pull-to-refresh and on refocus", async () => {
    await signInNewAccount();
    let callCount = 0;
    stubRequest("GET", "/api/matches", async () => {
      callCount += 1;
      return Response.json(
        {
          matches: [
            makeMatch({
              id: "r-1",
              venue: `Salon Sürüm ${callCount}`,
            }),
          ],
          serverTime: new Date().toISOString(),
        },
        { status: 200 }
      );
    });

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Salon Sürüm 1"));

    triggerPullToRefresh();
    await waitFor(() => {
      expect(callCount).toBe(2);
      expect(visibleText()).toContain("Salon Sürüm 2");
    });

    navigation.refocus();
    await waitFor(() => {
      expect(callCount).toBe(3);
      expect(visibleText()).toContain("Salon Sürüm 3");
    });
  });

  it("keeps loaded matches visible alongside error and Yeniden dene when a refresh fails", async () => {
    await signInNewAccount();
    let shouldFail = false;
    stubRequest("GET", "/api/matches", async () => {
      if (shouldFail) {
        return new Response("Server Error", { status: 500 });
      }
      return Response.json(
        {
          matches: [makeMatch({ venue: "Ekranda Kalan Salon" })],
          serverTime: new Date().toISOString(),
        },
        { status: 200 }
      );
    });

    await openScreen("upcoming-matches-screen");
    await waitFor(() => expect(visibleText()).toContain("Ekranda Kalan Salon"));

    shouldFail = true;
    triggerPullToRefresh();

    await waitFor(() => expect(visibleText()).toContain(serverError));
    expect(visibleText()).toContain("Ekranda Kalan Salon");
    expect(visibleText()).not.toContain("Yaklaşan maç yok");
    expectTouchTarget(button("Yeniden dene"), "Yeniden dene");

    shouldFail = false;
    await pressWhenEnabled("Yeniden dene");
    await waitFor(() => expect(visibleText()).not.toContain(serverError));
    expect(visibleText()).toContain("Ekranda Kalan Salon");
  });

  it("drops the session and shows the sign-in screen when GET /api/matches returns 401 on initial load", async () => {
    const account = await createAccount();
    const { token } = await openSession(sendHttp, account);
    expect((await putDisplayName(sendHttp, token, "Ece")).status).toBe(200);
    let saw401 = false;
    stubRequest("GET", "/api/matches", async () => {
      saw401 = true;
      return sessionExpired();
    });

    await renderScreen(await loadDefault("src/screens/sign-in-screen"));
    await fill("E-posta", account.email);
    await fill("Parola", account.password);
    await press("Giriş");

    await waitFor(() => {
      expect(saw401).toBe(true);
      expect(hasSession()).toBe(false);
      expect(field("E-posta")).toBeDefined();
    });
    expect(field("Parola")).toBeDefined();
    expect(visibleText()).not.toContain("Yaklaşan maçlar");
  });

  it("drops the session and shows the sign-in screen when GET /api/matches returns 401 on refresh", async () => {
    const account = await createAccount();
    const { token } = await openSession(sendHttp, account);
    expect((await putDisplayName(sendHttp, token, "Can")).status).toBe(200);
    let expire = false;
    stubRequest("GET", "/api/matches", async () => {
      if (expire) {
        return sessionExpired();
      }
      return Response.json(
        {
          matches: [makeMatch({ venue: "Eski Salon" })],
          serverTime: new Date().toISOString(),
        },
        { status: 200 }
      );
    });

    await renderScreen(await loadDefault("src/screens/sign-in-screen"));
    await fill("E-posta", account.email);
    await fill("Parola", account.password);
    await press("Giriş");
    await waitFor(() => expect(visibleText()).toContain("Eski Salon"));

    expire = true;
    triggerPullToRefresh();

    await waitFor(() => {
      expect(hasSession()).toBe(false);
      expect(field("E-posta")).toBeDefined();
    });
    expect(field("Parola")).toBeDefined();
    expect(visibleText()).not.toContain("Yaklaşan maçlar");
    expect(visibleText()).not.toContain("Eski Salon");
  });
});
