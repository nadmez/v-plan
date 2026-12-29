/**
 * @vitest-environment jsdom
 */
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { hasSession } from "../src/lib/api";
import { signInWithEmail } from "../src/lib/sign-in";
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
  type Match,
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

type Availability = {
  mainAvailable: number;
  reserveAvailable: number;
  myStatus: "main" | "reserve" | "offer" | null;
  offerExpiresAt: string | null;
  serverTime: string;
};

const venue = "Moda Spor Merkezi";
const availabilityServerError = "Yer durumu yüklenemedi. Yeniden deneyin.";
const englishDetailCopy =
  /\b(availability|offer|offers|expires?|remaining|minutes?|full|canceled|cancelled|started|participant|participants|players?|edit)\b/i;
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
  await Promise.all([
    closeAccountPool(),
    closeMatchPool(),
    closeRegistrationPool(),
  ]);
});

const availabilityPath = (id: string) => `/api/matches/${id}/availability`;
const showsMatch = () => visibleText().includes(venue);

function turkishDate(date: Date): string {
  const month = turkishMonths[date.getMonth()];
  return `${date.getDate()} ${month} ${date.getFullYear()}`;
}

function makeAvailability(overrides: Partial<Availability> = {}): Availability {
  return {
    mainAvailable: 12,
    reserveAvailable: 2,
    myStatus: null,
    offerExpiresAt: null,
    serverTime: new Date().toISOString(),
    ...overrides,
  };
}

function stubAvailability(
  id: string,
  availability: Availability
): { calls: () => number } {
  let count = 0;
  stubRequest("GET", availabilityPath(id), async () => {
    count += 1;
    return Response.json(availability, { status: 200 });
  });
  return { calls: () => count };
}

function trackRequests(matchPath: (pathname: string) => boolean): string[] {
  const requests: string[] = [];
  const currentFetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request?.url ?? String(input));
    if (matchPath(url.pathname)) {
      requests.push(url.pathname);
    }
    return currentFetch(input, init);
  });
  return requests;
}

async function publishAs(
  account: { email: string; password: string; authName: string },
  startsAt = localTime(7, 19, 30),
  leaveDeadline = localTime(5, 18, 15)
): Promise<Match> {
  const { token } = await openSession(sendHttp, account);
  return createMatch(sendHttp, token, {
    venue,
    startsAt: startsAt.toISOString(),
    leaveDeadline: leaveDeadline.toISOString(),
  });
}

async function openDetail(id: string): Promise<void> {
  navigation.params = { id };
  await openScreen("match-detail-screen");
}

/** True when one element holds the label and its values, but no others. */
function hasBlock(label: RegExp, values: string[], others: string[]): boolean {
  return Array.from(document.querySelectorAll("body *")).some((element) => {
    const text = element.textContent ?? "";
    return (
      label.test(text) &&
      values.every((value) => text.includes(value)) &&
      !others.some((value) => text.includes(value))
    );
  });
}

/** True when one element holds the status text without match info block text. */
function hasSeparateStatusBlock(
  statusText: string,
  infoTexts: string[]
): boolean {
  return Array.from(document.querySelectorAll("body *")).some((element) => {
    const text = element.textContent ?? "";
    return (
      text.includes(statusText) &&
      !infoTexts.some((info) => text.includes(info))
    );
  });
}

function expectInfoBlocks(
  startsAt = localTime(7, 19, 30),
  leaveDeadline = localTime(5, 18, 15)
): void {
  const date = turkishDate(startsAt);
  const deadline = [turkishDate(leaveDeadline), "18:15"];
  const capacity = "12 asil + 2 yedek";
  const blocks = {
    date: hasBlock(/tarih/i, [date], ["19:30", venue, ...deadline, capacity]),
    time: hasBlock(/saat/i, ["19:30"], [date, venue, ...deadline, capacity]),
    venue: hasBlock(/salon/i, [venue], [date, "19:30", ...deadline, capacity]),
    deadline: hasBlock(/son ayrılma/i, deadline, [
      date,
      "19:30",
      venue,
      capacity,
    ]),
    capacity: hasBlock(
      /kapasite/i,
      [capacity],
      [date, "19:30", venue, ...deadline]
    ),
  };
  expect(blocks, `görünen: ${visibleText()}`).toEqual({
    date: true,
    time: true,
    venue: true,
    deadline: true,
    capacity: true,
  });
}

function expectTurkish(): void {
  const text = visibleText();
  expect(text).not.toMatch(englishCopy);
  expect(text).not.toMatch(englishDetailCopy);
}

function expectTouchTarget(
  control: HTMLElement | undefined,
  label: string
): void {
  expect(control, `${label} bulunamadı: ${visibleText()}`).toBeDefined();
  const { width, height } = touchTarget(control!);
  expect(width, `${label} genişliği`).toBeGreaterThanOrEqual(48);
  expect(height, `${label} yüksekliği`).toBeGreaterThanOrEqual(48);
}

describe("info blocks and availability status block", () => {
  it("shows Tarih, Saat, Salon, Son ayrılma, Kapasite and a separate text status block", async () => {
    const account = await signInNewAccount();
    const startsAt = localTime(7, 19, 30);
    const leaveDeadline = localTime(5, 18, 15);
    const { id } = await publishAs(account, startsAt, leaveDeadline);
    stubAvailability(
      id,
      makeAvailability({ mainAvailable: 2, reserveAvailable: 2 })
    );

    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("2 asil yer açık"));

    expectInfoBlocks(startsAt, leaveDeadline);
    expect(
      hasSeparateStatusBlock("2 asil yer açık", [
        turkishDate(startsAt),
        "19:30",
        venue,
        turkishDate(leaveDeadline),
        "18:15",
        "12 asil + 2 yedek",
      ]),
      `durum ayrı bir blokta olmalı: ${visibleText()}`
    ).toBe(true);
    expectTurkish();
  });

  it("shows Maç iptal edildi for a canceled match and never shadows it with open spots, Dolu, offer, or errors", async () => {
    const account = await signInNewAccount();
    const { id } = await publishAs(account);
    await alterMatch(id, { canceledAt: hoursFromNow(0) });
    stubAvailability(
      id,
      makeAvailability({
        mainAvailable: 3,
        reserveAvailable: 1,
        myStatus: "offer",
        offerExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      })
    );

    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("Maç iptal edildi"));
    await new Promise((resolve) => setTimeout(resolve, 100));

    expectInfoBlocks();
    const text = visibleText();
    expect(text).not.toMatch(
      /asil yer açık|yedek yer açık|Dolu|Asil yer teklifi|Kalan süre/
    );
    expectTurkish();

    unmountScreen();
    stubRequest("GET", availabilityPath(id), connectionFailure);
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("Maç iptal edildi"));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(visibleText()).not.toContain(connectionError);
    expect(visibleText()).not.toContain(availabilityServerError);
    expect(visibleText()).not.toMatch(
      /asil yer açık|yedek yer açık|Dolu|Asil yer teklifi/
    );
  });

  it("shows Maç başladı for a started match and hides open spots, Dolu, and offer text", async () => {
    const account = await signInNewAccount();
    const pastStart = localTime(-1, 19, 30);
    const pastDeadline = localTime(-2, 18, 15);
    const { id } = await publishAs(account);
    await alterMatch(id, {
      startsAt: pastStart.toISOString(),
      leaveDeadline: pastDeadline.toISOString(),
    });
    stubAvailability(
      id,
      makeAvailability({
        mainAvailable: 4,
        reserveAvailable: 2,
        myStatus: "offer",
        offerExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      })
    );

    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("Maç başladı"));

    expectInfoBlocks(pastStart, pastDeadline);
    expect(visibleText()).not.toMatch(
      /asil yer açık|yedek yer açık|Dolu|Asil yer teklifi|Kalan süre/
    );
    expectTurkish();
  });

  it("shows Maç başladı when startsAt equals serverTime", async () => {
    const account = await signInNewAccount();
    const startsAt = localTime(7, 19, 30);
    const { id } = await publishAs(account, startsAt, localTime(5, 18, 15));
    stubAvailability(
      id,
      makeAvailability({
        mainAvailable: 5,
        reserveAvailable: 2,
        serverTime: startsAt.toISOString(),
      })
    );

    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("Maç başladı"));

    expect(visibleText()).not.toMatch(
      /asil yer açık|yedek yer açık|Dolu|Asil yer teklifi/
    );
  });
});

describe("status priority and live offer countdown", () => {
  it.each([
    [
      "active offer takes top priority and rounds up remaining seconds",
      {
        mainAvailable: 3,
        reserveAvailable: 2,
        myStatus: "offer" as const,
        offsetMs: 30_000,
      },
      ["Asil yer teklifi", "Kalan süre: 1 dk"],
      [
        /asil yer açık|yedek yer açık|Dolu|Asil yerin kesinleşti|Yedek listesindesin/,
      ],
    ],
    [
      "main status overrides open spots",
      {
        mainAvailable: 3,
        reserveAvailable: 2,
        myStatus: "main" as const,
        offsetMs: null,
      },
      ["Asil yerin kesinleşti"],
      [
        /asil yer açık|yedek yer açık|Dolu|Asil yer teklifi|Yedek listesindesin/,
      ],
    ],
    [
      "reserve status overrides open spots",
      {
        mainAvailable: 0,
        reserveAvailable: 1,
        myStatus: "reserve" as const,
        offsetMs: null,
      },
      ["Yedek listesindesin"],
      [
        /asil yer açık|yedek yer açık|Dolu|Asil yer teklifi|Asil yerin kesinleşti/,
      ],
    ],
    [
      "null status with open main spots",
      {
        mainAvailable: 2,
        reserveAvailable: 2,
        myStatus: null,
        offsetMs: null,
      },
      ["2 asil yer açık"],
      [
        /yedek yer açık|Dolu|Asil yer teklifi|Asil yerin kesinleşti|Yedek listesindesin/,
      ],
    ],
    [
      "null status with full main and open reserve spots",
      {
        mainAvailable: 0,
        reserveAvailable: 2,
        myStatus: null,
        offsetMs: null,
      },
      ["Asil dolu · 2 yedek yer açık"],
      [
        /asil yer açık|Asil yer teklifi|Asil yerin kesinleşti|Yedek listesindesin/,
      ],
    ],
    [
      "null status when both main and reserve are full",
      {
        mainAvailable: 0,
        reserveAvailable: 0,
        myStatus: null,
        offsetMs: null,
      },
      ["Dolu"],
      [
        /asil yer açık|yedek yer açık|Asil yer teklifi|Asil yerin kesinleşti|Yedek listesindesin/,
      ],
    ],
  ])("shows %s", async (_case, setup, expectedTexts, forbiddenPatterns) => {
    const account = await signInNewAccount();
    const { id } = await publishAs(account);
    // Skew server clock 5 minutes behind client clock to verify server-time offset math.
    const serverNow = Date.now() - 5 * 60_000;
    stubAvailability(
      id,
      makeAvailability({
        mainAvailable: setup.mainAvailable,
        reserveAvailable: setup.reserveAvailable,
        myStatus: setup.myStatus,
        offerExpiresAt:
          setup.offsetMs === null
            ? null
            : new Date(serverNow + setup.offsetMs).toISOString(),
        serverTime: new Date(serverNow).toISOString(),
      })
    );

    await openDetail(id);
    for (const expected of expectedTexts) {
      await waitFor(() => expect(visibleText()).toContain(expected));
    }
    for (const forbidden of forbiddenPatterns) {
      expect(visibleText()).not.toMatch(forbidden);
    }
    expectTurkish();
  });

  it("updates the active offer countdown live as time passes", async () => {
    const account = await signInNewAccount();
    const { id } = await publishAs(account);
    const serverNow = Date.now();
    stubAvailability(
      id,
      makeAvailability({
        mainAvailable: 11,
        myStatus: "offer",
        offerExpiresAt: new Date(serverNow + 61_500).toISOString(),
        serverTime: new Date(serverNow).toISOString(),
      })
    );

    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("Kalan süre: 2 dk"));
    await waitFor(() => expect(visibleText()).toContain("Kalan süre: 1 dk"));
  }, 6000);

  it("reloads availability when an offer hits zero without showing 0 dk or negative minutes", async () => {
    const account = await signInNewAccount();
    const { id } = await publishAs(account);
    const serverNow = Date.now();
    let calls = 0;

    stubRequest("GET", availabilityPath(id), async () => {
      calls += 1;
      if (calls === 1) {
        return Response.json(
          makeAvailability({
            mainAvailable: 11,
            myStatus: "offer",
            offerExpiresAt: new Date(serverNow + 1_200).toISOString(),
            serverTime: new Date(serverNow).toISOString(),
          }),
          { status: 200 }
        );
      }
      return Response.json(
        makeAvailability({
          mainAvailable: 12,
          myStatus: null,
          offerExpiresAt: null,
          serverTime: new Date().toISOString(),
        }),
        { status: 200 }
      );
    });

    const sawZeroOrNegative = watchPage(() =>
      /Kalan süre:\s*(0|-\d+)\s*dk/.test(visibleText())
    );
    await openDetail(id);
    await waitFor(() => expect(visibleText()).toContain("Kalan süre: 1 dk"));

    await waitFor(() => {
      expect(calls).toBeGreaterThanOrEqual(2);
      expect(visibleText()).toContain("12 asil yer açık");
    });
    expect(sawZeroOrNegative()).toBe(false);
  }, 6000);
});

describe("owner and non-owner visibility", () => {
  it("shows both availability and Katılımcılar to the owner, including on a canceled match", async () => {
    const owner = await signInNewAccount();
    const { id } = await publishAs(owner);
    await registerPlayers(sendHttp, id, [
      {
        displayName: "Ayşe Yılmaz",
        status: "main",
        confirmedAt: localTime(-1, 12, 0),
      },
    ]);

    await openDetail(id);
    await waitFor(() => {
      const text = visibleText();
      expect(text).toContain("11 asil yer açık");
      expect(text).toContain("Katılımcılar");
      expect(text).toContain("Ayşe Yılmaz");
    });

    unmountScreen();
    await alterMatch(id, { canceledAt: hoursFromNow(0) });

    await openDetail(id);
    await waitFor(() => {
      const text = visibleText();
      expect(text).toContain("Maç iptal edildi");
      expect(text).toContain("Katılımcılar");
      expect(text).toContain("Ayşe Yılmaz");
    });
    expect(visibleText()).not.toMatch(/asil yer açık|yedek yer açık|Dolu/);
  });

  it("hides Katılımcılar, Düzenle, Maçı iptal et, and player names from a non-owner and sends no /participants request", async () => {
    const owner = await createAccount();
    const { id } = await publishAs(owner);
    const [player] = await registerPlayers(sendHttp, id, [
      {
        displayName: "Fatma Çelik",
        status: "main",
        confirmedAt: localTime(-1, 12, 0),
      },
    ]);

    const participantRequests = trackRequests((pathname) =>
      pathname.includes("/participants")
    );
    await signInWithEmail(player.email, player.password);
    await openDetail(id);

    await waitFor(() =>
      expect(visibleText()).toContain("Asil yerin kesinleşti")
    );
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(participantRequests).toEqual([]);
    const text = visibleText();
    expect(text).not.toContain("Katılımcılar");
    expect(text).not.toContain("Fatma Çelik");
    expect(button("Düzenle")).toBeUndefined();
    expect(button("Maçı iptal et")).toBeUndefined();
    expect(text).not.toContain("Düzenle");
    expect(text).not.toContain("Maçı iptal et");
  });
});

describe("direct link, session protection, and 404 handling", () => {
  it("redirects to / without showing match or availability when signed out", async () => {
    const { id } = await publishAs(await createAccount());
    const sawContent = watchPage(
      () => showsMatch() || /asil yer açık|Dolu|Asil yer/.test(visibleText())
    );

    await openDetail(id);
    await waitFor(() => expect(destinations()).toContain("/"));
    expect(sawContent()).toBe(false);
  });

  it("drops the session and redirects to / when availability returns 401", async () => {
    const { id } = await publishAs(await signInNewAccount());
    let saw401 = false;
    stubRequest("GET", availabilityPath(id), async () => {
      saw401 = true;
      return sessionExpired();
    });
    const sawAvailability = watchPage(() =>
      /asil yer açık|yedek yer açık|Dolu|Asil yer/.test(visibleText())
    );

    await openDetail(id);
    await waitFor(() => {
      expect(saw401).toBe(true);
      expect(hasSession()).toBe(false);
      expect(destinations()).toContain("/");
    });
    expect(sawAvailability()).toBe(false);

    unmountScreen();
    vi.unstubAllGlobals();
    resetNavigation();
    await openDetail(id);
    await waitFor(() => expect(destinations()).toContain("/"));
  });

  it("shows Maç bulunamadı on 404 without sending an /availability request", async () => {
    await signInNewAccount();
    const unknownId = randomUUID();
    const availabilityRequests = trackRequests((pathname) =>
      pathname.includes("/availability")
    );

    await openDetail(unknownId);
    await waitFor(() => expect(visibleText()).toContain("Maç bulunamadı"));
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(visibleText()).not.toContain(connectionError);
    expect(availabilityRequests).toEqual([]);
    expectTurkish();
  });
});

describe("availability loading and error states", () => {
  it("keeps info blocks visible while availability is loading without showing misleading Dolu or 0 asil yer açık", async () => {
    const account = await signInNewAccount();
    const startsAt = localTime(7, 19, 30);
    const leaveDeadline = localTime(5, 18, 15);
    const { id } = await publishAs(account, startsAt, leaveDeadline);
    const { respond, release } = heldResponse();
    stubRequest("GET", availabilityPath(id), async () =>
      respond(async () =>
        Response.json(
          makeAvailability({ mainAvailable: 6, reserveAvailable: 2 }),
          { status: 200 }
        )
      )
    );

    await openDetail(id);
    await waitFor(() => expect(showsMatch()).toBe(true));
    expectInfoBlocks(startsAt, leaveDeadline);
    expect(visibleText()).not.toMatch(/Dolu|0 asil yer açık/);

    release();
    await waitFor(() => expect(visibleText()).toContain("6 asil yer açık"));
  });

  it.each([
    [
      "connection failure",
      connectionFailure,
      connectionError,
      availabilityServerError,
    ],
    [
      "non-401 server failure",
      async () => new Response("Server Error", { status: 500 }),
      availabilityServerError,
      connectionError,
    ],
  ])(
    "shows %s with Yeniden dene while keeping info blocks visible and recovers on retry",
    async (_case, respond, expectedError, otherError) => {
      const account = await signInNewAccount();
      const startsAt = localTime(7, 19, 30);
      const leaveDeadline = localTime(5, 18, 15);
      const { id } = await publishAs(account, startsAt, leaveDeadline);
      stubRequest("GET", availabilityPath(id), respond);

      await openDetail(id);
      await waitFor(() => expect(visibleText()).toContain(expectedError));

      expectInfoBlocks(startsAt, leaveDeadline);
      expect(visibleText()).not.toContain(otherError);
      expect(visibleText()).not.toMatch(/Dolu|0 asil yer açık/);
      expectTouchTarget(button("Yeniden dene"), "Yeniden dene");
      expectTurkish();

      stubAvailability(
        id,
        makeAvailability({ mainAvailable: 9, reserveAvailable: 2 })
      );
      await pressWhenEnabled("Yeniden dene");

      await waitFor(() => expect(visibleText()).toContain("9 asil yer açık"));
      expect(visibleText()).not.toContain(expectedError);
      expectInfoBlocks(startsAt, leaveDeadline);
    }
  );
});
