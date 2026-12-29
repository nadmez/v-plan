import { CONNECTION_ERROR, requestApi } from "./api";
import { rejectionErrors } from "./match-form";
const PUBLISH_ERROR = "Maç yayımlanamadı. Yeniden deneyin.";
const MATCHES_LOAD_ERROR = "Maçlar yüklenemedi. Yeniden deneyin.";
const AVAILABILITY_LOAD_ERROR = "Yer durumu yüklenemedi. Yeniden deneyin.";
const PARTICIPANTS_ERROR = "Katılımcılar yüklenemedi. Yeniden deneyin.";
export const CAPACITY_TEXT = "12 asil + 2 yedek";
function matchFromFields(match) {
  return {
    id: match.id,
    venue: match.venue,
    isOwner: match.isOwner === true,
    startsAt: new Date(match.startsAt),
    leaveDeadline: new Date(match.leaveDeadline),
    canceledAt: match.canceledAt ? new Date(match.canceledAt) : null,
  };
}
function matchFrom(body) {
  const { match } = body;
  return matchFromFields(match);
}
function availabilityFrom(data) {
  const myStatus =
    data.myStatus === "main" ||
    data.myStatus === "reserve" ||
    data.myStatus === "offer"
      ? data.myStatus
      : null;
  return {
    mainAvailable: data.mainAvailable,
    reserveAvailable: data.reserveAvailable,
    myStatus,
    offerExpiresAt:
      myStatus === "offer" && data.offerExpiresAt
        ? new Date(data.offerExpiresAt)
        : null,
  };
}
function upcomingMatchFrom(match) {
  return {
    ...matchFromFields(match),
    mainCapacity: match.mainCapacity,
    reserveCapacity: match.reserveCapacity,
    ...availabilityFrom(match),
  };
}
/** Loads current server-relative availability for a single match. */
export async function loadMatchAvailability(id) {
  let response;
  try {
    response = await requestApi(
      `/api/matches/${encodeURIComponent(id)}/availability`
    );
  } catch {
    return { status: "failed", message: CONNECTION_ERROR };
  }
  if (response.status === 401) {
    return { status: "unauthorized" };
  }
  if (!response.ok) {
    return { status: "failed", message: AVAILABILITY_LOAD_ERROR };
  }
  try {
    const body = response.body;
    const serverTime = new Date(body.serverTime);
    if (
      typeof body.mainAvailable !== "number" ||
      typeof body.reserveAvailable !== "number" ||
      Number.isNaN(serverTime.getTime())
    ) {
      return { status: "failed", message: AVAILABILITY_LOAD_ERROR };
    }
    return {
      status: "loaded",
      availability: availabilityFrom(body),
      serverTime,
    };
  } catch {
    return { status: "failed", message: AVAILABILITY_LOAD_ERROR };
  }
}
/** Loads upcoming uncanceled matches with server-relative availability. */
export async function loadUpcomingMatches() {
  let response;
  try {
    response = await requestApi("/api/matches");
  } catch {
    return { status: "failed", message: CONNECTION_ERROR };
  }
  if (response.status === 401) {
    return { status: "unauthorized" };
  }
  if (!response.ok) {
    return { status: "failed", message: MATCHES_LOAD_ERROR };
  }
  try {
    const body = response.body;
    const serverTime = new Date(body.serverTime);
    if (!Array.isArray(body.matches) || Number.isNaN(serverTime.getTime())) {
      return { status: "failed", message: MATCHES_LOAD_ERROR };
    }
    return {
      status: "loaded",
      matches: body.matches.map(upcomingMatchFrom),
      serverTime,
    };
  } catch {
    return { status: "failed", message: MATCHES_LOAD_ERROR };
  }
}
/** Remaining whole minutes (rounded up), or null when not positive. */
export function remainingOfferMinutes(offerExpiresAt, serverNowMs) {
  if (!offerExpiresAt) {
    return null;
  }
  const remainingMs = offerExpiresAt.getTime() - serverNowMs;
  if (remainingMs <= 0) {
    return null;
  }
  return Math.ceil(remainingMs / 60_000);
}
/**
 * Milliseconds until the earliest active offer changes displayed minute or
 * expires; returns 0 when already expired, null when no active offers exist.
 */
export function nextOfferTickMs(items, serverNowMs) {
  let next = null;
  for (const item of items) {
    if (item.myStatus !== "offer" || !item.offerExpiresAt) {
      continue;
    }
    const remainingMs = item.offerExpiresAt.getTime() - serverNowMs;
    if (remainingMs <= 0) {
      return 0;
    }
    const minutes = Math.ceil(remainingMs / 60_000);
    const waitMs = remainingMs - (minutes - 1) * 60_000;
    if (next === null || waitMs < next) {
      next = waitMs;
    }
  }
  return next;
}
/** Written Turkish availability status following the approved priority order. */
export function describeMatchStatus(availability, serverNowMs) {
  if (availability.myStatus === "offer") {
    const minutes = remainingOfferMinutes(
      availability.offerExpiresAt,
      serverNowMs
    );
    return {
      label: "Asil yer teklifi",
      detail: minutes !== null ? `Kalan süre: ${minutes} dk` : null,
      tone: "offer",
    };
  }
  if (availability.myStatus === "main") {
    return { label: "Asil yerin kesinleşti", detail: null, tone: "main" };
  }
  if (availability.myStatus === "reserve") {
    return { label: "Yedek listesindesin", detail: null, tone: "reserve" };
  }
  if (availability.mainAvailable > 0) {
    return {
      label: `${availability.mainAvailable} asil yer açık`,
      detail: null,
      tone: "open",
    };
  }
  if (availability.reserveAvailable > 0) {
    return {
      label: `Asil dolu · ${availability.reserveAvailable} yedek yer açık`,
      detail: null,
      tone: "reserveOpen",
    };
  }
  return { label: "Dolu", detail: null, tone: "full" };
}
/** Repeating a request id returns the match that it already created. */
export async function publishMatch(
  requestId,
  { venue, startsAt, leaveDeadline }
) {
  try {
    const { ok, body } = await requestApi("/api/matches", {
      method: "POST",
      body: {
        requestId,
        venue,
        startsAt: startsAt.toISOString(),
        leaveDeadline: leaveDeadline.toISOString(),
      },
    });
    if (ok) {
      return { ok: true, match: matchFrom(body) };
    }
    const code = body?.error;
    return {
      ok: false,
      errors: rejectionErrors(code) ?? { form: PUBLISH_ERROR },
    };
  } catch {
    return { ok: false, errors: { form: CONNECTION_ERROR } };
  }
}
const UPDATE_ERROR = "Değişiklikler kaydedilemedi. Yeniden deneyin.";
const updateErrors = {
  match_started: "Başlamış maç düzenlenemez.",
  match_canceled: "İptal edilmiş maç düzenlenemez.",
  not_match_owner: "Bu maçı yalnızca sahibi düzenleyebilir.",
};
function updateRejection(code) {
  const fieldErrors = rejectionErrors(code);
  if (fieldErrors) {
    return fieldErrors;
  }
  if (typeof code === "string" && Object.hasOwn(updateErrors, code)) {
    return { form: updateErrors[code] };
  }
  return { form: UPDATE_ERROR };
}
const matchUpdateListeners = new Set();
/** Lets an open detail screen show the match that was just saved. */
export function subscribeToMatchUpdates(listener) {
  matchUpdateListeners.add(listener);
  return () => {
    matchUpdateListeners.delete(listener);
  };
}
export async function updateMatch(id, { venue, startsAt, leaveDeadline }) {
  try {
    const { ok, body } = await requestApi(
      `/api/matches/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: {
          venue,
          startsAt: startsAt.toISOString(),
          leaveDeadline: leaveDeadline.toISOString(),
        },
      }
    );
    if (ok) {
      const match = matchFrom(body);
      matchUpdateListeners.forEach((listener) => listener(match));
      return { ok: true, match };
    }
    const code = body?.error;
    return { ok: false, errors: updateRejection(code) };
  } catch {
    return { ok: false, errors: { form: CONNECTION_ERROR } };
  }
}
const CANCEL_ERROR = "Maç iptal edilemedi. Yeniden deneyin.";
const STARTED_CANCEL_ERROR = "Başlamış maç iptal edilemez.";
function cancelRejection(code) {
  return code === "match_started" ? STARTED_CANCEL_ERROR : CANCEL_ERROR;
}
export async function cancelMatch(id) {
  try {
    const { ok, body } = await requestApi(
      `/api/matches/${encodeURIComponent(id)}/cancel`,
      { method: "POST" }
    );
    if (ok) {
      const match = matchFrom(body);
      matchUpdateListeners.forEach((listener) => listener(match));
      return { ok: true, match };
    }
    const code = body?.error;
    return { ok: false, message: cancelRejection(code) };
  } catch {
    return { ok: false, message: CONNECTION_ERROR };
  }
}
export async function loadMatch(id) {
  try {
    const { ok, status, body } = await requestApi(
      `/api/matches/${encodeURIComponent(id)}`
    );
    if (ok) {
      return { status: "found", match: matchFrom(body) };
    }
    return { status: status === 404 ? "notFound" : "failed" };
  } catch {
    return { status: "failed" };
  }
}
function participantsFrom(items) {
  return items.map(({ id, displayName, confirmedAt }) => ({
    id,
    displayName,
    confirmedAt: new Date(confirmedAt),
  }));
}
const JOIN_ERROR = "Maça katılınamadı. Yeniden deneyin.";
const MAIN_FULL_ERROR = "Asil yer kalmadı.";
const DISPLAY_NAME_JOIN_ERROR = "Görünen ad gerekli.";
function joinRejection(code) {
  if (code === "main_full") {
    return MAIN_FULL_ERROR;
  }
  if (code === "display_name_required") {
    return DISPLAY_NAME_JOIN_ERROR;
  }
  if (code === "match_canceled" || code === "match_started") {
    return code;
  }
  return JOIN_ERROR;
}
/** Confirms a main spot. A repeat for the same account stays successful. */
export async function joinMatch(id) {
  let response;
  try {
    response = await requestApi(`/api/matches/${encodeURIComponent(id)}/join`, {
      method: "POST",
    });
  } catch {
    return { ok: false, status: "failed", message: CONNECTION_ERROR };
  }
  if (response.status === 401) {
    return { ok: false, status: "unauthorized" };
  }
  if (response.ok) {
    try {
      const body = response.body;
      const serverTime = new Date(body.serverTime);
      if (
        typeof body.mainAvailable !== "number" ||
        typeof body.reserveAvailable !== "number" ||
        Number.isNaN(serverTime.getTime())
      ) {
        return { ok: false, status: "failed", message: JOIN_ERROR };
      }
      return {
        ok: true,
        availability: availabilityFrom(body),
        serverTime,
      };
    } catch {
      return { ok: false, status: "failed", message: JOIN_ERROR };
    }
  }
  const code = response.body?.error;
  return {
    ok: false,
    status: "rejected",
    error: typeof code === "string" ? code : null,
    message: joinRejection(code),
  };
}
const LEAVE_ERROR = "Maçtan ayrılınamadı. Yeniden deneyin.";
const LEAVE_DEADLINE_PASSED = "Son ayrılma saati geçti";
function leaveRejection(code) {
  if (code === "leave_deadline_passed") {
    return LEAVE_DEADLINE_PASSED;
  }
  if (code === "match_canceled" || code === "match_started") {
    return code;
  }
  return LEAVE_ERROR;
}
/** Leaves a main spot. A repeat with no registration stays successful. */
export async function leaveMatch(id) {
  let response;
  try {
    response = await requestApi(
      `/api/matches/${encodeURIComponent(id)}/leave`,
      { method: "POST" }
    );
  } catch {
    return { ok: false, status: "failed", message: CONNECTION_ERROR };
  }
  if (response.status === 401) {
    return { ok: false, status: "unauthorized" };
  }
  if (response.ok) {
    try {
      const body = response.body;
      const serverTime = new Date(body.serverTime);
      if (
        typeof body.mainAvailable !== "number" ||
        typeof body.reserveAvailable !== "number" ||
        Number.isNaN(serverTime.getTime())
      ) {
        return { ok: false, status: "failed", message: LEAVE_ERROR };
      }
      return {
        ok: true,
        availability: availabilityFrom(body),
        serverTime,
      };
    } catch {
      return { ok: false, status: "failed", message: LEAVE_ERROR };
    }
  }
  const code = response.body?.error;
  return {
    ok: false,
    status: "rejected",
    error: typeof code === "string" ? code : null,
    message: leaveRejection(code),
  };
}
export async function loadParticipants(matchId) {
  let response;
  try {
    response = await requestApi(
      `/api/matches/${encodeURIComponent(matchId)}/participants`
    );
  } catch {
    return { status: "failed", message: CONNECTION_ERROR };
  }
  if (!response.ok) {
    return { status: "failed", message: PARTICIPANTS_ERROR };
  }
  try {
    const body = response.body;
    return {
      status: "loaded",
      participants: {
        main: participantsFrom(body.main),
        reserve: participantsFrom(body.reserve),
        offers: participantsFrom(body.offers),
      },
    };
  } catch {
    return { status: "failed", message: PARTICIPANTS_ERROR };
  }
}
