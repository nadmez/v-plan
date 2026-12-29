import { apiError } from "./api-error";

const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Captures the date and time up to the minute, without the required zone.
const zonedTimePattern =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && uuidPattern.test(value);
}

/** Returns null unless the value is a real ISO-8601 time with a zone. */
function parseInstant(value: unknown): Date | null {
  const wallTime =
    typeof value === "string" && zonedTimePattern.exec(value)?.[1];
  if (!wallTime) {
    return null;
  }
  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) {
    return null;
  }
  // Date turns February 30 into March 2, so the written time must survive.
  const isRealTime = new Date(`${wallTime}Z`)
    .toISOString()
    .startsWith(wallTime);
  return isRealTime ? instant : null;
}

export function parseRequestId(value: unknown): string {
  if (!isUuid(value)) {
    throw apiError(400, "request_id_invalid");
  }
  return value;
}

/** Returns the trimmed venue. */
export function parseVenue(value: unknown): string {
  const venue = typeof value === "string" ? value.trim() : "";
  if (!venue) {
    throw apiError(400, "venue_required");
  }
  return venue;
}

export function parseStartsAt(value: unknown): Date {
  const startsAt = parseInstant(value);
  if (!startsAt) {
    throw apiError(400, "starts_at_invalid");
  }
  if (startsAt.getTime() <= Date.now()) {
    throw apiError(400, "starts_at_not_future");
  }
  return startsAt;
}

/** The deadline may be in the past, but it must be before the start. */
export function parseLeaveDeadline(value: unknown, startsAt: Date): Date {
  const leaveDeadline = parseInstant(value);
  if (!leaveDeadline) {
    throw apiError(400, "leave_deadline_invalid");
  }
  if (leaveDeadline.getTime() >= startsAt.getTime()) {
    throw apiError(400, "leave_deadline_not_before_start");
  }
  return leaveDeadline;
}
