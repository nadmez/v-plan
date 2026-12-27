import { describe, expect, it } from "vitest";

describe("trial account session", () => {
  it("signs in a seeded trial account with email and password", async () => {
    const { app } = await import("../server/app");
    const response = await app.request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "oyuncu1@vplan.local",
        password: "Deneme1234",
      }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.user.email).toBe("oyuncu1@vplan.local");
  });

  it("rejects a wrong password without creating a session", async () => {
    const { app } = await import("../server/app");
    const response = await app.request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "oyuncu1@vplan.local",
        password: "yanlis-parola",
      }),
    });

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects public sign-up", async () => {
    const { app } = await import("../server/app");
    const response = await app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Yeni",
        email: "yeni@vplan.local",
        password: "Deneme1234",
      }),
    });

    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it("returns the signed-in user for a protected session check", async () => {
    const { app } = await import("../server/app");
    const signIn = await app.request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "oyuncu1@vplan.local",
        password: "Deneme1234",
      }),
    });
    const cookie = signIn.headers.get("set-cookie");
    expect(cookie).toBeTruthy();

    const session = await app.request("/api/session", {
      headers: { cookie: cookie ?? "" },
    });
    expect(session.status).toBe(200);
    const body = await session.json();
    expect(body.user.email).toBe("oyuncu1@vplan.local");
  });

  it("rejects a protected session check without a cookie", async () => {
    const { app } = await import("../server/app");
    const session = await app.request("/api/session");
    expect(session.status).toBe(401);
  });
});
