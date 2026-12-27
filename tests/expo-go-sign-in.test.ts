import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import pg from "pg";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { signInWithEmail } from "../src/lib/sign-in";

const trialEmail = "oyuncu1@vplan.local";
const secondTrialEmail = "oyuncu2@vplan.local";
const trialPassword = "Deneme1234";
const unusedEmail = "yeni-kayit-expo@vplan.local";
const unknownEmail = "yok@vplan.local";
const wrongPassword = "yanlis-parola";
const schemeOrigin = "vplan://";
const lanExpoOrigin = "exp://192.168.0.8:8081";
const localWebOrigin = "http://localhost:8081";
const evilOrigin = "https://evil.example";

type JsonObject = Record<string, unknown>;

let apiBaseUrl = "";
let apiProcess: ChildProcess | undefined;

function preserveTestDatabaseUrl(): void {
  const testDatabaseUrl = process.env.DATABASE_URL;
  if (existsSync(".env")) {
    process.loadEnvFile(".env");
  }
  if (testDatabaseUrl) {
    process.env.DATABASE_URL = testDatabaseUrl;
  }
}

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = address && typeof address === "object" ? address.port : 0;
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(port);
      });
    });
    server.on("error", reject);
  });
}

async function httpCall(
  path: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  } = {}
): Promise<Response> {
  const url = new URL(`${apiBaseUrl}${path}`);
  return new Promise((resolve, reject) => {
    const req = httpRequest(
      {
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method: init.method ?? "GET",
        headers: init.headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(chunk as Buffer));
        res.on("end", () => {
          const headers = new Headers();
          for (const [key, value] of Object.entries(res.headers)) {
            if (value === undefined) {
              continue;
            }
            if (Array.isArray(value)) {
              for (const item of value) {
                headers.append(key, item);
              }
            } else {
              headers.set(key, value);
            }
          }
          resolve(
            new Response(Buffer.concat(chunks), {
              status: res.statusCode ?? 0,
              headers,
            })
          );
        });
      }
    );
    req.on("error", reject);
    if (init.body) {
      req.write(init.body);
    }
    req.end();
  });
}

async function waitForServer(baseUrl: string): Promise<void> {
  const started = Date.now();
  let lastError: unknown;
  while (Date.now() - started < 15000) {
    try {
      apiBaseUrl = baseUrl;
      const response = await httpCall("/api/auth/get-session");
      if (response.status > 0) {
        return;
      }
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw lastError ?? new Error("Local auth server did not start");
}

function cookieHeaderFrom(response: Response): string {
  const setCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    return setCookies
      .map((cookie) => cookie.split(";")[0]?.trim() ?? "")
      .join("; ");
  }
  const raw = response.headers.get("set-cookie");
  if (!raw) {
    return "";
  }
  return raw
    .split(/,(?=[^;]+?=)/)
    .map((cookie) => cookie.split(";")[0]?.trim() ?? "")
    .filter(Boolean)
    .join("; ");
}

async function readJson(response: Response): Promise<JsonObject | null> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      return parsed as JsonObject;
    }
    return null;
  } catch {
    return null;
  }
}

function userEmailFrom(body: JsonObject | null): string | undefined {
  if (!body) {
    return undefined;
  }
  const user = body.user;
  if (user && typeof user === "object" && "email" in user) {
    const email = (user as { email?: unknown }).email;
    return typeof email === "string" ? email : undefined;
  }
  return typeof body.email === "string" ? body.email : undefined;
}

function errorCodeFrom(body: JsonObject | null): string | undefined {
  if (!body) {
    return undefined;
  }
  if (typeof body.code === "string") {
    return body.code;
  }
  if (typeof body.error === "string") {
    return body.error;
  }
  return undefined;
}

async function postJson(
  path: string,
  body: JsonObject,
  headers: Record<string, string> = {}
): Promise<Response> {
  return httpCall(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

async function signIn(
  email: string,
  password: string,
  headers: Record<string, string> = {}
): Promise<Response> {
  return postJson("/api/auth/sign-in/email", { email, password }, headers);
}

async function signUp(email: string, password: string): Promise<Response> {
  return postJson("/api/auth/sign-up/email", {
    name: "Yeni Kayit",
    email,
    password,
  });
}

async function checkSession(cookie = ""): Promise<Response> {
  const headers: Record<string, string> = {};
  if (cookie) {
    headers.cookie = cookie;
  }
  return httpCall("/api/auth/get-session", { headers });
}

async function countUsersByEmail(email: string): Promise<number> {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const result = await client.query(
      'SELECT COUNT(*)::int AS count FROM "user" WHERE email = $1',
      [email]
    );
    return result.rows[0]?.count ?? 0;
  } finally {
    await client.end();
  }
}

async function expectOpenedTrialSession(
  response: Response,
  email: string
): Promise<void> {
  const body = await readJson(response.clone());
  const cookie = cookieHeaderFrom(response);

  expect(response.status).toBe(200);
  expect(cookie).not.toBe("");
  expect(userEmailFrom(body)).toBe(email);

  const session = await checkSession(cookie);
  const sessionBody = await readJson(session);
  expect(session.status).toBe(200);
  expect(userEmailFrom(sessionBody)).toBe(email);
}

async function expectNotMissingOrNullOrigin(response: Response): Promise<void> {
  const body = await readJson(response.clone());
  const code = errorCodeFrom(body);
  expect(response.status === 403 && code === "MISSING_OR_NULL_ORIGIN").toBe(
    false
  );
  expect(code).not.toBe("MISSING_OR_NULL_ORIGIN");
}

async function expectSignInRejected(response: Response): Promise<void> {
  expect(response.status).toBeGreaterThanOrEqual(400);
  const cookie = cookieHeaderFrom(response);
  const session = await checkSession(cookie);
  expect(session.status).toBeGreaterThanOrEqual(400);
}

function expectTurkishMessage(message: string): void {
  expect(message.length).toBeGreaterThan(0);
  expect(message).toMatch(
    /[çğıöşüÇĞİÖŞÜ]|giriş|e-posta|parola|bağlantı|oturum/i
  );
  expect(message).not.toMatch(/\b(invalid|password|email|failed|error)\b/i);
}

beforeAll(async () => {
  preserveTestDatabaseUrl();
  const port = await freePort();
  apiBaseUrl = `http://127.0.0.1:${port}`;
  apiProcess = spawn("pnpm", ["exec", "tsx", "server/index.ts"], {
    cwd: process.cwd(),
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      PORT: String(port),
      DATABASE_URL: process.env.DATABASE_URL,
      BETTER_AUTH_URL: apiBaseUrl,
      NODE_ENV: "development",
    },
    stdio: "pipe",
  });
  await waitForServer(apiBaseUrl);
}, 20000);

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(() => {
  apiProcess?.kill("SIGTERM");
});

describe("seeded trial account Expo Go sign-in", () => {
  it("opens a session for oyuncu1 with the seeded trial password", async () => {
    const response = await signIn(trialEmail, trialPassword);
    await expectOpenedTrialSession(response, trialEmail);
  });

  it("opens a session for oyuncu2 with the same seeded trial password", async () => {
    const response = await signIn(secondTrialEmail, trialPassword);
    await expectOpenedTrialSession(response, secondTrialEmail);
  });

  it("opens a session when a valid trial sign-in has no Origin header", async () => {
    const response = await signIn(trialEmail, trialPassword);
    await expectOpenedTrialSession(response, trialEmail);
  });

  it("opens a session when Origin is vplan://", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: schemeOrigin,
    });
    await expectOpenedTrialSession(response, trialEmail);
  });

  it("opens a session when Origin is the LAN Expo origin", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: lanExpoOrigin,
    });
    await expectOpenedTrialSession(response, trialEmail);
  });

  it("opens a session when Origin is null and expo-origin is vplan://", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: "null",
      "expo-origin": schemeOrigin,
    });
    await expectNotMissingOrNullOrigin(response);
    await expectOpenedTrialSession(response, trialEmail);
  });

  it("opens a session when Origin is null and expo-origin is the LAN Expo origin", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: "null",
      "expo-origin": lanExpoOrigin,
    });
    await expectNotMissingOrNullOrigin(response);
    await expectOpenedTrialSession(response, trialEmail);
  });

  it("does not reject a valid Expo-style trial sign-in with 403 MISSING_OR_NULL_ORIGIN", async () => {
    const schemeResponse = await signIn(trialEmail, trialPassword, {
      origin: "null",
      "expo-origin": schemeOrigin,
    });
    const lanResponse = await signIn(trialEmail, trialPassword, {
      origin: "null",
      "expo-origin": lanExpoOrigin,
    });

    await expectNotMissingOrNullOrigin(schemeResponse);
    await expectNotMissingOrNullOrigin(lanResponse);
    expect(schemeResponse.status).not.toBe(403);
    expect(lanResponse.status).not.toBe(403);
  });

  it("keeps local web sign-in working for the same trial account", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: localWebOrigin,
    });
    await expectOpenedTrialSession(response, trialEmail);
  });
});

describe("Expo-style origin rejection", () => {
  it("does not open a session for Origin null without a trusted expo-origin", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: "null",
    });
    await expectSignInRejected(response);
  });

  it("does not open a session for Origin null with an untrusted expo-origin", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: "null",
      "expo-origin": evilOrigin,
    });
    await expectSignInRejected(response);
  });

  it("does not open a session for Origin https://evil.example", async () => {
    const response = await signIn(trialEmail, trialPassword, {
      origin: evilOrigin,
    });
    await expectSignInRejected(response);
  });

  it("does not open a session for a wrong password with Origin null and trusted expo-origin", async () => {
    const response = await signIn(trialEmail, wrongPassword, {
      origin: "null",
      "expo-origin": schemeOrigin,
    });
    await expectSignInRejected(response);
  });

  it("does not open a session for an unknown email with Origin null and trusted expo-origin", async () => {
    const response = await signIn(unknownEmail, trialPassword, {
      origin: "null",
      "expo-origin": schemeOrigin,
    });
    await expectSignInRejected(response);
  });
});

describe("trial account sign-in errors", () => {
  it("rejects a registered email with a wrong password and opens no session", async () => {
    const response = await signIn(trialEmail, wrongPassword);
    await expectSignInRejected(response);
  });

  it("rejects an unregistered email and opens no session", async () => {
    const response = await signIn(unknownEmail, trialPassword);
    await expectSignInRejected(response);
  });

  it("uses the same failure kind for a wrong email and a wrong password", async () => {
    const wrongPasswordResponse = await signIn(trialEmail, wrongPassword);
    const wrongEmailResponse = await signIn(unknownEmail, trialPassword);

    expect(wrongPasswordResponse.status).toBeGreaterThanOrEqual(400);
    expect(wrongEmailResponse.status).toBe(wrongPasswordResponse.status);
  });

  it("rejects an empty email and opens no session", async () => {
    const response = await signIn("", trialPassword);
    await expectSignInRejected(response);
  });

  it("rejects an empty password and opens no session", async () => {
    const response = await signIn(trialEmail, "");
    await expectSignInRejected(response);
  });

  it("rejects empty email and password together and opens no session", async () => {
    const response = await signIn("", "");
    await expectSignInRejected(response);
  });

  it("still allows the same trial account to sign in after a failed attempt", async () => {
    const failed = await signIn(trialEmail, wrongPassword);
    expect(failed.status).toBeGreaterThanOrEqual(400);

    const retry = await signIn(trialEmail, trialPassword);
    await expectOpenedTrialSession(retry, trialEmail);
  });

  it("does not lock the trial account after consecutive failed sign-in attempts", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const failed = await signIn(trialEmail, wrongPassword);
      expect(failed.status).toBeGreaterThanOrEqual(400);
    }

    const retry = await signIn(trialEmail, trialPassword);
    await expectOpenedTrialSession(retry, trialEmail);
  });

  it("rejects a public sign-up request and opens no session", async () => {
    const before = await countUsersByEmail(unusedEmail);
    const response = await signUp(unusedEmail, trialPassword);
    const after = await countUsersByEmail(unusedEmail);
    const cookie = cookieHeaderFrom(response);
    const session = await checkSession(cookie);

    expect(before).toBe(0);
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(after).toBe(0);
    expect(session.status).toBeGreaterThanOrEqual(400);
  });
});

describe("sign-in helper", () => {
  it("returns success for the seeded trial account", async () => {
    const result = await signInWithEmail(trialEmail, trialPassword);
    expect(result).toEqual({ ok: true });
  });

  it("returns a generic Turkish credential error for a wrong password", async () => {
    const result = await signInWithEmail(trialEmail, wrongPassword);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expectTurkishMessage(result.message);
  });

  it("returns a generic Turkish credential error for an unknown email", async () => {
    const result = await signInWithEmail(unknownEmail, trialPassword);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expectTurkishMessage(result.message);
  });

  it("returns the same credential error kind for a wrong email and a wrong password", async () => {
    const wrongPasswordResult = await signInWithEmail(
      trialEmail,
      wrongPassword
    );
    const wrongEmailResult = await signInWithEmail(unknownEmail, trialPassword);

    expect(wrongPasswordResult.ok).toBe(false);
    expect(wrongEmailResult.ok).toBe(false);
    if (wrongPasswordResult.ok || wrongEmailResult.ok) {
      return;
    }
    expect(wrongEmailResult.message).toBe(wrongPasswordResult.message);
  });

  it("rejects an empty email without reporting success", async () => {
    const result = await signInWithEmail("", trialPassword);
    expect(result.ok).toBe(false);
  });

  it("rejects an empty password without reporting success", async () => {
    const result = await signInWithEmail(trialEmail, "");
    expect(result.ok).toBe(false);
  });

  it("rejects empty email and password together without reporting success", async () => {
    const result = await signInWithEmail("", "");
    expect(result.ok).toBe(false);
  });

  it("still succeeds for the same trial account after a failed helper attempt", async () => {
    const failed = await signInWithEmail(trialEmail, wrongPassword);
    expect(failed.ok).toBe(false);

    const retry = await signInWithEmail(trialEmail, trialPassword);
    expect(retry).toEqual({ ok: true });
  });

  it("does not lock the trial account after consecutive failed helper attempts", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const failed = await signInWithEmail(trialEmail, wrongPassword);
      expect(failed.ok).toBe(false);
    }

    const retry = await signInWithEmail(trialEmail, trialPassword);
    expect(retry).toEqual({ ok: true });
  });

  it("returns a Turkish connection error when the server cannot be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Network request failed");
      })
    );

    const result = await signInWithEmail(trialEmail, trialPassword);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expectTurkishMessage(result.message);
    expect(result.message).toMatch(/bağlantı|ağ|sunucu|ulaşılam/i);
  });

  it("returns a connection error that is distinct from the generic credential error", async () => {
    const credential = await signInWithEmail(trialEmail, wrongPassword);
    expect(credential.ok).toBe(false);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Network request failed");
      })
    );
    const connection = await signInWithEmail(trialEmail, trialPassword);
    expect(connection.ok).toBe(false);
    if (credential.ok || connection.ok) {
      return;
    }

    expect(connection.message).not.toBe(credential.message);
    expect(connection.message).toMatch(/bağlantı|ağ|sunucu|ulaşılam/i);
    expectTurkishMessage(credential.message);
    expectTurkishMessage(connection.message);
  });
});
