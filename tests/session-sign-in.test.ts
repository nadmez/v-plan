import { existsSync } from "node:fs";
import pg from "pg";
import { beforeAll, describe, expect, it } from "vitest";

const trialEmail = "oyuncu1@vplan.local";
const trialPassword = "Deneme1234";
const unusedEmail = "yeni-kayit@vplan.local";
const unknownEmail = "yok@vplan.local";

type JsonObject = Record<string, unknown>;

function preserveTestDatabaseUrl(): void {
  const testDatabaseUrl = process.env.DATABASE_URL;
  if (existsSync(".env")) {
    process.loadEnvFile(".env");
  }
  if (testDatabaseUrl) {
    process.env.DATABASE_URL = testDatabaseUrl;
  }
}

async function loadApp() {
  const loaded = await import("../server/app");
  return loaded.app;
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

async function postJson(
  app: { request: (path: string, init?: RequestInit) => Promise<Response> },
  path: string,
  body: JsonObject,
  cookie = ""
): Promise<Response> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  if (cookie) {
    headers.cookie = cookie;
  }
  return app.request(path, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

async function signIn(
  app: { request: (path: string, init?: RequestInit) => Promise<Response> },
  email: string,
  password: string
): Promise<Response> {
  return postJson(app, "/api/auth/sign-in/email", { email, password });
}

async function signUp(
  app: { request: (path: string, init?: RequestInit) => Promise<Response> },
  email: string,
  password: string
): Promise<Response> {
  return postJson(app, "/api/auth/sign-up/email", {
    name: "Yeni Kayit",
    email,
    password,
  });
}

async function checkSession(
  app: { request: (path: string, init?: RequestInit) => Promise<Response> },
  cookie = ""
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (cookie) {
    headers.cookie = cookie;
  }
  return app.request("/api/auth/get-session", { headers });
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

async function expectSignInRejected(response: Response): Promise<void> {
  expect(response.status).toBeGreaterThanOrEqual(400);
  const cookie = cookieHeaderFrom(response);
  const app = await loadApp();
  const session = await checkSession(app, cookie);
  expect(session.status).toBeGreaterThanOrEqual(400);
}

beforeAll(() => {
  preserveTestDatabaseUrl();
});

describe("seeded trial account session", () => {
  it("opens a session for a seeded trial account with the correct email and password", async () => {
    const app = await loadApp();
    const response = await signIn(app, trialEmail, trialPassword);

    expect(response.status).toBe(200);
    expect(cookieHeaderFrom(response)).not.toBe("");
  });

  it("shows that the opened session belongs to that trial account", async () => {
    const app = await loadApp();
    const response = await signIn(app, trialEmail, trialPassword);
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(userEmailFrom(body)).toBe(trialEmail);
  });

  it("accepts a protected session check when a valid session is present", async () => {
    const app = await loadApp();
    const signInResponse = await signIn(app, trialEmail, trialPassword);
    const cookie = cookieHeaderFrom(signInResponse);

    expect(signInResponse.status).toBe(200);
    expect(cookie).not.toBe("");

    const session = await checkSession(app, cookie);
    expect(session.status).toBe(200);
  });

  it("identifies the signed-in trial account on a protected session check", async () => {
    const app = await loadApp();
    const signInResponse = await signIn(app, trialEmail, trialPassword);
    const cookie = cookieHeaderFrom(signInResponse);
    const session = await checkSession(app, cookie);
    const body = await readJson(session);

    expect(session.status).toBe(200);
    expect(userEmailFrom(body)).toBe(trialEmail);
  });

  it("rejects a protected session check when no session is present", async () => {
    const app = await loadApp();
    const session = await checkSession(app);

    expect(session.status).toBeGreaterThanOrEqual(400);
  });

  it("rejects a public sign-up request", async () => {
    const app = await loadApp();
    const response = await signUp(app, unusedEmail, trialPassword);

    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it("does not create a new account from a public sign-up request", async () => {
    const app = await loadApp();
    const before = await countUsersByEmail(unusedEmail);
    await signUp(app, unusedEmail, trialPassword);
    const after = await countUsersByEmail(unusedEmail);

    expect(before).toBe(0);
    expect(after).toBe(0);
  });

  it("does not open a session from a public sign-up request", async () => {
    const app = await loadApp();
    const response = await signUp(app, unusedEmail, trialPassword);
    const cookie = cookieHeaderFrom(response);
    const session = await checkSession(app, cookie);

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(session.status).toBeGreaterThanOrEqual(400);
  });
});

describe("trial account session errors", () => {
  it("rejects a registered email with a wrong password and opens no session", async () => {
    const app = await loadApp();
    const response = await signIn(app, trialEmail, "yanlis-parola");
    await expectSignInRejected(response);
  });

  it("rejects an unregistered email and opens no session", async () => {
    const app = await loadApp();
    const response = await signIn(app, unknownEmail, trialPassword);
    await expectSignInRejected(response);
  });

  it("rejects a wrong email with a wrong password and opens no session", async () => {
    const app = await loadApp();
    const response = await signIn(app, unknownEmail, "yanlis-parola");
    await expectSignInRejected(response);
  });

  it("uses the same failure kind for a wrong email and a wrong password", async () => {
    const app = await loadApp();
    const wrongPassword = await signIn(app, trialEmail, "yanlis-parola");
    const wrongEmail = await signIn(app, unknownEmail, trialPassword);

    expect(wrongPassword.status).toBeGreaterThanOrEqual(400);
    expect(wrongEmail.status).toBe(wrongPassword.status);
  });

  it("rejects an empty email and opens no session", async () => {
    const app = await loadApp();
    const response = await signIn(app, "", trialPassword);
    await expectSignInRejected(response);
  });

  it("rejects an empty password and opens no session", async () => {
    const app = await loadApp();
    const response = await signIn(app, trialEmail, "");
    await expectSignInRejected(response);
  });

  it("rejects empty email and password together and opens no session", async () => {
    const app = await loadApp();
    const response = await signIn(app, "", "");
    await expectSignInRejected(response);
  });

  it("does not create a session from a failed sign-in attempt", async () => {
    const app = await loadApp();
    const failed = await signIn(app, trialEmail, "yanlis-parola");
    const cookie = cookieHeaderFrom(failed);
    const session = await checkSession(app, cookie);

    expect(failed.status).toBeGreaterThanOrEqual(400);
    expect(session.status).toBeGreaterThanOrEqual(400);
  });

  it("still allows the same trial account to sign in after a failed attempt", async () => {
    const app = await loadApp();
    const failed = await signIn(app, trialEmail, "yanlis-parola");
    expect(failed.status).toBeGreaterThanOrEqual(400);

    const retry = await signIn(app, trialEmail, trialPassword);
    const body = await readJson(retry);

    expect(retry.status).toBe(200);
    expect(userEmailFrom(body)).toBe(trialEmail);
  });

  it("does not lock the trial account after consecutive failed sign-in attempts", async () => {
    const app = await loadApp();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const failed = await signIn(app, trialEmail, "yanlis-parola");
      expect(failed.status).toBeGreaterThanOrEqual(400);
    }

    const retry = await signIn(app, trialEmail, trialPassword);
    const body = await readJson(retry);

    expect(retry.status).toBe(200);
    expect(userEmailFrom(body)).toBe(trialEmail);
  });

  it("rejects a protected session check that carries an invalid or corrupted session", async () => {
    const app = await loadApp();
    const session = await checkSession(
      app,
      "better-auth.session_token=bozuk-oturum-bilgisi"
    );

    expect(session.status).toBeGreaterThanOrEqual(400);
  });

  it("rejects public sign-up even when the email has never been used", async () => {
    const app = await loadApp();
    const freshEmail = "hic-kullanilmamis@vplan.local";
    const before = await countUsersByEmail(freshEmail);
    const response = await signUp(app, freshEmail, trialPassword);
    const after = await countUsersByEmail(freshEmail);

    expect(before).toBe(0);
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(after).toBe(0);
  });
});
