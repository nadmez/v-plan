import "./load-env";

import { Hono } from "hono";
import { cors } from "hono/cors";

import { auth } from "../lib/auth";

export const app = new Hono();

app.use(
  "/api/*",
  cors({
    origin: (origin) => origin,
    credentials: true,
  })
);

app.all("/api/auth/*", (c) => auth.handler(c.req.raw));

app.get("/api/health", (c) => c.json({ ok: true }));

app.get("/api/session", async (c) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session) {
    return c.json({ error: "Oturum gerekli" }, 401);
  }

  return c.json({ user: session.user });
});
