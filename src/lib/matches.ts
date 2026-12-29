import { CONNECTION_ERROR, requestApi, type ApiResponse } from "./api";
import {
  rejectionErrors,
  type MatchDetails,
  type MatchFormErrors,
} from "./match-form";

const PUBLISH_ERROR = "Maç yayımlanamadı. Yeniden deneyin.";
const PARTICIPANTS_ERROR = "Katılımcılar yüklenemedi. Yeniden deneyin.";

export const CAPACITY_TEXT = "12 asil + 2 yedek";

export type Match = MatchDetails & {
  id: string;
  isOwner: boolean;
  canceledAt: Date | null;
};
export type PublishMatchResult =
  { ok: true; match: Match } | { ok: false; errors: MatchFormErrors };
export type LoadMatchResult =
  { status: "found"; match: Match } | { status: "notFound" | "failed" };

function matchFrom(body: unknown): Match {
  const { match } = body as {
    match: {
      id: string;
      venue: string;
      isOwner: boolean;
      canceledAt: string | null;
    } & Record<"startsAt" | "leaveDeadline", string>;
  };
  return {
    id: match.id,
    venue: match.venue,
    isOwner: match.isOwner === true,
    startsAt: new Date(match.startsAt),
    leaveDeadline: new Date(match.leaveDeadline),
    canceledAt: match.canceledAt ? new Date(match.canceledAt) : null,
  };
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
