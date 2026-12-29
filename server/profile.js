import { Hono } from "hono";
import { authPool } from "../lib/auth.js";
import { requireSession } from "./session.js";
async function findDisplayName(userId) {
  const { rows } = await authPool.query(
    "SELECT display_name FROM player_profile WHERE user_id = $1",
    [userId]
  );
  return rows[0]?.display_name ?? null;
}
/**
 * Returns false when the account already has a name. One statement decides
 * this, so only one of two concurrent first saves can succeed.
 */
async function saveFirstDisplayName(userId, displayName) {
  const { rowCount } = await authPool.query(
    `INSERT INTO player_profile (user_id, display_name) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET display_name = EXCLUDED.display_name
     WHERE player_profile.display_name IS NULL`,
    [userId, displayName]
  );
  return rowCount === 1;
}
/** Returns the trimmed name, or an empty string when there is no usable one. */
function displayNameFrom(body) {
  if (typeof body !== "object" || body === null || !("displayName" in body)) {
    return "";
  }
  return typeof body.displayName === "string" ? body.displayName.trim() : "";
}
export const profile = new Hono();
profile.use(requireSession);
profile.get("/", async (c) =>
  c.json({ displayName: await findDisplayName(c.get("userId")) })
);
profile.put("/display-name", async (c) => {
  const body = await c.req.json().catch(() => null);
  const displayName = displayNameFrom(body);
  if (!displayName) {
    return c.json({ error: "display_name_required" }, 400);
  }
  if (!(await saveFirstDisplayName(c.get("userId"), displayName))) {
    return c.json({ error: "display_name_already_set" }, 409);
  }
  return c.json({ displayName });
});
