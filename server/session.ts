import { createMiddleware } from "hono/factory";

import { auth } from "../lib/auth";

export type SessionEnv = { Variables: { userId: string } };

/** Answers 401 without a valid bearer token or cookie; else sets `userId`. */
export const requireSession = createMiddleware<SessionEnv>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!session) {
    return c.json({ error: "session_required" }, 401);
  }

  c.set("userId", session.user.id);
  await next();
});
