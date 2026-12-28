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
const unknownEmail = "yok@vplan.local";
const wrongPassword = "yanlis-parola";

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

function submitControl(): HTMLElement | undefined {
  const buttons = Array.from(
    container?.querySelectorAll("button, [role='button']") ?? []
  ) as HTMLElement[];
  return buttons.find((button) => {
    const label = button.textContent ?? "";
    if (/çıkış/i.test(label)) {
      return false;
    }
    return /giriş|oturum|gönder/i.test(label);
  });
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

function expectStillSignedOut() {
  expectSignInForm();
}

function expectTurkishSignInCopy() {
  const text = visibleText();
  expect(text.length).toBeGreaterThan(0);
  expect(text).not.toMatch(/Hello World/i);
  expect(text).not.toMatch(/\bSign in\b/i);
  expect(text).not.toMatch(/\bPassword\b/);
  expect(text).toMatch(/giriş|e-posta|parola|oturum|şifre/i);
}

function normalizeVisibleText(text: string): string {
  return text
    .replaceAll(trialEmail, "")
    .replaceAll(unknownEmail, "")
    .replaceAll(trialPassword, "")
    .replaceAll(wrongPassword, "")
    .replaceAll("gecersiz-eposta", "")
    .replace(/\s+/g, " ")
    .trim();
}

async function expectRejectedAndStillSignedOut(idleText: string) {
  await waitFor(() => {
    expectStillSignedOut();
    expect(visibleText()).not.toBe(idleText);
  });
}

async function fillAndSubmit(email: string, password: string) {
  expectSignInForm();
  setInputValue(emailField()!, email);
  setInputValue(passwordField()!, password);
  await flush();
  submitControl()!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flush();
}

async function submitEmptyEmail() {
  expectSignInForm();
  setInputValue(emailField()!, "");
  setInputValue(passwordField()!, trialPassword);
  await flush();
  submitControl()!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flush();
}

async function submitEmptyPassword() {
  expectSignInForm();
  setInputValue(emailField()!, trialEmail);
  setInputValue(passwordField()!, "");
  await flush();
  submitControl()!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flush();
}

beforeAll(() => {
  if (existsSync(".env")) {
    process.loadEnvFile(".env");
  }
});

beforeEach(async () => {
  await renderUnsignedInApp();
});

afterEach(() => {
  unmountApp();
  vi.unstubAllGlobals();
});

describe("unsigned-in Turkish sign-in screen", () => {
  it("shows a Turkish sign-in screen to a signed-out user", () => {
    expectTurkishSignInCopy();
    expectSignInForm();
  });

  it("offers an email field, a password field, and a submit action", () => {
    expectSignInForm();
  });

  it("shows Turkish visible text on the sign-in screen", () => {
    expectTurkishSignInCopy();
  });
});

describe("successful trial account sign-in", () => {
  it("counts the user as signed in after a seeded trial email and password are submitted", async () => {
    await fillAndSubmit(trialEmail, trialPassword);
    await waitFor(() => {
      expect(passwordField()).toBeUndefined();
    });
  });

  it("does not leave the user on the sign-in error state after success", async () => {
    await fillAndSubmit(trialEmail, trialPassword);
    await waitFor(() => {
      expect(passwordField()).toBeUndefined();
      expect(submitControl()).toBeUndefined();
    });
  });

  it("does not leave the user signed out after success", async () => {
    await fillAndSubmit(trialEmail, trialPassword);
    await waitFor(() => {
      expect(emailField()).toBeUndefined();
      expect(passwordField()).toBeUndefined();
    });
  });
});

describe("sign-in rejection and retry", () => {
  it("rejects an empty email and keeps the user signed out", async () => {
    await submitEmptyEmail();
    await flush();
    expectStillSignedOut();
  });

  it("rejects an empty password and keeps the user signed out", async () => {
    await submitEmptyPassword();
    await flush();
    expectStillSignedOut();
  });

  it("rejects empty email and password together and keeps the user signed out", async () => {
    await fillAndSubmit("", "");
    await flush();
    expectStillSignedOut();
  });

  it("rejects an invalid email format and keeps the user signed out", async () => {
    await fillAndSubmit("gecersiz-eposta", trialPassword);
    await flush();
    expectStillSignedOut();
  });

  it("shows a generic error for an unregistered email and keeps the user signed out", async () => {
    const idleText = visibleText();
    await fillAndSubmit(unknownEmail, trialPassword);
    await expectRejectedAndStillSignedOut(idleText);
  });

  it("shows a generic error for a wrong password and keeps the user signed out", async () => {
    const idleText = visibleText();
    await fillAndSubmit(trialEmail, wrongPassword);
    await expectRejectedAndStillSignedOut(idleText);
  });

  it("uses the same generic error for a wrong email and a wrong password", async () => {
    const idleText = visibleText();
    await fillAndSubmit(trialEmail, wrongPassword);
    await expectRejectedAndStillSignedOut(idleText);
    const wrongPasswordText = normalizeVisibleText(visibleText());

    unmountApp();
    await renderUnsignedInApp();

    const retryIdleText = visibleText();
    await fillAndSubmit(unknownEmail, trialPassword);
    await expectRejectedAndStillSignedOut(retryIdleText);
    const wrongEmailText = normalizeVisibleText(visibleText());

    expect(wrongEmailText).toBe(wrongPasswordText);
  });

  it("lets the user submit email and password again after a generic error", async () => {
    const idleText = visibleText();
    await fillAndSubmit(trialEmail, wrongPassword);
    await expectRejectedAndStillSignedOut(idleText);

    await fillAndSubmit(trialEmail, trialPassword);
    await waitFor(() => {
      expect(passwordField()).toBeUndefined();
    });
  });

  it("does not lock the account after consecutive failed sign-in attempts", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const idleText = visibleText();
      await fillAndSubmit(trialEmail, wrongPassword);
      await expectRejectedAndStillSignedOut(idleText);
    }

    await fillAndSubmit(trialEmail, trialPassword);
    await waitFor(() => {
      expect(passwordField()).toBeUndefined();
    });
  });
});

describe("sign-in connection failure", () => {
  it("shows a connection error and keeps the user signed out when the server cannot be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Network request failed");
      })
    );

    const idleText = visibleText();
    await fillAndSubmit(trialEmail, trialPassword);
    await expectRejectedAndStillSignedOut(idleText);
    expect(visibleText()).toMatch(/bağlantı|ağ|sunucu|ulaşılam/i);
  });

  it("shows a connection error that is distinct from the generic credential error", async () => {
    const idleText = visibleText();
    await fillAndSubmit(trialEmail, wrongPassword);
    await expectRejectedAndStillSignedOut(idleText);
    const credentialText = normalizeVisibleText(visibleText());

    unmountApp();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Network request failed");
      })
    );
    await renderUnsignedInApp();
    const connectionIdleText = visibleText();
    await fillAndSubmit(trialEmail, trialPassword);
    await expectRejectedAndStillSignedOut(connectionIdleText);
    const connectionText = normalizeVisibleText(visibleText());

    expect(connectionText).not.toBe(credentialText);
    expect(connectionText).toMatch(/bağlantı|ağ|sunucu|ulaşılam/i);
  });
});
