import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { closeAccountPool, createAccount } from "./helpers/accounts";
import {
  getProfile,
  openSession,
  putDisplayName,
  requestJson,
  type Send,
  type Session,
} from "./helpers/api";

let send: Send;

beforeAll(async () => {
  const { app } = await import("../server/app");
  send = (path, init) => app.request(path, init);
});

afterAll(async () => {
  const { authPool } = await import("../lib/auth");
  await Promise.all([closeAccountPool(), authPool.end()]);
});

async function newSession(): Promise<Session> {
  return openSession(send, await createAccount());
}

describe("GET /api/profile", () => {
  it("returns null for a new account instead of its Better Auth name", async () => {
    const { token } = await newSession();

    expect(await getProfile(send, token)).toEqual({
      status: 200,
      body: { displayName: null },
    });
  });
});

describe("PUT /api/profile/display-name", () => {
  it("saves the trimmed name and returns it from both endpoints", async () => {
    const { token } = await newSession();
    const saved = { status: 200, body: { displayName: "Ayşe Yılmaz" } };

    expect(await putDisplayName(send, token, "  Ayşe Yılmaz \n")).toEqual(
      saved
    );
    expect(await getProfile(send, token)).toEqual(saved);
  });

  it("lets two accounts use the same name", async () => {
    const first = await newSession();
    const second = await newSession();
    const saved = { status: 200, body: { displayName: "Aynı Ad" } };

    expect(await putDisplayName(send, first.token, "Aynı Ad")).toEqual(saved);
    expect(await putDisplayName(send, second.token, "Aynı Ad")).toEqual(saved);
    expect(await getProfile(send, first.token)).toEqual(saved);
    expect(await getProfile(send, second.token)).toEqual(saved);
  });

  it.each([
    ["missing", {}],
    ["a number", { displayName: 42 }],
    ["null", { displayName: null }],
    ["empty", { displayName: "" }],
    ["only whitespace", { displayName: " \t\n " }],
  ])("rejects a name that is %s and saves nothing", async (_case, body) => {
    const { token } = await newSession();

    const rejected = await requestJson(send, "/api/profile/display-name", {
      method: "PUT",
      headers: { authorization: `Bearer ${token}` },
      body,
    });

    expect(rejected).toEqual({
      status: 400,
      body: { error: "display_name_required" },
    });
    expect(await getProfile(send, token)).toEqual({
      status: 200,
      body: { displayName: null },
    });
  });

  it("rejects a second name and keeps the first one", async () => {
    const { token } = await newSession();
    await putDisplayName(send, token, "İlk Ad");

    expect(await putDisplayName(send, token, "İkinci Ad")).toEqual({
      status: 409,
      body: { error: "display_name_already_set" },
    });
    expect(await getProfile(send, token)).toEqual({
      status: 200,
      body: { displayName: "İlk Ad" },
    });
  });

  it("accepts exactly one of two concurrent first names", async () => {
    const { token } = await newSession();

    const results = await Promise.all([
      putDisplayName(send, token, "Birinci"),
      putDisplayName(send, token, "İkinci"),
    ]);

    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    const [winner, loser] = results.sort((a, b) => a.status - b.status);
    expect(loser.body).toEqual({ error: "display_name_already_set" });
    expect(await getProfile(send, token)).toEqual(winner);
  });
});

describe("profile session", () => {
  it("accepts the session cookie on both endpoints", async () => {
    const { cookie } = await newSession();
    const saved = { status: 200, body: { displayName: "Çerezli" } };

    expect(
      await requestJson(send, "/api/profile/display-name", {
        method: "PUT",
        headers: { cookie },
        body: { displayName: "Çerezli" },
      })
    ).toEqual(saved);
    expect(
      await requestJson(send, "/api/profile", { headers: { cookie } })
    ).toEqual(saved);
  });

  it.each<[string, Record<string, string>]>([
    ["no session", {}],
    ["an invalid token", { authorization: "Bearer gecersiz-belirtec" }],
  ])("returns 401 from both endpoints with %s", async (_case, headers) => {
    const read = await requestJson(send, "/api/profile", { headers });
    const write = await requestJson(send, "/api/profile/display-name", {
      method: "PUT",
      headers,
      body: { displayName: "Oturumsuz" },
    });

    expect([read.status, write.status]).toEqual([401, 401]);
  });
});
