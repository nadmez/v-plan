/**
 * @vitest-environment jsdom
 */
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { signOut } from "../src/lib/sign-out";
import {
  closeAccountPool,
  createAccount,
  type Account,
} from "./helpers/accounts";
import { openSession, putDisplayName, sendHttp } from "./helpers/api";
import {
  chooseDate,
  chooseTime,
  dayText,
  localTime,
  timeText,
} from "./helpers/date-time-field";
import {
  connectionFailure,
  lostResponse,
  stubRequest,
} from "./helpers/fetch-stub";
import {
  connectionError,
  destinations,
  englishCopy,
  heldResponse,
  isDisabled,
  loadDefault,
  openScreen,
  pressWhenEnabled,
  recordBodies,
  resetNavigation,
  sessionExpired,
  signInNewAccount,
  watchPage,
} from "./helpers/match-screens";
import {
  closeMatchPool,
  storedMatches,
  type StoredMatch,
} from "./helpers/matches";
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

vi.mock("react-native", async () =>
  (await import("./helpers/native-modules")).reactNativeMock()
);
vi.mock("expo-router", async () =>
  (await import("./helpers/native-modules")).expoRouterMock()
);
vi.mock("../src/components/date-time-field", async () =>
  (await import("./helpers/date-time-field")).dateTimeFieldMock()
);

const formLabels = [
  "Tarih",
  "Saat",
  "Salon",
  "Son ayrılma tarihi",
  "Son ayrılma saati",
] as const;
type FormLabel = (typeof formLabels)[number];
type FormInput = { startsAt: Date; venue: string; leaveDeadline: Date };

const requiredMessages = formLabels.map((label) => `${label} gerekli.`);
const notFutureError = "Başlangıç gelecekte olmalı.";
const deadlineError = "Son ayrılma başlangıçtan önce olmalı.";
const publishError = "Maç yayımlanamadı. Yeniden deneyin.";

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

const showsForm = () => field("Tarih") !== undefined;

function formValues(): (string | undefined)[] {
  return formLabels.map((label) => field(label)?.value);
}

function expectedValues(input: FormInput): string[] {
  return [
    dayText(input.startsAt),
    timeText(input.startsAt),
    input.venue,
    dayText(input.leaveDeadline),
    timeText(input.leaveDeadline),
  ];
}

function validInput(): FormInput {
  return {
    startsAt: localTime(7, 19, 30),
    venue: "Moda Spor Merkezi",
    leaveDeadline: localTime(5, 18, 15),
  };
}

async function openForm(): Promise<Account> {
  const account = await signInNewAccount();
  await openScreen("publish-match-screen");
  await waitFor(() =>
    expect(showsForm(), `form yok: ${visibleText()}`).toBe(true)
  );
  return account;
}

async function fillForm(input: FormInput, skipped?: FormLabel): Promise<void> {
  const steps: Record<FormLabel, () => Promise<void>> = {
    Tarih: () => chooseDate("Tarih", input.startsAt),
    Saat: () => chooseTime("Saat", input.startsAt),
    Salon: () => fill("Salon", input.venue),
    "Son ayrılma tarihi": () =>
      chooseDate("Son ayrılma tarihi", input.leaveDeadline),
    "Son ayrılma saati": () =>
      chooseTime("Son ayrılma saati", input.leaveDeadline),
  };
  for (const label of formLabels) {
    if (label !== skipped) {
      await steps[label]();
    }
  }
}

async function openFilledForm(input: FormInput): Promise<Account> {
  const account = await openForm();
  await fillForm(input);
  return account;
}

/** Expects one stored match and that the screen opened its detail. */
async function expectPublished({ email }: Account): Promise<StoredMatch> {
  await waitFor(() =>
    expect(
      navigation.router.replace,
      `detay açılmadı: ${visibleText()}`
    ).toHaveBeenCalled()
  );
  const matches = await storedMatches(email);
  expect(matches).toHaveLength(1);
  expect(navigation.router.replace.mock.calls[0][0]).toBe(
    `/matches/${matches[0].id}`
  );
  return matches[0];
}

function expectStored(match: StoredMatch, input: FormInput): void {
  expect({
    venue: match.venue,
    startsAt: match.startsAt.getTime(),
    leaveDeadline: match.leaveDeadline.getTime(),
  }).toEqual({
    venue: input.venue,
    startsAt: input.startsAt.getTime(),
    leaveDeadline: input.leaveDeadline.getTime(),
  });
}

async function waitForText(text: string): Promise<void> {
  await waitFor(() => expect(visibleText()).toContain(text));
}

function expectTouchTarget(label: string): void {
  const { width, height } = touchTarget(button(label)!);
  expect(width).toBeGreaterThanOrEqual(48);
  expect(height).toBeGreaterThanOrEqual(48);
}

describe("welcome state", () => {
  it("opens the form with Maç yayımla", async () => {
    const account = await createAccount();
    const { token } = await openSession(sendHttp, account);
    expect((await putDisplayName(sendHttp, token, "Ayşe")).status).toBe(200);
    await renderScreen(await loadDefault("src/screens/sign-in-screen"));
    await fill("E-posta", account.email);
    await fill("Parola", account.password);
    await press("Giriş");
    await waitForText("Yaklaşan maçlar");

    expect(button("Maç yayımla"), "Maç yayımla eylemi yok").toBeDefined();
    expectTouchTarget("Maç yayımla");
    expect(visibleText()).not.toMatch(englishCopy);

    await press("Maç yayımla");
    await waitFor(() => expect(destinations()).toEqual(["/matches/new"]));
  });
});

describe("form", () => {
  it("is the screen of the /matches/new route", async () => {
    expect(await loadDefault("src/app/matches/new")).toBe(
      await loadDefault("src/screens/publish-match-screen")
    );
  });

  it("shows five empty fields, the fixed capacity, and the action", async () => {
    await openForm();

    expect(formValues()).toEqual(["", "", "", "", ""]);
    expect(visibleText()).toContain("12 asil + 2 yedek");
    expect(button("Maçı yayımla")).toBeDefined();
    expectTouchTarget("Maçı yayımla");
    expect(visibleText()).not.toMatch(englishCopy);
  });

  it("has no control that changes the capacity", async () => {
    await openForm();

    const inputs = document.querySelectorAll(
      "input, textarea, select, [role='slider'], [role='spinbutton']"
    );
    const buttonTexts = Array.from(
      document.querySelectorAll("button, [role='button']"),
      (control) =>
        `${control.getAttribute("aria-label") ?? ""} ${control.textContent}`
    );
    expect(inputs).toHaveLength(formLabels.length);
    expect(
      buttonTexts.filter((text) => /asil|yedek|kapasite|[+−-]/i.test(text))
    ).toEqual([]);
  });

  it("shows the match date as the leave date until the user picks one", async () => {
    const [firstDay, secondDay] = [localTime(7, 12, 0), localTime(9, 12, 0)];
    await openForm();

    await chooseDate("Tarih", firstDay);
    await waitFor(() =>
      expect(field("Son ayrılma tarihi")?.value).toBe(dayText(firstDay))
    );

    await chooseDate("Tarih", secondDay);
    await waitFor(() =>
      expect(field("Son ayrılma tarihi")?.value).toBe(dayText(secondDay))
    );
  });

  it.each([
    ["an earlier day", 5],
    ["the match day itself", 7],
  ])("keeps %s picked as the leave date", async (_case, leaveDays) => {
    const leaveDay = localTime(leaveDays, 12, 0);
    const newMatchDay = localTime(9, 12, 0);
    await openForm();
    await chooseDate("Tarih", localTime(7, 12, 0));

    await chooseDate("Son ayrılma tarihi", leaveDay);
    await chooseDate("Tarih", newMatchDay);

    await waitFor(() =>
      expect(field("Tarih")?.value).toBe(dayText(newMatchDay))
    );
    expect(field("Son ayrılma tarihi")?.value).toBe(dayText(leaveDay));
  });
});

describe("publishing", () => {
  it.each(["Europe/Istanbul", "America/New_York"])(
    "sends the chosen local times in %s and opens the match",
    async (timeZone) => {
      vi.stubEnv("TZ", timeZone);
      const input = validInput();
      const account = await openFilledForm(input);

      await press("Maçı yayımla");

      expectStored(await expectPublished(account), input);
      expect(destinations()).toHaveLength(1);
    }
  );

  it("uses the match date when no leave date was picked", async () => {
    const input = { ...validInput(), leaveDeadline: localTime(7, 17, 0) };
    const account = await openForm();
    await fillForm(input, "Son ayrılma tarihi");

    await press("Maçı yayımla");

    expectStored(await expectPublished(account), input);
  });

  it("accepts a leave deadline in the past", async () => {
    const input = { ...validInput(), leaveDeadline: localTime(-1, 10, 0) };
    const account = await openFilledForm(input);

    await press("Maçı yayımla");

    expectStored(await expectPublished(account), input);
    expect(visibleText()).not.toContain(deadlineError);
  });

  it("publishes another match when the form is opened again", async () => {
    const { email } = await openFilledForm(validInput());
    await press("Maçı yayımla");
    await waitFor(() => expect(destinations()).toHaveLength(1));
    unmountScreen();

    await openScreen("publish-match-screen");
    await waitFor(() => expect(showsForm()).toBe(true));
    await fillForm(validInput());
    await press("Maçı yayımla");

    await waitFor(() => expect(destinations()).toHaveLength(2));
    expect(await storedMatches(email)).toHaveLength(2);
    expect(new Set(destinations()).size).toBe(2);
  });
});

describe("form validation", () => {
  const shownRequiredMessages = () =>
    requiredMessages.filter((message) => visibleText().includes(message));

  it("asks for all five values when the form is empty", async () => {
    await openForm();
    const sent = recordBodies("POST", "/api/matches");

    await press("Maçı yayımla");

    await waitFor(() =>
      expect(shownRequiredMessages()).toEqual(requiredMessages)
    );
    expect(sent).toEqual([]);
    expect(visibleText()).not.toMatch(englishCopy);
  });

  // A missing leave date alone is not possible: it follows the match date.
  it.each(["Tarih", "Saat", "Salon", "Son ayrılma saati"] as const)(
    "asks only for %s when the rest is filled",
    async (label) => {
      await openForm();
      await fillForm(validInput(), label);
      const sent = recordBodies("POST", "/api/matches");

      await press("Maçı yayımla");

      await waitFor(() =>
        expect(shownRequiredMessages()).toEqual([`${label} gerekli.`])
      );
      expect(sent).toEqual([]);
    }
  );

  it("does not accept a venue of only spaces", async () => {
    await openFilledForm({ ...validInput(), venue: "   " });
    const sent = recordBodies("POST", "/api/matches");

    await press("Maçı yayımla");

    await waitForText("Salon gerekli.");
    expect(sent).toEqual([]);
  });

  it("does not accept a start a minute ago", async () => {
    await openFilledForm({
      ...validInput(),
      startsAt: new Date(Date.now() - 60_000),
      leaveDeadline: localTime(-2, 12, 0),
    });
    const sent = recordBodies("POST", "/api/matches");

    await press("Maçı yayımla");

    await waitForText(notFutureError);
    expect(sent).toEqual([]);
  });

  it.each([
    ["equal to", 30],
    ["after", 31],
  ])("does not accept a leave deadline %s the start", async (_case, minute) => {
    await openFilledForm({
      ...validInput(),
      leaveDeadline: localTime(7, 19, minute),
    });
    const sent = recordBodies("POST", "/api/matches");

    await press("Maçı yayımla");

    await waitForText(deadlineError);
    expect(sent).toEqual([]);
  });
});

describe("sending", () => {
  it("disables the action while the request is running", async () => {
    const account = await openFilledForm(validInput());
    expect(isDisabled("Maçı yayımla")).toBe(false);
    const { respond, release } = heldResponse();
    stubRequest("POST", "/api/matches", respond);

    await press("Maçı yayımla");

    await waitFor(() => expect(isDisabled("Maçı yayımla")).toBe(true));
    expect(destinations()).toEqual([]);
    release();
    await expectPublished(account);
  });

  it("creates one match on a double tap", async () => {
    const account = await openFilledForm(validInput());
    const sent = recordBodies("POST", "/api/matches");
    const action = button("Maçı yayımla")!;

    action.click();
    action.click();

    await expectPublished(account);
    // A second request could still be running, so its id must be the same.
    expect(new Set(sent.map(({ requestId }) => requestId)).size).toBe(1);
  });

  it("keeps the values and the request id after a connection failure", async () => {
    const input = validInput();
    const account = await openFilledForm(input);
    stubRequest("POST", "/api/matches", connectionFailure);
    const failed = recordBodies("POST", "/api/matches");
    await press("Maçı yayımla");
    await waitForText(connectionError);
    expect(formValues()).toEqual(expectedValues(input));
    expect(visibleText()).not.toMatch(englishCopy);

    vi.unstubAllGlobals();
    const retried = recordBodies("POST", "/api/matches");
    await pressWhenEnabled("Maçı yayımla");

    expectStored(await expectPublished(account), input);
    expect(failed).toHaveLength(1);
    expect(failed[0].requestId).toEqual(expect.any(String));
    expect(retried.map(({ requestId }) => requestId)).toEqual([
      failed[0].requestId,
    ]);
  });

  it("opens the existing match when the first answer was lost", async () => {
    const account = await openFilledForm(validInput());
    stubRequest("POST", "/api/matches", lostResponse);
    await press("Maçı yayımla");
    await waitForText(connectionError);
    expect(await storedMatches(account.email)).toHaveLength(1);

    vi.unstubAllGlobals();
    await pressWhenEnabled("Maçı yayımla");

    await expectPublished(account);
  });

  const rejection = (error: string) => () =>
    Response.json({ error }, { status: 400 });

  it.each([
    ["venue_required", rejection("venue_required"), "Salon gerekli."],
    ["starts_at_not_future", rejection("starts_at_not_future"), notFutureError],
    [
      "leave_deadline_not_before_start",
      rejection("leave_deadline_not_before_start"),
      deadlineError,
    ],
    ["another code", rejection("request_id_invalid"), publishError],
    [
      "a plain error",
      () => new Response("Server Error", { status: 500 }),
      publishError,
    ],
  ])(
    "explains a rejection with %s and keeps the values",
    async (_case, reply, message) => {
      const input = validInput();
      await openFilledForm(input);
      stubRequest("POST", "/api/matches", async () => reply());

      await press("Maçı yayımla");

      await waitForText(message);
      expect(visibleText()).not.toContain(connectionError);
      expect(visibleText()).not.toMatch(englishCopy);
      expect(formValues()).toEqual(expectedValues(input));
      expect(destinations()).toEqual([]);
    }
  );
});

describe("session", () => {
  async function expectRedirectWithoutForm(): Promise<void> {
    const sawForm = watchPage(showsForm);
    await openScreen("publish-match-screen");
    await waitFor(() => expect(destinations()).toContain("/"));
    expect(sawForm()).toBe(false);
  }

  it("redirects to / without showing the form when signed out", async () => {
    await expectRedirectWithoutForm();
  });

  it("drops the session and redirects to / on a 401 answer", async () => {
    await openFilledForm(validInput());
    stubRequest("POST", "/api/matches", sessionExpired);

    await press("Maçı yayımla");
    await waitFor(() => expect(new Set(destinations())).toEqual(new Set("/")));

    unmountScreen();
    vi.unstubAllGlobals();
    resetNavigation();
    await expectRedirectWithoutForm();
  });
});
