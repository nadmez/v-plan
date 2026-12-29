/**
 * @vitest-environment jsdom
 */
import { existsSync } from "node:fs";
import Module from "node:module";
import { createRequire } from "node:module";
import {
  createElement,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const trialEmail = "oyuncu1@vplan.local";
const trialPassword = "Deneme1234";
const minTouchTargetDp = 48;

const nav = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  return {
    path: "/",
    listeners,
    reset() {
      this.path = "/";
    },
    go(href: string) {
      const next = href.startsWith("/") ? href : `/${href}`;
      this.path = next.split("?")[0] ?? next;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
});

vi.mock("react-native", async () => {
  return await import("react-native-web");
});

vi.mock("expo-router", async () => {
  const React = await import("react");

  function usePath() {
    const [, setTick] = React.useState(0);
    React.useEffect(
      () => nav.subscribe(() => setTick((value) => value + 1)),
      []
    );
    return nav.path;
  }

  function Redirect({ href }: { href: string }) {
    React.useEffect(() => {
      nav.go(String(href));
    }, [href]);
    return null;
  }

  function Slot() {
    const path = usePath();
    const Screen = routeComponent(path);
    return Screen ? React.createElement(Screen) : null;
  }

  function Stack({ children }: { children?: ReactNode }) {
    const path = usePath();
    const Screen = routeComponent(path);
    if (Screen) {
      return React.createElement(Screen);
    }
    return React.createElement(React.Fragment, null, children);
  }
  Stack.Screen = function StackScreen() {
    return null;
  };

  const router = {
    push: (href: string) => nav.go(String(href)),
    replace: (href: string) => nav.go(String(href)),
    back: () => nav.go("/"),
    navigate: (href: string) => nav.go(String(href)),
    setParams: () => {},
  };

  return {
    Redirect,
    Slot,
    Stack,
    Link: ({ href, children }: { href: string; children?: ReactNode }) =>
      React.createElement(
        "a",
        {
          href,
          onClick: (event: { preventDefault: () => void }) => {
            event.preventDefault();
            nav.go(String(href));
          },
        },
        children
      ),
    router,
    useRouter: () => router,
    usePathname: () => nav.path,
    useLocalSearchParams: () => ({}),
    useGlobalSearchParams: () => ({}),
    useSegments: () => nav.path.split("/").filter(Boolean),
    useFocusEffect: (effect: () => void) => {
      React.useEffect(effect, [effect]);
    },
    SplashScreen: {
      preventAutoHideAsync: async () => {},
      hideAsync: async () => {},
    },
  };
});

vi.mock("expo-secure-store", () => ({
  getItemAsync: async () => null,
  setItemAsync: async () => {},
  deleteItemAsync: async () => {},
  getItem: () => null,
  setItem: () => {},
  deleteItem: () => {},
}));

vi.mock("expo-constants", () => ({
  default: { expoConfig: { extra: {} } },
  expoConfig: { extra: {} },
}));

type ScreenModule = { default: ComponentType };
type ModuleWithLoader = typeof Module & {
  _load: (
    this: typeof Module,
    request: string,
    parent: NodeModule | null | undefined,
    isMain?: boolean
  ) => unknown;
};

const require = createRequire(import.meta.url);
const rnWeb = require("react-native-web");
const originalLoad = (Module as ModuleWithLoader)._load;
(Module as ModuleWithLoader)._load = function patchedLoad(
  request,
  parent,
  isMain
) {
  if (request === "react-native") {
    return rnWeb;
  }
  if (typeof request === "string" && request.startsWith("react-native/")) {
    try {
      return originalLoad.call(this, request, parent, isMain);
    } catch {
      const stub = () => rnWeb.View;
      return Object.assign(stub, { default: stub });
    }
  }
  return originalLoad.call(this, request, parent, isMain);
};

let root: Root | null = null;
let container: HTMLDivElement | null = null;
let indexScreen: ScreenModule | null = null;
let signInScreen: ScreenModule | null = null;
let layoutScreen: ScreenModule | null = null;
let interceptSignOutRequests = false;

function routeComponent(path: string): ComponentType | null {
  if (path === "/sign-in" || path.endsWith("/sign-in")) {
    return signInScreen?.default ?? null;
  }
  return indexScreen?.default ?? null;
}

async function loadOptional(path: string): Promise<ScreenModule | null> {
  try {
    return (await import(path)) as ScreenModule;
  } catch {
    return null;
  }
}

function visibleText(): string {
  return (container?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function queryInputs(): HTMLInputElement[] {
  return Array.from(container?.querySelectorAll("input") ?? []);
}

function emailField(): HTMLInputElement | undefined {
  const inputs = queryInputs();
  return (
    inputs.find((input) => input.type === "email") ??
    inputs.find((input) => input.type !== "password" && input.type !== "hidden")
  );
}

function passwordField(): HTMLInputElement | undefined {
  return queryInputs().find((input) => input.type === "password");
}

function queryControls(): HTMLElement[] {
  return Array.from(
    container?.querySelectorAll("button, [role='button']") ?? []
  ) as HTMLElement[];
}

function submitControl(): HTMLElement | undefined {
  const named = queryControls().find((button) =>
    /giriş|oturum|gönder/i.test(button.textContent ?? "")
  );
  return named ?? queryControls()[0];
}

function signOutControl(): HTMLElement | undefined {
  return queryControls().find((button) =>
    /çıkış/i.test(button.textContent ?? "")
  );
}

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 30));
}

async function waitFor(assertion: () => void, timeoutMs = 4000) {
  const started = Date.now();
  let lastError: unknown;
  while (Date.now() - started < timeoutMs) {
    try {
      assertion();
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  throw lastError;
}

function AppRoot() {
  const [, setTick] = useState(0);
  useEffect(() => nav.subscribe(() => setTick((value) => value + 1)), []);
  if (layoutScreen?.default) {
    return createElement(layoutScreen.default);
  }
  if (indexScreen?.default) {
    return createElement(indexScreen.default);
  }
  if (signInScreen?.default) {
    return createElement(signInScreen.default);
  }
  return createElement("div", null, "");
}

async function renderUnsignedInApp() {
  nav.reset();
  indexScreen = await loadOptional("../src/app/index");
  signInScreen = await loadOptional("../src/app/sign-in");
  layoutScreen = await loadOptional("../src/app/_layout");

  if (!indexScreen && !signInScreen && !layoutScreen) {
    throw new Error("Unsigned-in app screens are missing");
  }

  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  root.render(createElement(AppRoot));
  await flush();
  await flush();
}

function unmountApp() {
  root?.unmount();
  root = null;
  container?.remove();
  container = null;
}

function expectSignInForm() {
  expect(emailField(), "e-posta alanı görünür olmalı").toBeTruthy();
  expect(passwordField(), "parola alanı görünür olmalı").toBeTruthy();
  expect(submitControl(), "gönderme eylemi görünür olmalı").toBeTruthy();
}

function expectTurkishSignInCopy() {
  const text = visibleText();
  expect(text.length).toBeGreaterThan(0);
  expect(text).not.toMatch(/Hello World/i);
  expect(text).not.toMatch(/\bSign in\b/i);
  expect(text).not.toMatch(/\bPassword\b/);
  expect(text).toMatch(/giriş|e-posta|parola|oturum|şifre/i);
}

function expectSignedOutSignInScreen() {
  expectSignInForm();
  expectTurkishSignInCopy();
  expect(visibleText()).not.toMatch(/Yaklaşan maçlar/);
  expect(
    signOutControl(),
    "çıkış yapmış ekranda Çıkış olmamalı"
  ).toBeUndefined();
  expect(visibleText()).not.toMatch(/Çıkış/);
}

function expectSignedInWelcome() {
  expect(visibleText()).toMatch(/Yaklaşan maçlar/);
  expect(passwordField()).toBeUndefined();
  expect(emailField()).toBeUndefined();
}

function expectTurkishWelcomeCopy() {
  const text = visibleText();
  expect(text.length).toBeGreaterThan(0);
  expect(text).toMatch(/Yaklaşan maçlar/);
  expect(text).not.toMatch(/Hello World/i);
  expect(text).not.toMatch(/\bSign out\b/i);
  expect(text).not.toMatch(/\bLog out\b/i);
  expect(text).not.toMatch(/\bWelcome\b/i);
  expect(text).toMatch(/[A-Za-zÇĞİÖŞÜçğıöşü]/);
}

function cssPixelValue(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function measuredTouchTarget(control: HTMLElement): {
  width: number;
  height: number;
} {
  const nodes = [control, ...Array.from(control.querySelectorAll("*"))].filter(
    (node): node is HTMLElement => node instanceof HTMLElement
  );

  let width = 0;
  let height = 0;
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    const style = window.getComputedStyle(node);
    const horizontalInset =
      cssPixelValue(style.paddingLeft) +
      cssPixelValue(style.paddingRight) +
      cssPixelValue(style.marginLeft) +
      cssPixelValue(style.marginRight);
    width = Math.max(
      width,
      rect.width,
      node.offsetWidth,
      cssPixelValue(style.minWidth),
      cssPixelValue(style.width),
      cssPixelValue(node.style.minWidth),
      cssPixelValue(node.style.width),
      horizontalInset
    );
    height = Math.max(
      height,
      rect.height,
      node.offsetHeight,
      cssPixelValue(style.minHeight),
      cssPixelValue(style.height),
      cssPixelValue(node.style.minHeight),
      cssPixelValue(node.style.height)
    );
  }

  return { width, height };
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.href;
  }
  return input.url;
}

function isSignInRequest(input: RequestInfo | URL): boolean {
  return /sign-in/i.test(requestUrl(input));
}

function stubFailedSignOutRequests(
  mode: "connection" | "server",
  status = 500
) {
  const originalFetch = globalThis.fetch.bind(globalThis);
  interceptSignOutRequests = false;
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      if (interceptSignOutRequests && !isSignInRequest(input)) {
        if (mode === "connection") {
          throw new TypeError("Network request failed");
        }
        return new Response(JSON.stringify({ error: "sign-out failed" }), {
          status,
          headers: { "content-type": "application/json" },
        });
      }
      return originalFetch(input, init);
    }
  );
}

async function fillAndSubmit(email: string, password: string) {
  expectSignInForm();
  setInputValue(emailField()!, email);
  setInputValue(passwordField()!, password);
  await flush();
  submitControl()!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flush();
}

async function signInWithTrialAccount() {
  await fillAndSubmit(trialEmail, trialPassword);
  await waitFor(() => {
    expectSignedInWelcome();
  });
}

async function pressSignOut() {
  const control = signOutControl();
  expect(
    control,
    "karşılama ekranında görünür Çıkış eylemi olmalı"
  ).toBeTruthy();
  interceptSignOutRequests = true;
  control!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flush();
}

async function expectSignedOutAfterSignOut() {
  await waitFor(() => {
    expectSignedOutSignInScreen();
  });
}

async function signInAgainWithTrialAccount() {
  interceptSignOutRequests = false;
  vi.unstubAllGlobals();
  await fillAndSubmit(trialEmail, trialPassword);
  await waitFor(() => {
    expectSignedInWelcome();
  });
}

beforeAll(() => {
  if (existsSync(".env")) {
    process.loadEnvFile(".env");
  }
});

beforeEach(async () => {
  interceptSignOutRequests = false;
  await renderUnsignedInApp();
});

afterEach(() => {
  interceptSignOutRequests = false;
  unmountApp();
  vi.unstubAllGlobals();
});

describe("unsigned-in screen has no sign-out action", () => {
  it("does not offer Çıkış on the signed-out sign-in screen", () => {
    expectSignInForm();
    expect(signOutControl()).toBeUndefined();
    expect(visibleText()).not.toMatch(/Çıkış/);
  });
});

describe("signed-in welcome screen sign-out action", () => {
  it("offers a visible Çıkış action after a successful trial sign-in", async () => {
    await signInWithTrialAccount();
    expect(
      signOutControl(),
      "karşılama ekranında görünür Çıkış eylemi olmalı"
    ).toBeTruthy();
    expect(visibleText()).toMatch(/Çıkış/);
  });

  it("shows Turkish visible text on the signed-in welcome screen", async () => {
    await signInWithTrialAccount();
    expectTurkishWelcomeCopy();
  });

  it("gives the Çıkış action a touch target of at least 48 × 48 dp", async () => {
    await signInWithTrialAccount();
    const control = signOutControl();
    expect(
      control,
      "karşılama ekranında görünür Çıkış eylemi olmalı"
    ).toBeTruthy();
    const size = measuredTouchTarget(control!);
    expect(
      size.width,
      "Çıkış dokunma hedefi en az 48 dp geniş olmalı"
    ).toBeGreaterThanOrEqual(minTouchTargetDp);
    expect(
      size.height,
      "Çıkış dokunma hedefi en az 48 dp yüksek olmalı"
    ).toBeGreaterThanOrEqual(minTouchTargetDp);
  });
});

describe("successful sign-out from the welcome screen", () => {
  it("counts the user as signed out after Çıkış is used", async () => {
    await signInWithTrialAccount();
    await pressSignOut();
    await expectSignedOutAfterSignOut();
  });

  it("shows the sign-in screen after a successful sign-out", async () => {
    await signInWithTrialAccount();
    await pressSignOut();
    await waitFor(() => {
      expectSignInForm();
    });
  });

  it("does not keep showing Yaklaşan maçlar after a successful sign-out", async () => {
    await signInWithTrialAccount();
    await pressSignOut();
    await waitFor(() => {
      expect(visibleText()).not.toMatch(/Yaklaşan maçlar/);
    });
  });

  it("does not leave the user signed in after a successful sign-out", async () => {
    await signInWithTrialAccount();
    await pressSignOut();
    await waitFor(() => {
      expect(emailField()).toBeTruthy();
      expect(passwordField()).toBeTruthy();
      expect(visibleText()).not.toMatch(/Yaklaşan maçlar/);
    });
  });

  it("offers email, password, and a submit action on the sign-in screen after sign-out", async () => {
    await signInWithTrialAccount();
    await pressSignOut();
    await waitFor(() => {
      expectSignInForm();
    });
  });

  it("shows a Turkish sign-in screen after the user signs out", async () => {
    await signInWithTrialAccount();
    await pressSignOut();
    await waitFor(() => {
      expectTurkishSignInCopy();
      expectSignInForm();
    });
  });

  it("lets the same trial account sign in again after a successful sign-out", async () => {
    await signInWithTrialAccount();
    await pressSignOut();
    await expectSignedOutAfterSignOut();
    await signInAgainWithTrialAccount();
  });
});

describe("sign-out connection failure", () => {
  it("counts the user as signed out when the sign-out connection cannot be made", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("connection");
    await pressSignOut();
    await expectSignedOutAfterSignOut();
  });

  it("shows the sign-in screen when the sign-out connection cannot be made", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("connection");
    await pressSignOut();
    await waitFor(() => {
      expectSignInForm();
    });
  });

  it("does not keep showing Yaklaşan maçlar when the sign-out connection cannot be made", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("connection");
    await pressSignOut();
    await waitFor(() => {
      expect(visibleText()).not.toMatch(/Yaklaşan maçlar/);
    });
  });

  it("lets the same trial account sign in again after a connection failure during sign-out", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("connection");
    await pressSignOut();
    await expectSignedOutAfterSignOut();
    await signInAgainWithTrialAccount();
  });
});

describe("sign-out server failure", () => {
  it("counts the user as signed out when the server rejects the sign-out request", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("server", 401);
    await pressSignOut();
    await expectSignedOutAfterSignOut();
  });

  it("shows the sign-in screen when the server rejects the sign-out request", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("server", 401);
    await pressSignOut();
    await waitFor(() => {
      expectSignInForm();
    });
  });

  it("does not keep showing Yaklaşan maçlar when the server rejects the sign-out request", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("server", 401);
    await pressSignOut();
    await waitFor(() => {
      expect(visibleText()).not.toMatch(/Yaklaşan maçlar/);
    });
  });

  it("counts the user as signed out when the sign-out request fails", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("server", 500);
    await pressSignOut();
    await expectSignedOutAfterSignOut();
  });

  it("shows the sign-in screen when the sign-out request fails", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("server", 500);
    await pressSignOut();
    await waitFor(() => {
      expectSignInForm();
    });
  });

  it("does not keep showing Yaklaşan maçlar when the sign-out request fails", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("server", 500);
    await pressSignOut();
    await waitFor(() => {
      expect(visibleText()).not.toMatch(/Yaklaşan maçlar/);
    });
  });

  it("lets the same trial account sign in again after a failed sign-out request", async () => {
    await signInWithTrialAccount();
    stubFailedSignOutRequests("server", 500);
    await pressSignOut();
    await expectSignedOutAfterSignOut();
    await signInAgainWithTrialAccount();
  });
});
