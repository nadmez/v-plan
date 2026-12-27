import pg from "pg";
import { afterEach, describe, expect, it } from "vitest";

const openedClients: pg.Client[] = [];

function testDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is required for the local test PostgreSQL check"
    );
  }
  return url;
}

async function openConnection(): Promise<pg.Client> {
  const client = new pg.Client({ connectionString: testDatabaseUrl() });
  await client.connect();
  openedClients.push(client);
  return client;
}

async function currentDatabase(client: pg.Client): Promise<string> {
  const result = await client.query("SELECT current_database() AS name");
  return String(result.rows[0]?.name ?? "");
}

async function backendPid(client: pg.Client): Promise<number> {
  const result = await client.query("SELECT pg_backend_pid() AS pid");
  return Number(result.rows[0]?.pid);
}

async function postgresVersion(client: pg.Client): Promise<string> {
  const result = await client.query("SELECT version() AS version");
  return String(result.rows[0]?.version ?? "");
}

afterEach(async () => {
  while (openedClients.length > 0) {
    const client = openedClients.pop();
    if (client) {
      await client.end();
    }
  }
});

describe("local test PostgreSQL concurrent connections", () => {
  it("accepts a first connection to the local test database", async () => {
    const first = await openConnection();
    const databaseName = await currentDatabase(first);
    const version = await postgresVersion(first);

    expect(databaseName).toBe("vplan_test");
    expect(version).toMatch(/PostgreSQL/i);
  });

  it("accepts a second distinct connection while the first stays open", async () => {
    const first = await openConnection();
    const firstDatabase = await currentDatabase(first);
    const second = await openConnection();
    const secondDatabase = await currentDatabase(second);
    const firstPid = await backendPid(first);
    const secondPid = await backendPid(second);

    expect(firstDatabase).toBe("vplan_test");
    expect(secondDatabase).toBe("vplan_test");
    expect(firstPid).toBeGreaterThan(0);
    expect(secondPid).toBeGreaterThan(0);
    expect(secondPid).not.toBe(firstPid);
  });

  it("lets both open connections complete their own queries at the same time", async () => {
    const first = await openConnection();
    const second = await openConnection();

    const [firstResult, secondResult] = await Promise.all([
      first.query("SELECT current_database() AS name, pg_backend_pid() AS pid"),
      second.query(
        "SELECT current_database() AS name, pg_backend_pid() AS pid"
      ),
    ]);

    expect(firstResult.rows[0]?.name).toBe("vplan_test");
    expect(secondResult.rows[0]?.name).toBe("vplan_test");
    expect(Number(firstResult.rows[0]?.pid)).toBeGreaterThan(0);
    expect(Number(secondResult.rows[0]?.pid)).toBeGreaterThan(0);
    expect(Number(secondResult.rows[0]?.pid)).not.toBe(
      Number(firstResult.rows[0]?.pid)
    );
  });
});
