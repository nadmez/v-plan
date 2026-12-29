/**
 * @vitest-environment jsdom
 */
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import {
  closeAccountPool,
  createAccount,
  type Account,
} from "./helpers/accounts";
import {
  getProfile,
  openSession,
  putDisplayName,
  sendHttp,
} from "./helpers/api";
import {
  connectionFailure,
  lostResponse,
  stubRequest,
} from "./helpers/fetch-stub";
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
  watch,
} from "./helpers/screen";

vi.mock("react-native", async () =>
  (await import("./helpers/native-modules")).reactNativeMock()
);
vi.mock("expo-router", async () =>
  (await import("./helpers/native-modules")).expoRouterMock()
);

const connectionError = "Bağlantı kurulamadı. Yeniden deneyin.";
const saveError = "Görünen ad kaydedilemedi. Yeniden deneyin.";
const englishCopy =
  /\b(display|name|save|sign|log ?out|retry|try|again|loading|error|failed|required|welcome)\b/i;

afterEach(() => {
  unmountScreen();
  vi.unstubAllGlobals();
});

afterAll(closeAccountPool);

const showsWelcome = () => visibleText().includes("Yaklaşan maçlar");
const showsNameStep = () => field("Görünen ad") !== undefined;

async function createNamedAccount(displayName: string): Promise<Account> {
  const account = await createAccount();
  const { token } = await openSession(sendHttp, account);
  const saved = await putDisplayName(sendHttp, token, displayName);
  expect(saved.status, "hesaba görünen ad verilebilmeli").toBe(200);
  return account;
}

async function savedDisplayName(account: Account): Promise<unknown> {
  const { token } = await openSession(sendHttp, account);
  return (await getProfile(sendHttp, token)).body;
}

async function submitSignIn(account: Account): Promise<void> {
  await renderScreen((await import("../src/screens/sign-in-screen")).default);
  await fill("E-posta", account.email);
  await fill("Parola", account.password);
  await press("Giriş");
}

async function expectNameStep(): Promise<void> {
  await waitFor(() =>
    expect(showsNameStep(), `ad adımı yok: ${visibleText()}`).toBe(true)
  );
}

async function expectWelcome(): Promise<void> {
  await waitFor(() => expect(visibleText()).toContain("Yaklaşan maçlar"));
  expect(button("Çıkış")).toBeDefined();
  expect(showsNameStep()).toBe(false);
}

async function openNameStep(): Promise<Account> {
  const account = await createAccount();
  await submitSignIn(account);
  await expectNameStep();
  return account;
}

describe("name step after sign-in", () => {
  it("asks an account without a name for it before the welcome state", async () => {
    const account = await createAccount();
    await submitSignIn(account);
    const sawWelcome = watch(showsWelcome);

    await expectNameStep();

    expect(button("Kaydet")).toBeDefined();
    expect(button("Çıkış")).toBeDefined();
    expect(sawWelcome()).toBe(false);
    expect(visibleText()).not.toMatch(englishCopy);
  });

  it("takes an account with a name straight to the welcome state", async () => {
    const account = await createNamedAccount("Adı Var");
    await submitSignIn(account);
    const sawNameStep = watch(showsNameStep);

    await expectWelcome();

    expect(sawNameStep()).toBe(false);
  });

  it.each(["Kaydet", "Çıkış"])(
    "gives %s a touch target of at least 48 × 48 dp",
    async (label) => {
      await openNameStep();
      const { width, height } = touchTarget(button(label)!);

      expect(width).toBeGreaterThanOrEqual(48);
      expect(height).toBeGreaterThanOrEqual(48);
    }
  );

  it("returns to the sign-in screen with Çıkış", async () => {
    await openNameStep();

    await press("Çıkış");

    await waitFor(() => expect(field("E-posta")).toBeDefined());
    expect(field("Parola")).toBeDefined();
    expect(showsNameStep()).toBe(false);
  });
});

describe("saving the name", () => {
  it("saves the name and shows the welcome state", async () => {
    const account = await openNameStep();

    await fill("Görünen ad", "Ayşe");
    await press("Kaydet");

    await expectWelcome();
    expect(await savedDisplayName(account)).toEqual({ displayName: "Ayşe" });
  });

  it.each([
    ["empty", ""],
    ["whitespace-only", "   "],
  ])("asks for a name when it is %s", async (_case, name) => {
    await openNameStep();

    await fill("Görünen ad", name);
    await press("Kaydet");

    await waitFor(() => expect(visibleText()).toContain("Görünen ad gerekli."));
    expect(showsNameStep()).toBe(true);
    expect(showsWelcome()).toBe(false);
  });

  it("keeps the name after a connection failure and saves it on retry", async () => {
    const account = await openNameStep();
    stubRequest("PUT", "/api/profile/display-name", connectionFailure);
    await fill("Görünen ad", "Mehmet");
    await press("Kaydet");
    await waitFor(() => expect(visibleText()).toContain(connectionError));
    expect(field("Görünen ad")?.value).toBe("Mehmet");

    vi.unstubAllGlobals();
    await press("Kaydet");

    await expectWelcome();
    expect(await savedDisplayName(account)).toEqual({ displayName: "Mehmet" });
  });

  it("continues when the name was saved but the first answer was lost", async () => {
    const account = await openNameStep();
    stubRequest("PUT", "/api/profile/display-name", lostResponse);
    await fill("Görünen ad", "Zeynep");
    await press("Kaydet");
    await waitFor(() => expect(visibleText()).toContain(connectionError));

    vi.unstubAllGlobals();
    await press("Kaydet");

    await expectWelcome();
    expect(await savedDisplayName(account)).toEqual({ displayName: "Zeynep" });
  });

  it.each([
    ["a JSON error", () => Response.json({ error: "x" }, { status: 400 })],
    ["a plain error", () => new Response("Server Error", { status: 500 })],
  ])("shows the save error when the server sends %s", async (_case, reply) => {
    await openNameStep();
    stubRequest("PUT", "/api/profile/display-name", async () => reply());
    await fill("Görünen ad", "Ali");
    await press("Kaydet");

    await waitFor(() => expect(visibleText()).toContain(saveError));
    expect(visibleText()).not.toContain(connectionError);
    expect(visibleText()).not.toMatch(englishCopy);
    expect(showsWelcome()).toBe(false);
  });
});

describe("profile that cannot be loaded after sign-in", () => {
  async function expectProfileError(): Promise<void> {
    await waitFor(() => expect(visibleText()).toContain(connectionError));
    expect(button("Yeniden dene")).toBeDefined();
  }

  it.each([
    ["the connection fails", connectionFailure],
    [
      "the server fails",
      async () => new Response("Server Error", { status: 500 }),
    ],
  ])("offers a retry when %s", async (_case, respond) => {
    const account = await createAccount();
    stubRequest("GET", "/api/profile", respond);
    await submitSignIn(account);
    const sawWelcome = watch(showsWelcome);

    await expectProfileError();

    expect(sawWelcome()).toBe(false);
    expect(visibleText()).not.toMatch(englishCopy);
  });

  it("opens the name step on retry for an account without a name", async () => {
    const account = await createAccount();
    stubRequest("GET", "/api/profile", connectionFailure);
    await submitSignIn(account);
    await expectProfileError();

    vi.unstubAllGlobals();
    await press("Yeniden dene");

    await expectNameStep();
    expect(showsWelcome()).toBe(false);
  });

  it("opens the welcome state on retry for an account with a name", async () => {
    const account = await createNamedAccount("Adı Var");
    stubRequest("GET", "/api/profile", connectionFailure);
    await submitSignIn(account);
    await expectProfileError();

    vi.unstubAllGlobals();
    await press("Yeniden dene");

    await expectWelcome();
  });
});
