import pg from "pg";
import { describe, expect, it } from "vitest";

const testDatabaseUrl = "postgres://vplan:vplan@127.0.0.1:54329/vplan_test";

describe("local test PostgreSQL", () => {
  it("runs two queries on separate connections at the same time", async () => {
    const first = new pg.Client({ connectionString: testDatabaseUrl });
    const second = new pg.Client({ connectionString: testDatabaseUrl });

    await first.connect();
    await second.connect();

    try {
      const [left, right] = await Promise.all([
        first.query("SELECT pg_backend_pid() AS pid"),
        second.query("SELECT pg_backend_pid() AS pid"),
      ]);

      expect(left.rows[0].pid).not.toBe(right.rows[0].pid);
    } finally {
      await first.end();
      await second.end();
    }
  });
});
