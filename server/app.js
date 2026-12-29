import "./load-env.js";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { auth } from "../lib/auth.js";
import { matches } from "./matches.js";
import { profile } from "./profile.js";
/** Expo web on this computer or the local Wi-Fi; native Expo Go does not use CORS. */
function localWebOrigin(origin) {
  if (
    origin === "http://localhost:8081" ||
    origin === "http://127.0.0.1:8081" ||
    /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:8081$/.test(origin)
  ) {
    return origin;
  }
  return null;
}
export const app = new Hono();
app.use(
  "/api/*",
  cors({
    origin: localWebOrigin,
    allowHeaders: ["Authorization", "Content-Type", "expo-origin"],
    allowMethods: ["GET", "HEAD", "PUT", "POST", "PATCH", "DELETE", "OPTIONS"],
  })
);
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
