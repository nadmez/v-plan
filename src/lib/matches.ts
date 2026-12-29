import { CONNECTION_ERROR, requestApi, type ApiResponse } from "./api";
import {
  rejectionErrors,
  type MatchDetails,
  type MatchFormErrors,
} from "./match-form";

const PUBLISH_ERROR = "Maç yayımlanamadı. Yeniden deneyin.";
const MATCHES_LOAD_ERROR = "Maçlar yüklenemedi. Yeniden deneyin.";
const AVAILABILITY_LOAD_ERROR = "Yer durumu yüklenemedi. Yeniden deneyin.";
const PARTICIPANTS_ERROR = "Katılımcılar yüklenemedi. Yeniden deneyin.";

export const CAPACITY_TEXT = "12 asil + 2 yedek";

export type PlayerMatchStatus = "main" | "reserve" | "offer" | null;

export type Match = MatchDetails & {
  id: string;
  isOwner: boolean;
  canceledAt: Date | null;
};
export type MatchAvailability = {
  mainAvailable: number;
  reserveAvailable: number;
  myStatus: PlayerMatchStatus;
  offerExpiresAt: Date | null;
};
export type UpcomingMatch = Match &
  MatchAvailability & {
    mainCapacity: number;
    reserveCapacity: number;
  };
export type LoadUpcomingMatchesResult =
  | { status: "loaded"; matches: UpcomingMatch[]; serverTime: Date }
  | { status: "unauthorized" }
  | { status: "failed"; message: string };
export type LoadMatchAvailabilityResult =
  | { status: "loaded"; availability: MatchAvailability; serverTime: Date }
  | { status: "unauthorized" }
  | { status: "failed"; message: string };
export type PublishMatchResult =
  { ok: true; match: Match } | { ok: false; errors: MatchFormErrors };
export type LoadMatchResult =
  { status: "found"; match: Match } | { status: "notFound" | "failed" };

type MatchResponseFields = {
  id: string;
  venue: string;
  isOwner: boolean;
  canceledAt: string | null;
  startsAt: string;
  leaveDeadline: string;
};

type AvailabilityResponse = {
  mainAvailable: number;
  reserveAvailable: number;
  myStatus: PlayerMatchStatus;
  offerExpiresAt: string | null;
};

type UpcomingMatchResponse = MatchResponseFields &
  AvailabilityResponse & {
    mainCapacity: number;
    reserveCapacity: number;
  };

function matchFromFields(match: MatchResponseFields): Match {
  return {
    id: match.id,
    venue: match.venue,
    isOwner: match.isOwner === true,
    startsAt: new Date(match.startsAt),
    leaveDeadline: new Date(match.leaveDeadline),
    canceledAt: match.canceledAt ? new Date(match.canceledAt) : null,
  };
}

function matchFrom(body: unknown): Match {
  const { match } = body as { match: MatchResponseFields };
  return matchFromFields(match);
}

function availabilityFrom(data: AvailabilityResponse): MatchAvailability {
  const myStatus: PlayerMatchStatus =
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

function upcomingMatchFrom(match: UpcomingMatchResponse): UpcomingMatch {
  return {
    ...matchFromFields(match),
    mainCapacity: match.mainCapacity,
    reserveCapacity: match.reserveCapacity,
    ...availabilityFrom(match),
  };
}

/** Loads current server-relative availability for a single match. */
export async function loadMatchAvailability(
  id: string
): Promise<LoadMatchAvailabilityResult> {
  let response: ApiResponse;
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
    const body = response.body as AvailabilityResponse & {
      serverTime: string;
    };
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
export async function loadUpcomingMatches(): Promise<LoadUpcomingMatchesResult> {
  let response: ApiResponse;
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
    const body = response.body as {
      matches: UpcomingMatchResponse[];
      serverTime: string;
    };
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
export function remainingOfferMinutes(
  offerExpiresAt: Date | null,
  serverNowMs: number
): number | null {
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
export function nextOfferTickMs(
  items: Pick<MatchAvailability, "myStatus" | "offerExpiresAt">[],
  serverNowMs: number
): number | null {
  let next: number | null = null;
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

export type MatchStatusDisplay = {
  label: string;
  detail: string | null;
  tone: "offer" | "main" | "reserve" | "open" | "reserveOpen" | "full";
};

/** Written Turkish availability status following the approved priority order. */
export function describeMatchStatus(
  availability: MatchAvailability,
  serverNowMs: number
): MatchStatusDisplay {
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
  requestId: string,
  { venue, startsAt, leaveDeadline }: MatchDetails
): Promise<PublishMatchResult> {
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
    const code = (body as { error?: unknown } | null)?.error;
    return {
      ok: false,
      errors: rejectionErrors(code) ?? { form: PUBLISH_ERROR },
    };
  } catch {
    return { ok: false, errors: { form: CONNECTION_ERROR } };
  }
}

const UPDATE_ERROR = "Değişiklikler kaydedilemedi. Yeniden deneyin.";

const updateErrors: Record<string, string> = {
  match_started: "Başlamış maç düzenlenemez.",
  match_canceled: "İptal edilmiş maç düzenlenemez.",
  not_match_owner: "Bu maçı yalnızca sahibi düzenleyebilir.",
};

function updateRejection(code: unknown): MatchFormErrors {
  const fieldErrors = rejectionErrors(code);
  if (fieldErrors) {
    return fieldErrors;
  }
  if (typeof code === "string" && Object.hasOwn(updateErrors, code)) {
    return { form: updateErrors[code] };
  }
  return { form: UPDATE_ERROR };
}

const matchUpdateListeners = new Set<(match: Match) => void>();

/** Lets an open detail screen show the match that was just saved. */
export function subscribeToMatchUpdates(
  listener: (match: Match) => void
): () => void {
  matchUpdateListeners.add(listener);
  return () => {
    matchUpdateListeners.delete(listener);
  };
}

export async function updateMatch(
  id: string,
  { venue, startsAt, leaveDeadline }: MatchDetails
): Promise<PublishMatchResult> {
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
    const code = (body as { error?: unknown } | null)?.error;
    return { ok: false, errors: updateRejection(code) };
  } catch {
    return { ok: false, errors: { form: CONNECTION_ERROR } };
  }
}

const CANCEL_ERROR = "Maç iptal edilemedi. Yeniden deneyin.";
const STARTED_CANCEL_ERROR = "Başlamış maç iptal edilemez.";

export type CancelMatchResult =
  { ok: true; match: Match } | { ok: false; message: string };

function cancelRejection(code: unknown): string {
  return code === "match_started" ? STARTED_CANCEL_ERROR : CANCEL_ERROR;
}

export async function cancelMatch(id: string): Promise<CancelMatchResult> {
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
    const code = (body as { error?: unknown } | null)?.error;
    return { ok: false, message: cancelRejection(code) };
  } catch {
    return { ok: false, message: CONNECTION_ERROR };
  }
}

export async function loadMatch(id: string): Promise<LoadMatchResult> {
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

export type Participant = {
  id: string;
  displayName: string;
  confirmedAt: Date;
};

export type Participants = {
  main: Participant[];
  reserve: Participant[];
  offers: Participant[];
};

export type LoadParticipantsResult =
  | { status: "loaded"; participants: Participants }
  | { status: "failed"; message: string };

type ParticipantResponse = Omit<Participant, "confirmedAt"> & {
  confirmedAt: string;
};

function participantsFrom(items: ParticipantResponse[]): Participant[] {
  return items.map(({ id, displayName, confirmedAt }) => ({
    id,
    displayName,
    confirmedAt: new Date(confirmedAt),
  }));
}

export async function loadParticipants(
  matchId: string
): Promise<LoadParticipantsResult> {
  let response: ApiResponse;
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
    const body = response.body as Record<
      keyof Participants,
      ParticipantResponse[]
    >;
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
