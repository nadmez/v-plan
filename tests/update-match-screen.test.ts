/**
 * @vitest-environment jsdom
 */
import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { signInWithEmail } from "../src/lib/sign-in";
import { signOut } from "../src/lib/sign-out";
import {
  closeAccountPool,
  createAccount,
  type Account,
} from "./helpers/accounts";
import { openSession, sendHttp } from "./helpers/api";
import {
  chooseDate,
  chooseTime,
  dayText,
  localTime,
  timeText,
} from "./helpers/date-time-field";
import {
  closeRoutes,
  currentPath,
  expectPath,
  navigationCalls,
  openRoute,
} from "./helpers/edit-navigation";
import { connectionFailure, stubRequest } from "./helpers/fetch-stub";
import {
  connectionError,
  englishCopy,
  heldResponse,
  isDisabled,
  loadDefault,
  pressWhenEnabled,
  signInNewAccount,
  watchPage,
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
import {
  addRegistration,
  closeRegistrationPool,
} from "./helpers/registrations";
import {
  button,
  field,
  fill,
  press,
  touchTarget,
  visibleText,
  waitFor,
} from "./helpers/screen";

vi.mock("react-native", async () =>
  (await import("./helpers/native-modules")).reactNativeMock()
);
vi.mock("expo-router", async () =>
  (await import("./helpers/edit-navigation")).editRouterMock()
);
vi.mock("../src/components/date-time-field", async () =>
  (await import("./helpers/date-time-field")).dateTimeFieldMock()
);

const save = "Değişiklikleri kaydet";
const notFutureError = "Başlangıç gelecekte olmalı.";
const deadlineError = "Son ayrılma başlangıçtan önce olmalı.";
const genericError = "Değişiklikler kaydedilemedi. Yeniden deneyin.";
const englishEditCopy =
  /\b(edit|editing|save|saving|changes|update|cancel|canceled|cancelled|owner|started)\b/i;
const turkishMonths =
  "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(
    " "
  );

type Values = { startsAt: Date; venue: string; leaveDeadline: Date };
type Fixture = {
  account: Account;
  token: string;
  match: Match;
  initial: Values;
};

afterEach(async () => {
  closeRoutes();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await signOut();
});

afterAll(async () => {
  await Promise.all([
    closeAccountPool(),
    closeMatchPool(),
    closeRegistrationPool(),
  ]);
});

function initialValues(): Values {
  return {
    startsAt: localTime(7, 19, 30),
    venue: "Moda Spor Merkezi",
    leaveDeadline: localTime(5, 18, 15),
  };
}

async function fixture(signedIn = true): Promise<Fixture> {
  const account = signedIn ? await signInNewAccount() : await createAccount();
  const { token } = await openSession(sendHttp, account);
  const initial = initialValues();
  const match = await createMatch(sendHttp, token, {
    venue: initial.venue,
    startsAt: initial.startsAt.toISOString(),
    leaveDeadline: initial.leaveDeadline.toISOString(),
  });
  return { account, token, match, initial };
}

const detailPath = (id: string) => `/matches/${id}`;
const editPath = (id: string) => `/matches/${id}/edit`;
const apiPath = (id: string) => `/api/matches/${id}`;
const showsForm = () => field("Tarih") !== undefined;

function formValues(): (string | undefined)[] {
  return [
    "Tarih",
    "Saat",
    "Salon",
    "Son ayrılma tarihi",
    "Son ayrılma saati",
  ].map((label) => field(label)?.value);
}

function expectedValues(values: Values): string[] {
  return [
    dayText(values.startsAt),
    timeText(values.startsAt),
    values.venue,
    dayText(values.leaveDeadline),
    timeText(values.leaveDeadline),
  ];
}

async function expectForm(values: Values): Promise<void> {
  await waitFor(() =>
    expect(formValues(), `görünen: ${visibleText()}`).toEqual(
      expectedValues(values)
    )
  );
}

function expectTurkish(): void {
  expect(visibleText()).not.toMatch(englishCopy);
  expect(visibleText()).not.toMatch(englishEditCopy);
}

function expectTouchTarget(label: string): void {
  const control = button(label);
  expect(control, `"${label}" düğmesi yok: ${visibleText()}`).toBeDefined();
  const { width, height } = touchTarget(control!);
  expect(width).toBeGreaterThanOrEqual(48);
  expect(height).toBeGreaterThanOrEqual(48);
}

async function openEdit(data?: Fixture): Promise<Fixture> {
  const opened = data ?? (await fixture());
  await openRoute(editPath(opened.match.id));
  await expectForm(opened.initial);
  return opened;
}

async function openDetail(id: string, venue: string): Promise<void> {
  await openRoute(detailPath(id));
  await waitFor(() => expect(visibleText()).toContain(venue));
}

async function openEditFromDetail(data: Fixture): Promise<void> {
  await openDetail(data.match.id, data.initial.venue);
  await pressWhenEnabled("Düzenle");
  await waitFor(() => expectPath(editPath(data.match.id)));
  await expectForm(data.initial);
}

function turkishDate(date: Date): string {
  return `${date.getDate()} ${turkishMonths[date.getMonth()]} ${date.getFullYear()}`;
}

function hasBlock(label: RegExp, values: string[], others: string[]): boolean {
  return Array.from(document.querySelectorAll("body *")).some((element) => {
    if (element.closest("[hidden]")) return false;
    const text = element.textContent ?? "";
    return (
      label.test(text) &&
      values.every((value) => text.includes(value)) &&
      !others.some((value) => text.includes(value))
    );
  });
}

async function expectDetail(id: string, values: Values): Promise<void> {
  await waitFor(() => {
    expectPath(detailPath(id));
    expect(showsForm(), `görünen: ${visibleText()}`).toBe(false);
    const date = turkishDate(values.startsAt);
    const time = timeText(values.startsAt);
    const deadline = [
      turkishDate(values.leaveDeadline),
      timeText(values.leaveDeadline),
    ];
    expect(
      {
        date: hasBlock(/tarih/i, [date], [time, values.venue, ...deadline]),
        time: hasBlock(/saat/i, [time], [date, values.venue, ...deadline]),
        venue: hasBlock(/salon/i, [values.venue], [date, time, ...deadline]),
        deadline: hasBlock(/son ayrılma/i, deadline, [
          date,
          time,
          values.venue,
        ]),
      },
      `görünen: ${visibleText()}`
    ).toEqual({ date: true, time: true, venue: true, deadline: true });
  });
}

async function readMatch(data: Fixture): Promise<Match> {
  return matchFrom(await getMatch(sendHttp, data.token, data.match.id));
}

async function expectSaved(data: Fixture, values: Values): Promise<void> {
  await expectDetail(data.match.id, values);
  const stored = await readMatch(data);
  expect({
    venue: stored.venue,
    startsAt: Date.parse(stored.startsAt),
    leaveDeadline: Date.parse(stored.leaveDeadline),
  }).toEqual({
    venue: values.venue.trim(),
    startsAt: values.startsAt.getTime(),
    leaveDeadline: values.leaveDeadline.getTime(),
  });
}

/** Records every write request while letting it reach the server. */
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

function changedValues(): Values {
  return {
    startsAt: localTime(9, 21, 45),
    venue: "Kadıköy Salonu",
    leaveDeadline: localTime(8, 16, 10),
  };
}

async function editAll(values: Values): Promise<void> {
  await chooseDate("Tarih", values.startsAt);
  await chooseTime("Saat", values.startsAt);
  await fill("Salon", values.venue);
  await chooseDate("Son ayrılma tarihi", values.leaveDeadline);
  await chooseTime("Son ayrılma saati", values.leaveDeadline);
  await expectForm(values);
}

function routeFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((item) => {
    const path = join(directory, item.name);
    return item.isDirectory() ? routeFiles(path) : [path];
  });
}

describe("edit action on the match detail", () => {
  it("lets the owner open the edit route", async () => {
    const data = await fixture();
    await openDetail(data.match.id, data.initial.venue);

    await waitFor(() =>
      expect(button("Düzenle"), `görünen: ${visibleText()}`).toBeDefined()
    );
    expectTouchTarget("Düzenle");
    expectTurkish();

    await press("Düzenle");

    await waitFor(() => expectPath(editPath(data.match.id)));
    await expectForm(data.initial);
  });

  it.each([
    ["another account", "stranger"],
    ["a registered player", "player"],
    ["the owner of a started match", "started"],
    ["the owner when the device time reaches the start", "device"],
    ["the owner of a canceled match", "canceled"],
  ])("is hidden from %s", async (_case, scenario) => {
    const data = await fixture();
    await openDetail(data.match.id, data.initial.venue);
    await waitFor(() =>
      expect(button("Düzenle"), `görünen: ${visibleText()}`).toBeDefined()
    );
    closeRoutes();

    if (scenario === "stranger" || scenario === "player") {
      const viewer = await createAccount();
      if (scenario === "player") {
        await addRegistration(data.match.id, viewer.email, {
          status: "main",
          confirmedAt: new Date(),
        });
      }
      await signOut();
      await signInWithEmail(viewer.email, viewer.password);
    } else if (scenario === "started") {
      await alterMatch(data.match.id, {
        startsAt: hoursFromNow(-1),
        leaveDeadline: hoursFromNow(-2),
      });
    } else if (scenario === "device") {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(data.initial.startsAt);
    } else {
      await alterMatch(data.match.id, { canceledAt: hoursFromNow(0) });
    }

    await openDetail(data.match.id, data.initial.venue);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(button("Düzenle")).toBeUndefined();
    expect(visibleText()).not.toContain("Düzenle");
  });
});

describe("edit form", () => {
  it("is the screen of the /matches/[id]/edit route", async () => {
    const routes = routeFiles("src/app").filter((file) => {
      const route = file
        .replace(/^src\/app/, "")
        .replace(/\.(tsx|ts|jsx|js)$/, "")
        .replace(/\/\([^/]+\)/g, "")
        .replace(/\/index$/, "");
      return /^\/matches\/\[[^\]]+\]\/edit$/.test(route);
    });

    expect(routes, "düzenleme rotası yok").toHaveLength(1);
    const route = routes[0].replace(/\.(tsx|ts|jsx|js)$/, "");
    expect(await loadDefault(route)).toBe(
      await loadDefault("src/screens/edit-match-screen")
    );
  });

  it.each(["Europe/Istanbul", "America/New_York"])(
    "shows the current local values and fixed capacity in %s",
    async (timeZone) => {
      vi.stubEnv("TZ", timeZone);
      const data = await fixture();
      // Near midnight, so another time zone shows a different day.
      const initial = {
        startsAt: localTime(7, 0, 30),
        venue: data.initial.venue,
        leaveDeadline: localTime(5, 23, 45),
      };
      await alterMatch(data.match.id, {
        startsAt: initial.startsAt.toISOString(),
        leaveDeadline: initial.leaveDeadline.toISOString(),
      });

      await openEdit({ ...data, initial });

      expect(visibleText()).toContain("12 asil + 2 yedek");
      expectTouchTarget(save);
      expectTurkish();
      const inputs = document.querySelectorAll(
        "input, textarea, select, [role='slider'], [role='spinbutton']"
      );
      const controls = Array.from(
        document.querySelectorAll("button, [role='button'], [role='switch']"),
        (control) =>
          `${control.getAttribute("aria-label") ?? ""} ${control.textContent}`
      );
      expect(inputs).toHaveLength(5);
      expect(
        controls.filter((text) => /asil|yedek|kapasite|[+−-]/i.test(text))
      ).toEqual([]);
    }
  );

  it.each([
    ["a later date", "date", 9, 19, 30, 7, 18, 15],
    ["an earlier date", "date", 6, 19, 30, 4, 18, 15],
    ["a later time", "time", 7, 23, 45, 5, 22, 30],
    ["an earlier time across midnight", "time", 7, 0, 30, 4, 23, 15],
  ] as const)(
    "shifts and saves the leave deadline for %s",
    async (
      _case,
      mode,
      day,
      hour,
      minute,
      leaveDay,
      leaveHour,
      leaveMinute
    ) => {
      vi.stubEnv("TZ", "Europe/Istanbul");
      const data = await openEdit();
      const startsAt = localTime(day, hour, minute);

      if (mode === "date") {
        await chooseDate("Tarih", startsAt);
      } else {
        await chooseTime("Saat", startsAt);
      }

      const expected = {
        ...data.initial,
        startsAt,
        leaveDeadline: localTime(leaveDay, leaveHour, leaveMinute),
      };
      await expectForm(expected);
      await press(save);
      await expectSaved(data, expected);
    }
  );

  it("saves a leave deadline that the user changes after shifting it", async () => {
    const data = await fixture();
    await openEditFromDetail(data);
    const changed = changedValues();

    await chooseDate("Tarih", changed.startsAt);
    await chooseTime("Saat", changed.startsAt);
    await expectForm({
      ...data.initial,
      startsAt: changed.startsAt,
      leaveDeadline: localTime(7, 20, 30),
    });
    await fill("Salon", changed.venue);
    await chooseDate("Son ayrılma tarihi", changed.leaveDeadline);
    await chooseTime("Son ayrılma saati", changed.leaveDeadline);
    await expectForm(changed);

    await press(save);

    await expectSaved(data, changed);
    expect(visibleText()).not.toContain(data.initial.venue);
    expectTurkish();
  });

  it("keeps the leave deadline when only the venue changes", async () => {
    const data = await openEdit();
    await fill("Salon", "Kadıköy Salonu");
    const expected = { ...data.initial, venue: "Kadıköy Salonu" };
    await expectForm(expected);

    await press(save);

    await expectSaved(data, expected);
  });

  it("saves a change to only the leave deadline", async () => {
    const data = await openEdit();
    const leaveDeadline = localTime(-1, 10, 0);
    await chooseDate("Son ayrılma tarihi", leaveDeadline);
    await chooseTime("Son ayrılma saati", leaveDeadline);

    await press(save);

    await expectSaved(data, { ...data.initial, leaveDeadline });
  });
});

describe("edit validation", () => {
  it.each([
    ["an empty venue", "", "Salon gerekli."],
    ["a venue of only spaces", "   ", "Salon gerekli."],
  ])("does not send %s", async (_case, venue, message) => {
    await openEdit();
    const writes = recordWrites();
    await fill("Salon", venue);

    await press(save);

    await waitFor(() => expect(visibleText()).toContain(message));
    expect(writes).toEqual([]);
    expectTurkish();
  });

  it("does not send a start in the past", async () => {
    await openEdit();
    const writes = recordWrites();
    await chooseDate("Tarih", localTime(-1, 12, 0));

    await press(save);

    await waitFor(() => expect(visibleText()).toContain(notFutureError));
    expect(writes).toEqual([]);
  });

  it.each([
    ["equal to", 30],
    ["after", 31],
  ])("does not send a leave deadline %s the start", async (_case, minute) => {
    await openEdit();
    const writes = recordWrites();
    await chooseDate("Son ayrılma tarihi", localTime(7, 12, 0));
    await chooseTime("Son ayrılma saati", localTime(7, 19, minute));

    await press(save);

    await waitFor(() => expect(visibleText()).toContain(deadlineError));
    expect(writes).toEqual([]);
  });
});

describe("saving changes", () => {
  it("disables saving while the request is running", async () => {
    const data = await openEdit();
    const changed = changedValues();
    await editAll(changed);
    expect(isDisabled(save)).toBe(false);
    const { respond, release } = heldResponse();
    stubRequest("PATCH", apiPath(data.match.id), respond);

    try {
      await press(save);
      await waitFor(() => expect(isDisabled(save)).toBe(true));
      expectPath(editPath(data.match.id));
    } finally {
      release();
    }

    await expectSaved(data, changed);
  });

  it("keeps the entered values after a connection failure and allows a retry", async () => {
    const data = await openEdit();
    const changed = changedValues();
    await editAll(changed);
    stubRequest("PATCH", apiPath(data.match.id), connectionFailure);

    await press(save);

    await waitFor(() => expect(visibleText()).toContain(connectionError));
    await expectForm(changed);
    expectPath(editPath(data.match.id));
    expectTurkish();

    vi.unstubAllGlobals();
    await pressWhenEnabled(save);
    await expectSaved(data, changed);
  });

  it.each([
    ["match_started", "Başlamış maç düzenlenemez."],
    ["match_canceled", "İptal edilmiş maç düzenlenemez."],
  ])(
    "explains the server's %s and keeps the values",
    async (error, message) => {
      const data = await openEdit();
      const changed = changedValues();
      await editAll(changed);
      await alterMatch(
        data.match.id,
        error === "match_started"
          ? { startsAt: hoursFromNow(-1), leaveDeadline: hoursFromNow(-2) }
          : { canceledAt: hoursFromNow(0) }
      );

      await press(save);

      await waitFor(() => expect(visibleText()).toContain(message));
      await expectForm(changed);
      expectPath(editPath(data.match.id));
      expect(visibleText()).not.toContain(connectionError);
      expectTurkish();
    }
  );

  it.each([
    ["venue_required", 400, "Salon gerekli."],
    ["starts_at_not_future", 400, notFutureError],
    ["leave_deadline_not_before_start", 400, deadlineError],
    ["not_match_owner", 403, "Bu maçı yalnızca sahibi düzenleyebilir."],
    ["starts_at_invalid", 400, genericError],
    ["leave_deadline_invalid", 400, genericError],
    ["match_not_found", 404, genericError],
    ["plain server error", 500, genericError],
  ] as const)(
    "explains a rejection with %s and keeps the values",
    async (error, status, message) => {
      const data = await openEdit();
      const changed = changedValues();
      await editAll(changed);
      stubRequest("PATCH", apiPath(data.match.id), async () =>
        status === 500
          ? new Response("Server Error", { status })
          : Response.json({ error }, { status })
      );

      await press(save);

      await waitFor(() => expect(visibleText()).toContain(message));
      await expectForm(changed);
      expectPath(editPath(data.match.id));
      expect(visibleText()).not.toContain(connectionError);
      expectTurkish();
    }
  );
});

describe("edit screen that cannot load the match", () => {
  it.each([
    ["the connection fails", connectionFailure],
    [
      "the server fails",
      async () => new Response("Server Error", { status: 500 }),
    ],
  ])("offers a retry that works when %s", async (_case, respond) => {
    const data = await fixture();
    stubRequest("GET", apiPath(data.match.id), respond);

    await openRoute(editPath(data.match.id));

    await waitFor(() => expect(visibleText()).toContain(connectionError));
    expect(button("Yeniden dene")).toBeDefined();
    expect(showsForm()).toBe(false);
    expectTurkish();

    vi.unstubAllGlobals();
    await pressWhenEnabled("Yeniden dene");
    await expectForm(data.initial);
    expect(visibleText()).not.toContain(connectionError);
  });

  it("says that an unknown match was not found", async () => {
    await signInNewAccount();

    await openRoute(editPath(randomUUID()));

    await waitFor(() => expect(visibleText()).toContain("Maç bulunamadı"));
    expect(showsForm()).toBe(false);
    expectTurkish();
  });
});

describe("session", () => {
  it("redirects to / without showing the form when signed out", async () => {
    const data = await fixture(false);
    const sawForm = watchPage(
      () => Array.from(document.querySelectorAll("input, textarea")).length > 0
    );

    await openRoute(editPath(data.match.id));

    await waitFor(() => expect(currentPath()).toBe("/"));
    expect(navigationCalls.some(({ path }) => path === "/")).toBe(true);
    expect(sawForm()).toBe(false);
  });
});
