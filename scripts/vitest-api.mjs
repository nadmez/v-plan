import { once } from "node:events";
import { createAdaptorServer } from "@hono/node-server";

const trialEmails = ["oyuncu1@vplan.local", "oyuncu2@vplan.local"];

/** Lets the sign-in and sign-out tests reach the welcome state directly. */
async function nameTrialAccounts(pool) {
  await pool.query(
    `INSERT INTO player_profile (user_id, display_name)
     SELECT id, name FROM "user" WHERE email = ANY($1)
     ON CONFLICT (user_id) DO NOTHING`,
    [trialEmails]
  );
}

async function closeServer(server) {
  const closed = new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  server.closeAllConnections();
  await closed;
}

export default async function setup(project) {
  let app;
  let authPool;
  const server = createAdaptorServer({
    fetch: (request) =>
      app?.fetch(request) ?? new Response(null, { status: 503 }),
  });
  const teardown = async () => {
    try {
      await closeServer(server);
    } finally {
      await authPool?.end();
    }
  };

  const host = "127.0.0.1";
  server.listen(0, host);
  await once(server, "listening");

  const apiUrl = `http://${host}:${server.address().port}`;
  process.env.DATABASE_URL = project.config.env.DATABASE_URL;
  process.env.BETTER_AUTH_URL = apiUrl;
  process.env.BETTER_AUTH_SECRET = "vplan-vitest-only-not-a-deployment-secret";

  try {
    ({ app } = await import("../server/app.js"));
    ({ authPool } = await import("../lib/auth.js"));
    const { migrateAppTables } = await import("../server/db/migrate.js");
    await migrateAppTables(authPool);
    await nameTrialAccounts(authPool);
    project.provide("apiUrl", apiUrl);
  } catch (error) {
    await teardown();
    throw error;
  }

  return teardown;
}
