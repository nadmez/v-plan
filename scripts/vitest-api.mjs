import { once } from "node:events";
import { createAdaptorServer } from "@hono/node-server";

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
    ({ app } = await import("../server/app"));
    ({ authPool } = await import("../lib/auth"));
    project.provide("apiUrl", apiUrl);
  } catch (error) {
    await teardown();
    throw error;
  }

  return teardown;
}
