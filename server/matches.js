import { Hono } from "hono";
import { authPool } from "../lib/auth.js";
import { apiError } from "./api-error.js";
import {
  isUuid,
  parseLeaveDeadline,
  parseRequestId,
  parseStartsAt,
  parseVenue,
} from "./match-input.js";
import { requireSession } from "./session.js";
const mainCapacity = 12;
const reserveCapacity = 2;
const storedMatchColumns = `id, owner_id AS "ownerId", venue,
  starts_at AS "startsAt", leave_deadline AS "leaveDeadline",
  canceled_at AS "canceledAt"`;
/** Throws `match_not_found` for an unknown or malformed id. */
async function loadMatch(id) {
  // PostgreSQL would raise a cast error for a malformed id.
  if (!isUuid(id)) {
    throw apiError(404, "match_not_found");
  }
  const { rows } = await authPool.query(
    `SELECT ${storedMatchColumns} FROM "match" WHERE id = $1`,
    [id]
  );
  if (rows.length === 0) {
    throw apiError(404, "match_not_found");
  }
  return rows[0];
}
async function findPublishedMatch(ownerId, requestId) {
  const { rows } = await authPool.query(
    `SELECT ${storedMatchColumns} FROM "match"
     WHERE owner_id = $1 AND request_id = $2`,
    [ownerId, requestId]
  );
  return rows[0];
}
/**
 * Returns undefined when the owner already used this request id. The unique
 * constraint decides this, so concurrent repeats cannot add a second match.
 */
async function insertMatch(
  ownerId,
  requestId,
  { venue, startsAt, leaveDeadline }
) {
  const { rows } = await authPool.query(
    `INSERT INTO "match"
       (owner_id, request_id, venue, starts_at, leave_deadline)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (owner_id, request_id) DO NOTHING
     RETURNING ${storedMatchColumns}`,
    [ownerId, requestId, venue, startsAt, leaveDeadline]
  );
  return rows[0];
}
/** The shared `match` response shape. Must not reveal who the owner is. */
function toMatchResponse(match, viewerId) {
  return {
    id: match.id,
    venue: match.venue,
    startsAt: match.startsAt.toISOString(),
    leaveDeadline: match.leaveDeadline.toISOString(),
    mainCapacity,
    reserveCapacity,
    canceledAt: match.canceledAt?.toISOString() ?? null,
    isOwner: match.ownerId === viewerId,
  };
}
/** Returns no fields for malformed JSON or a body that is not an object. */
async function readFields(c) {
  const body = await c.req.json().catch(() => null);
  return typeof body === "object" && body !== null ? { ...body } : {};
}
function toAvailabilityFields(row) {
  return {
    mainAvailable: Math.max(
      0,
      mainCapacity - row.mainCount - row.activeOfferCount
    ),
    reserveAvailable: Math.max(0, reserveCapacity - row.reserveCount),
    myStatus: row.myStatus,
    offerExpiresAt:
      row.myStatus === "offer" && row.offerExpiresAt
        ? row.offerExpiresAt.toISOString()
        : null,
  };
}
async function readAvailability(queryable, matchId, viewerId, serverTime) {
  const { rows } = await queryable.query(
    `SELECT
       COUNT(id) FILTER (WHERE status = 'main')::int AS "mainCount",
       COUNT(id) FILTER (WHERE status = 'reserve')::int AS "reserveCount",
       COUNT(id) FILTER (
         WHERE status = 'offer' AND offer_expires_at > $2
       )::int AS "activeOfferCount",
       MAX(
         CASE
           WHEN user_id = $3 AND status = 'main' THEN 'main'
           WHEN user_id = $3 AND status = 'reserve' THEN 'reserve'
           WHEN user_id = $3 AND status = 'offer' AND offer_expires_at > $2
             THEN 'offer'
         END
       ) AS "myStatus",
       MAX(
         CASE
           WHEN user_id = $3 AND status = 'offer' AND offer_expires_at > $2
             THEN offer_expires_at
         END
       ) AS "offerExpiresAt"
     FROM match_registration
     WHERE match_id = $1`,
    [matchId, serverTime, viewerId]
  );
  return {
    ...toAvailabilityFields(rows[0]),
    serverTime: serverTime.toISOString(),
  };
}
async function hasDisplayName(queryable, userId) {
  const { rows } = await queryable.query(
    "SELECT display_name FROM player_profile WHERE user_id = $1",
    [userId]
  );
  return Boolean(rows[0]?.display_name?.trim());
}
function isActiveOffer(registration, serverTime) {
  return (
    registration.status === "offer" &&
    registration.offerExpiresAt !== null &&
    registration.offerExpiresAt.getTime() > serverTime.getTime()
  );
}
export const matches = new Hono();
matches.use(requireSession);
matches.get("/", async (c) => {
  const viewerId = c.get("userId");
  const serverTime = new Date();
  const { rows } = await authPool.query(
    `SELECT
       m.id,
       m.owner_id AS "ownerId",
       m.venue,
       m.starts_at AS "startsAt",
       m.leave_deadline AS "leaveDeadline",
       m.canceled_at AS "canceledAt",
       COUNT(r.id) FILTER (WHERE r.status = 'main')::int AS "mainCount",
       COUNT(r.id) FILTER (WHERE r.status = 'reserve')::int AS "reserveCount",
       COUNT(r.id) FILTER (
         WHERE r.status = 'offer' AND r.offer_expires_at > $1
       )::int AS "activeOfferCount",
       MAX(
         CASE
           WHEN r.user_id = $2 AND r.status = 'main' THEN 'main'
           WHEN r.user_id = $2 AND r.status = 'reserve' THEN 'reserve'
           WHEN r.user_id = $2 AND r.status = 'offer' AND r.offer_expires_at > $1
             THEN 'offer'
         END
       ) AS "myStatus",
       MAX(
         CASE
           WHEN r.user_id = $2 AND r.status = 'offer' AND r.offer_expires_at > $1
             THEN r.offer_expires_at
         END
       ) AS "offerExpiresAt"
     FROM "match" m
     LEFT JOIN match_registration r ON r.match_id = m.id
     WHERE m.canceled_at IS NULL AND m.starts_at > $1
     GROUP BY m.id
     ORDER BY m.starts_at ASC`,
    [serverTime, viewerId]
  );
  return c.json({
    matches: rows.map((row) => ({
      ...toMatchResponse(row, viewerId),
      ...toAvailabilityFields(row),
    })),
    serverTime: serverTime.toISOString(),
  });
});
matches.post("/", async (c) => {
  const ownerId = c.get("userId");
  const fields = await readFields(c);
  const requestId = parseRequestId(fields.requestId);
  // Before the other fields are checked: a late repeat must still succeed
  // when, for example, the start has passed since.
  const published = await findPublishedMatch(ownerId, requestId);
  if (published) {
    return c.json({ match: toMatchResponse(published, ownerId) });
  }
  const venue = parseVenue(fields.venue);
  const startsAt = parseStartsAt(fields.startsAt);
  const leaveDeadline = parseLeaveDeadline(fields.leaveDeadline, startsAt);
  const created = await insertMatch(ownerId, requestId, {
    venue,
    startsAt,
    leaveDeadline,
  });
  if (created) {
    return c.json({ match: toMatchResponse(created, ownerId) }, 201);
  }
  const concurrent = await findPublishedMatch(ownerId, requestId);
  if (!concurrent) {
    throw new Error("The match of a repeated publish request is missing");
  }
  return c.json({ match: toMatchResponse(concurrent, ownerId) });
});
matches.get("/:id", async (c) => {
  const match = await loadMatch(c.req.param("id"));
  return c.json({ match: toMatchResponse(match, c.get("userId")) });
});
matches.get("/:id/availability", async (c) => {
  const match = await loadMatch(c.req.param("id"));
  return c.json(
    await readAvailability(authPool, match.id, c.get("userId"), new Date())
  );
});
async function joinMainSpot(id, userId) {
  if (!isUuid(id)) {
    throw apiError(404, "match_not_found");
  }
  const client = await authPool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT ${storedMatchColumns} FROM "match" WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const match = rows[0];
    if (!match) {
      throw apiError(404, "match_not_found");
    }
    const serverTime = new Date();
    const existing = await client.query(
      `SELECT status, offer_expires_at AS "offerExpiresAt"
       FROM match_registration
       WHERE match_id = $1 AND user_id = $2`,
      [id, userId]
    );
    const registration = existing.rows[0];
    if (registration?.status === "main") {
      const availability = await readAvailability(
        client,
        id,
        userId,
        serverTime
      );
      await client.query("COMMIT");
      return { created: false, availability };
    }
    if (!(await hasDisplayName(client, userId))) {
      throw apiError(409, "display_name_required");
    }
    if (match.canceledAt !== null) {
      throw apiError(409, "match_canceled");
    }
    if (match.startsAt.getTime() <= serverTime.getTime()) {
      throw apiError(409, "match_started");
    }
    if (
      registration &&
      (registration.status === "reserve" ||
        isActiveOffer(registration, serverTime))
    ) {
      throw apiError(409, "already_registered");
    }
    const availabilityBefore = await readAvailability(
      client,
      id,
      userId,
      serverTime
    );
    if (availabilityBefore.mainAvailable === 0) {
      throw apiError(409, "main_full");
    }
    if (registration) {
      await client.query(
        `UPDATE match_registration
         SET status = 'main', confirmed_at = $3, offer_expires_at = NULL
         WHERE match_id = $1 AND user_id = $2`,
        [id, userId, serverTime]
      );
    } else {
      await client.query(
        `INSERT INTO match_registration
           (match_id, user_id, status, confirmed_at)
         VALUES ($1, $2, 'main', $3)`,
        [id, userId, serverTime]
      );
    }
    const availability = await readAvailability(client, id, userId, serverTime);
    await client.query("COMMIT");
    return { created: true, availability };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
matches.post("/:id/join", async (c) => {
  const joined = await joinMainSpot(c.req.param("id"), c.get("userId"));
  return c.json(joined.availability, joined.created ? 201 : 200);
});
async function leaveMainSpot(id, userId) {
  if (!isUuid(id)) {
    throw apiError(404, "match_not_found");
  }
  const client = await authPool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT ${storedMatchColumns} FROM "match" WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const match = rows[0];
    if (!match) {
      throw apiError(404, "match_not_found");
    }
    const serverTime = new Date();
    const existing = await client.query(
      `SELECT status FROM match_registration
       WHERE match_id = $1 AND user_id = $2`,
      [id, userId]
    );
    // Q-079: no main row means the account is already left.
    if (existing.rows[0]?.status === "main") {
      if (match.canceledAt !== null) {
        throw apiError(409, "match_canceled");
      }
      if (match.startsAt.getTime() <= serverTime.getTime()) {
        throw apiError(409, "match_started");
      }
      // Q-077: leave stays open at the exact deadline.
      if (serverTime.getTime() > match.leaveDeadline.getTime()) {
        throw apiError(409, "leave_deadline_passed");
      }
      await client.query(
        `DELETE FROM match_registration
         WHERE match_id = $1 AND user_id = $2 AND status = 'main'`,
        [id, userId]
      );
    }
    const availability = await readAvailability(client, id, userId, serverTime);
    await client.query("COMMIT");
    return availability;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
matches.post("/:id/leave", async (c) => {
  return c.json(await leaveMainSpot(c.req.param("id"), c.get("userId")));
});
function checkEditable(match, userId) {
  if (match.ownerId !== userId) {
    throw apiError(403, "not_match_owner");
  }
  if (match.canceledAt !== null) {
    throw apiError(409, "match_canceled");
  }
  if (match.startsAt.getTime() <= Date.now()) {
    throw apiError(409, "match_started");
  }
}
function updatedDetails(match, fields) {
  const venue = parseVenue(fields.venue);
  const startsAt = parseStartsAt(fields.startsAt);
  if (fields.leaveDeadline !== undefined) {
    return {
      venue,
      startsAt,
      leaveDeadline: parseLeaveDeadline(fields.leaveDeadline, startsAt),
    };
  }
  const leaveDeadline = new Date(
    match.leaveDeadline.getTime() +
      startsAt.getTime() -
      match.startsAt.getTime()
  );
  if (leaveDeadline.getTime() >= startsAt.getTime()) {
    throw apiError(400, "leave_deadline_not_before_start");
  }
  return { venue, startsAt, leaveDeadline };
}
async function updateMatch(id, userId, fields) {
  if (!isUuid(id)) {
    throw apiError(404, "match_not_found");
  }
  const client = await authPool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT ${storedMatchColumns} FROM "match" WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const match = rows[0];
    if (!match) {
      throw apiError(404, "match_not_found");
    }
    checkEditable(match, userId);
    const { venue, startsAt, leaveDeadline } = updatedDetails(match, fields);
    const updated = await client.query(
      `UPDATE "match"
       SET venue = $2, starts_at = $3, leave_deadline = $4
       WHERE id = $1
       RETURNING ${storedMatchColumns}`,
      [id, venue, startsAt, leaveDeadline]
    );
    await client.query(
      `UPDATE match_registration
       SET offer_expires_at = $2
       WHERE match_id = $1 AND status = 'offer' AND offer_expires_at > $2`,
      [id, startsAt]
    );
    await client.query("COMMIT");
    return updated.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
matches.patch("/:id", async (c) => {
  const userId = c.get("userId");
  const fields = await readFields(c);
  const updated = await updateMatch(c.req.param("id"), userId, fields);
  return c.json({ match: toMatchResponse(updated, userId) });
});
function checkCancelable(match, userId) {
  if (match.ownerId !== userId) {
    throw apiError(403, "not_match_owner");
  }
  // A repeated cancel returns the first time, even after the start.
  if (match.canceledAt !== null) {
    return;
  }
  if (match.startsAt.getTime() <= Date.now()) {
    throw apiError(409, "match_started");
  }
}
async function cancelMatch(id, userId) {
  if (!isUuid(id)) {
    throw apiError(404, "match_not_found");
  }
  const client = await authPool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT ${storedMatchColumns} FROM "match" WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const match = rows[0];
    if (!match) {
      throw apiError(404, "match_not_found");
    }
    checkCancelable(match, userId);
    if (match.canceledAt !== null) {
      await client.query("COMMIT");
      return match;
    }
    const updated = await client.query(
      `UPDATE "match"
       SET canceled_at = $2
       WHERE id = $1
       RETURNING ${storedMatchColumns}`,
      [id, new Date()]
    );
    await client.query("COMMIT");
    return updated.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
matches.post("/:id/cancel", async (c) => {
  const userId = c.get("userId");
  const canceled = await cancelMatch(c.req.param("id"), userId);
  return c.json({ match: toMatchResponse(canceled, userId) });
});
function participantsWithStatus(registrations, status) {
  return registrations
    .filter((registration) => registration.status === status)
    .map(({ id, displayName, confirmedAt }) => ({
      id,
      displayName,
      confirmedAt: confirmedAt.toISOString(),
    }));
}
matches.get("/:id/participants", async (c) => {
  const match = await loadMatch(c.req.param("id"));
  if (match.ownerId !== c.get("userId")) {
    throw apiError(403, "not_match_owner");
  }
  const { rows } = await authPool.query(
    `SELECT r.id, p.display_name AS "displayName",
            r.confirmed_at AS "confirmedAt", r.status
     FROM match_registration r
     LEFT JOIN player_profile p ON p.user_id = r.user_id
     WHERE r.match_id = $1
     ORDER BY r.confirmed_at ASC`,
    [match.id]
  );
  return c.json({
    main: participantsWithStatus(rows, "main"),
    reserve: participantsWithStatus(rows, "reserve"),
    offers: participantsWithStatus(rows, "offer"),
  });
});
