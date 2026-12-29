import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeAccountPool, createAccount } from "./helpers/accounts";
import { bearer, openSession } from "./helpers/api";

const webOrigin = "http://localhost:8081";
const lanWebOrigin = "http://192.168.0.6:8081";
const evilOrigin = "https://evil.example";

let send;
beforeAll(async () => {
  const { app } = await import("../server/app");
  send = (path, init) => app.request(path, init);
});
afterAll(closeAccountPool);

function corsHeaders(response) {
  return {
    allowOrigin: response.headers.get("access-control-allow-origin"),
    allowMethods: response.headers.get("access-control-allow-methods"),
    allowHeaders: response.headers.get("access-control-allow-headers"),
  };
}

describe("browser CORS for the local API", () => {
  it("answers a credential-less preflight for GET /api/matches from the Expo web origin", async () => {
    const response = await send("/api/matches", {
      method: "OPTIONS",
      headers: {
        origin: webOrigin,
        "access-control-request-method": "GET",
        "access-control-request-headers":
          "authorization,content-type,expo-origin",
      },
    });
    expect(response.status).toBe(204);
    const headers = corsHeaders(response);
    expect(headers.allowOrigin).toBe(webOrigin);
    expect(headers.allowMethods?.toUpperCase()).toContain("GET");
    expect(headers.allowHeaders?.toLowerCase()).toContain("authorization");
    expect(headers.allowHeaders?.toLowerCase()).toContain("expo-origin");
  });

  it("lets the Expo web origin read the signed-in upcoming match list", async () => {
    const { token } = await openSession(send, await createAccount());
    const response = await send("/api/matches", {
      headers: {
        ...bearer(token),
        origin: webOrigin,
        "expo-origin": "vplan://",
      },
    });
    expect(response.status).toBe(200);
    expect(corsHeaders(response).allowOrigin).toBe(webOrigin);
    const body = await response.json();
    expect(Array.isArray(body.matches)).toBe(true);
  });

  it("lets a LAN Expo web origin sign in and read the profile", async () => {
    const account = await createAccount();
    const signIn = await send("/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        origin: lanWebOrigin,
        "content-type": "application/json",
        "expo-origin": "vplan://",
      },
      body: JSON.stringify({
        email: account.email,
        password: account.password,
      }),
    });
    expect(signIn.status).toBe(200);
    expect(corsHeaders(signIn).allowOrigin).toBe(lanWebOrigin);
    const { token } = await signIn.json();
    const profile = await send("/api/profile", {
      headers: {
        ...bearer(token),
        origin: lanWebOrigin,
      },
    });
    expect(profile.status).toBe(200);
    expect(corsHeaders(profile).allowOrigin).toBe(lanWebOrigin);
  });

  it("does not expose API responses to an untrusted browser origin", async () => {
    const response = await send("/api/health", {
      headers: { origin: evilOrigin },
    });
    expect(response.status).toBe(200);
    expect(corsHeaders(response).allowOrigin).not.toBe(evilOrigin);
    expect(corsHeaders(response).allowOrigin).not.toBe("*");
  });
});
