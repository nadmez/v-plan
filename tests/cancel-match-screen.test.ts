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
import { localTime, timeText } from "./helpers/date-time-field";
import { connectionFailure, stubRequest } from "./helpers/fetch-stub";
import {
  connectionError,
  englishCopy,
  heldResponse,
  openScreen,
  resetNavigation,
  signInNewAccount,
} from "./helpers/match-screens";
import {
  alterMatch,
  closeMatchPool,
  createMatch,
  getMatch,
  hoursFromNow,
  matchFrom,
  type Match,
} from "./helpers/matches";
import { navigation } from "./helpers/native-modules";
import {
  closeRegistrationPool,
  registerPlayers,
} from "./helpers/registrations";
import { touchTarget, unmountScreen, waitFor } from "./helpers/screen";

vi.mock("react-native", async () =>
  (await import("./helpers/native-modules")).reactNativeMock()
);
vi.mock("expo-router", async () =>
  (await import("./helpers/native-modules")).expoRouterMock()
);

const cancelLabel = "Maçı iptal et";
const dismissLabel = "Vazgeç";
const confirmLabel = "Evet, iptal et";
const title = "Maç iptal edilsin mi?";
const warning = "Bu işlem geri alınamaz.";
const canceledLabel = "Maç iptal edildi";
const startedError = "Başlamış maç iptal edilemez.";
const genericError = "Maç iptal edilemedi. Yeniden deneyin.";
const englishCancelCopy =
  /\b(cancel|canceled|cancelled|cancellation|confirm|yes|no|close|edit|undo|undone|irreversible|started)\b/i;
const months =
  "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(
    " "
  );

type Fixture = {
  owner: Account;
  token: string;
  match: Match;
  startsAt: Date;
  leaveDeadline: Date;
};

afterEach(async () => {
  unmountScreen();
  vi.useRealTimers();
  vi.unstubAllGlobals();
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

const settle = () => new Promise((resolve) => setTimeout(resolve, 100));
const cancelPath = (data: Fixture) => `/api/matches/${data.match.id}/cancel`;

function isVisible(element: HTMLElement): boolean {
  if (!element.isConnected) return false;
  for (
    let node: HTMLElement | null = element;
    node;
    node = node.parentElement
  ) {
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

function all(selector = "*"): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>(selector)
  ).filter(isVisible);
}

function pageText(): string {
  return (document.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

function hasExactText(text: string): boolean {
  return all().some((element) => element.textContent?.trim() === text);
}

function control(label: string): HTMLElement | undefined {
  return all("button, [role='button']").find(
    (element) =>
      element.textContent?.trim() === label ||
      element.getAttribute("aria-label") === label ||
      Array.from(element.querySelectorAll("*")).some(
        (child) => child.textContent?.trim() === label
      )
  );
}

function enabled(label: string): boolean {
  const element = control(label);
  return (
    element !== undefined &&
    !element.matches(":disabled, [aria-disabled='true']")
  );
}

async function click(element: HTMLElement): Promise<void> {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function press(label: string): Promise<void> {
  await waitFor(() =>
    expect(enabled(label), `"${label}" kullanılamıyor: ${pageText()}`).toBe(
      true
    )
  );
  await click(control(label)!);
}

function expectTouchTarget(label: string): void {
  const element = control(label);
  expect(element, `"${label}" yok: ${pageText()}`).toBeDefined();
  const { width, height } = touchTarget(element!);
  expect(width, `${label} genişliği`).toBeGreaterThanOrEqual(48);
  expect(height, `${label} yüksekliği`).toBeGreaterThanOrEqual(48);
}

function expectTurkish(): void {
  const labels = all("[aria-label]").map(
    (element) => element.getAttribute("aria-label") ?? ""
  );
  const text = [pageText(), ...labels].join(" ");
  expect(text).not.toMatch(englishCopy);
  expect(text).not.toMatch(englishCancelCopy);
}

async function fixture(): Promise<Fixture> {
  const owner = await signInNewAccount();
  const { token } = await openSession(sendHttp, owner);
  const startsAt = localTime(7, 19, 30);
  const leaveDeadline = localTime(5, 18, 15);
  const match = await createMatch(sendHttp, token, {
    venue: "Moda Spor Merkezi",
    startsAt: startsAt.toISOString(),
    leaveDeadline: leaveDeadline.toISOString(),
  });
  return { owner, token, match, startsAt, leaveDeadline };
}

async function openDetail(data: Fixture): Promise<void> {
  navigation.params = { id: data.match.id };
  await openScreen("match-detail-screen");
  await waitFor(() => expect(pageText()).toContain(data.match.venue));
}

async function openConfirmation(data: Fixture): Promise<void> {
  await openDetail(data);
  await press(cancelLabel);
  await waitFor(() =>
    expect(hasExactText(title), `görünen: ${pageText()}`).toBe(true)
  );
}

async function switchTo(account: Account): Promise<void> {
  unmountScreen();
  await signOut();
  await signInWithEmail(account.email, account.password);
}

/** Records write requests and forwards them to the current fetch. */
function recordWrites(): string[] {
  const writes: string[] = [];
  const currentFetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : null;
    const method = (init?.method ?? request?.method ?? "GET").toUpperCase();
    if (method !== "GET") {
      writes.push(
        `${method} ${new URL(request?.url ?? String(input)).pathname}`
      );
    }
    return currentFetch(input, init);
  });
  return writes;
}

async function readMatch(data: Fixture): Promise<Match> {
  return matchFrom(await getMatch(sendHttp, data.token, data.match.id));
}

function turkishDate(date: Date): string {
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function expectMatchInfo(data: Fixture): void {
  const text = pageText();
  expect(text).toContain(data.match.venue);
  expect(text).toContain(turkishDate(data.startsAt));
  expect(text).toContain(timeText(data.startsAt));
  expect(text).toMatch(/son ayrılma/i);
  expect(text).toContain(turkishDate(data.leaveDeadline));
  expect(text).toContain(timeText(data.leaveDeadline));
}

async function expectCanceled(data: Fixture): Promise<void> {
  await waitFor(() => {
    expect(hasExactText(canceledLabel), `görünen: ${pageText()}`).toBe(true);
    expect(hasExactText(title)).toBe(false);
    expect(control("Düzenle")).toBeUndefined();
    expect(control(cancelLabel)).toBeUndefined();
  });
  expect(hasExactText("Düzenle")).toBe(false);
  expect(hasExactText(cancelLabel)).toBe(false);
  expectMatchInfo(data);
}

async function expectUnchanged(data: Fixture): Promise<void> {
  await settle();
  expect(hasExactText(canceledLabel)).toBe(false);
  expect(await readMatch(data)).toEqual(data.match);
  expectMatchInfo(data);
}

/** The Paper backdrop is an empty button beside the dialog's content. */
function backdrop(): HTMLElement | undefined {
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
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        child.matches("button, [role='button']") &&
        (child.textContent ?? "").trim() === ""
    );
    if (overlay) return overlay;
  }
  return undefined;
}

async function addPlayers(data: Fixture): Promise<void> {
  await registerPlayers(sendHttp, data.match.id, [
    {
      displayName: "Ayşe Yılmaz",
      status: "main",
      confirmedAt: new Date(Date.now() - 3000),
    },
    {
      displayName: "Burak Demir",
      status: "reserve",
      confirmedAt: new Date(Date.now() - 2000),
    },
    {
      displayName: "Cem Kaya",
      status: "offer",
      confirmedAt: new Date(Date.now() - 1000),
      offerExpiresAt: new Date(Date.now() + 15 * 60_000),
    },
  ]);
}

async function expectPlayers(): Promise<void> {
  await waitFor(() => {
    const text = pageText();
    for (const expected of [
      "Asil (1)",
      "Yedek (1)",
      "Bekleyen teklif (1)",
      "Ayşe Yılmaz",
      "Burak Demir",
      "Cem Kaya",
    ]) {
      expect(text).toContain(expected);
    }
  });
}

describe("cancellation confirmation", () => {
  it("asks the owner to confirm without sending a request", async () => {
    const data = await fixture();
    await openDetail(data);
    await waitFor(() =>
      expect(control(cancelLabel), `görünen: ${pageText()}`).toBeDefined()
    );
    expect(hasExactText(title)).toBe(false);
    expect(hasExactText(canceledLabel)).toBe(false);
    expectTouchTarget(cancelLabel);
    const writes = recordWrites();

    await press(cancelLabel);

    await waitFor(() => {
      const dialog = all().find((element) => {
        const text = element.textContent ?? "";
        return (
          text.includes(title) &&
          text.includes(warning) &&
          text.includes(dismissLabel) &&
          text.includes(confirmLabel)
        );
      });
      expect(dialog, `görünen: ${pageText()}`).toBeDefined();
    });
    expectTouchTarget(dismissLabel);
    expectTouchTarget(confirmLabel);
    expectTurkish();
    await expectUnchanged(data);
    expect(writes).toEqual([]);
  });

  it.each([
    ["Vazgeç", false],
    ["a touch outside the dialog", true],
  ])("closes with %s and changes nothing", async (_case, outside) => {
    const data = await fixture();
    await openConfirmation(data);
    const writes = recordWrites();

    if (outside) {
      const overlay = backdrop();
      expect(overlay, "onay penceresinin dış alanı yok").toBeDefined();
      await click(overlay!);
    } else {
      await press(dismissLabel);
    }

    await waitFor(() => expect(hasExactText(title)).toBe(false));
    await expectUnchanged(data);
    expect(writes).toEqual([]);
    expect(control(cancelLabel)).toBeDefined();
    expect(control("Düzenle")).toBeDefined();
  });
});

describe("canceled match details", () => {
  it("cancels after confirmation and keeps the details and participants", async () => {
    const data = await fixture();
    await addPlayers(data);
    await openConfirmation(data);
    await expectPlayers();
    const writes = recordWrites();

    await press(confirmLabel);

    await expectCanceled(data);
    await expectPlayers();
    expect(writes).toEqual([`POST ${cancelPath(data)}`]);
    expect((await readMatch(data)).canceledAt).toBeTruthy();
    expectTurkish();
  });

  it.each([
    ["the owner", true],
    ["another account", false],
  ])("shows an already canceled match to %s", async (_case, asOwner) => {
    const data = await fixture();
    await addPlayers(data);
    await alterMatch(data.match.id, { canceledAt: hoursFromNow(0) });
    if (!asOwner) await switchTo(await createAccount());

    await openDetail(data);

    await expectCanceled(data);
    if (asOwner) await expectPlayers();
    expectTurkish();
  });
});

describe("unavailable cancellation", () => {
  it.each([
    ["another account", "stranger"],
    ["a started match", "started"],
    ["the device time reaching the start", "device"],
  ])("hides the action for %s", async (_case, scenario) => {
    const data = await fixture();
    await openDetail(data);
    await waitFor(() =>
      expect(control(cancelLabel), `görünen: ${pageText()}`).toBeDefined()
    );
    unmountScreen();

    if (scenario === "stranger") {
      await switchTo(await createAccount());
    } else if (scenario === "started") {
      await alterMatch(data.match.id, {
        startsAt: hoursFromNow(-1),
        leaveDeadline: hoursFromNow(-2),
      });
    } else {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(data.startsAt);
    }

    await openDetail(data);
    await settle();
    expect(control(cancelLabel)).toBeUndefined();
    expect(pageText()).not.toContain(cancelLabel);
    expect(hasExactText(canceledLabel)).toBe(false);
  });
});

describe("cancellation requests", () => {
  it("sends only one request while cancellation is running", async () => {
    const data = await fixture();
    await openConfirmation(data);
    const { respond, release } = heldResponse();
    stubRequest("POST", cancelPath(data), respond);
    const writes = recordWrites();
    const confirm = control(confirmLabel)!;

    try {
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await waitFor(() => expect(writes.length).toBeGreaterThan(0));
      await settle();

      for (const label of [confirmLabel, cancelLabel]) {
        const element = control(label);
        if (element) await click(element);
      }
      const reopened = control(confirmLabel);
      if (reopened) await click(reopened);
      await settle();

      expect(writes).toEqual([`POST ${cancelPath(data)}`]);
    } finally {
      release();
    }

    await expectCanceled(data);
    expect(writes).toEqual([`POST ${cancelPath(data)}`]);
  });

  it("explains a connection failure and allows another attempt", async () => {
    const data = await fixture();
    await openConfirmation(data);
    stubRequest("POST", cancelPath(data), connectionFailure);

    await press(confirmLabel);

    await waitFor(() => expect(pageText()).toContain(connectionError));
    await expectUnchanged(data);
    expectTurkish();

    vi.unstubAllGlobals();
    const writes = recordWrites();
    await waitFor(() =>
      expect(
        [confirmLabel, "Yeniden dene", cancelLabel].some(enabled),
        `görünen: ${pageText()}`
      ).toBe(true)
    );
    if (enabled(confirmLabel)) {
      await press(confirmLabel);
    } else if (enabled("Yeniden dene")) {
      await press("Yeniden dene");
    } else {
      await press(cancelLabel);
      await press(confirmLabel);
    }

    await expectCanceled(data);
    expect(writes).toEqual([`POST ${cancelPath(data)}`]);
    expect((await readMatch(data)).canceledAt).toBeTruthy();
  });

  it("explains that the server found the match already started", async () => {
    const data = await fixture();
    await openConfirmation(data);
    await alterMatch(data.match.id, {
      startsAt: hoursFromNow(-1),
      leaveDeadline: hoursFromNow(-2),
    });

    await press(confirmLabel);

    await waitFor(() => expect(pageText()).toContain(startedError));
    await settle();
    expect(hasExactText(canceledLabel)).toBe(false);
    expect((await readMatch(data)).canceledAt).toBeNull();
    expect(pageText()).not.toContain(connectionError);
    expectTurkish();
  });

  it.each([
    [
      "a forbidden request",
      async () => Response.json({ error: "not_match_owner" }, { status: 403 }),
    ],
    [
      "a missing match",
      async () => Response.json({ error: "match_not_found" }, { status: 404 }),
    ],
    [
      "a server error",
      async () => new Response("Server Error", { status: 500 }),
    ],
  ])("explains %s", async (_case, respond) => {
    const data = await fixture();
    await openConfirmation(data);
    stubRequest("POST", cancelPath(data), respond);

    await press(confirmLabel);

    await waitFor(() => expect(pageText()).toContain(genericError));
    await expectUnchanged(data);
    expect(pageText()).not.toContain(connectionError);
    expectTurkish();
  });
});
