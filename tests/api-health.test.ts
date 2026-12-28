import pg from "pg";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("returns 200 for GET /api/health without a session or PostgreSQL", async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "health-test-only-not-a-deployment-secret");
  vi.stubEnv("BETTER_AUTH_URL", "http://127.0.0.1:3000");
  vi.stubEnv(
    "DATABASE_URL",
    "postgres://vplan:vplan@health-test.invalid/vplan"
  );

  const connect = vi
    .spyOn(pg.Client.prototype, "connect")
    .mockImplementation(() => {
      throw new Error("PostgreSQL is unavailable");
    });
  const query = vi.spyOn(pg.Pool.prototype, "query").mockImplementation(() => {
    throw new Error("PostgreSQL is unavailable");
  });
  const { app } = await import("../server/app");

  const response = await app.request("/api/health", { method: "GET" });

  expect(connect).not.toHaveBeenCalled();
  expect(query).not.toHaveBeenCalled();
  expect(response.status).toBe(200);
});
