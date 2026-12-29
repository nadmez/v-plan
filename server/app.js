import "./load-env.js";
import { Hono } from "hono";
import { auth } from "../lib/auth.js";
import { matches } from "./matches.js";
import { profile } from "./profile.js";
export const app = new Hono();
app.get("/api/health", (c) => c.text("OK"));
app.get("/api/auth/get-session", async (c) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) {
    return c.json({ error: "Oturum gerekli" }, 401);
  }
  return c.json(session);
});
app.all("/api/auth/*", (c) => auth.handler(c.req.raw));
app.route("/api/profile", profile);
app.route("/api/matches", matches);
