export const CONNECTION_ERROR = "Bağlantı kurulamadı. Yeniden deneyin.";

type Session = { baseUrl: string; token: string };
type ApiRequest = { method?: "GET" | "POST" | "PUT" | "PATCH"; body?: unknown };
export type ApiResponse = { ok: boolean; status: number; body: unknown };

let currentSession: Session | null = null;
const sessionListeners = new Set<() => void>();

export function apiBaseUrls(): string[] {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
  const urls = [
    configured,
    "http://127.0.0.1:3000",
    "http://192.168.0.8:3000",
  ].filter((url): url is string => Boolean(url));

  return [...new Set(urls)];
}

function setSession(session: Session | null): void {
  currentSession = session;
  sessionListeners.forEach((listener) => listener());
}

/** Keeps the session in memory only, with the server that opened it. */
export function startSession(session: Session): void {
  setSession(session);
}

export function hasSession(): boolean {
  return currentSession !== null;
}

/** Calls the listener when a session starts or ends; returns the undo. */
export function subscribeToSession(listener: () => void): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

/** Forgets the session and returns it, so the caller can revoke it. */
export function endSession(): Session | null {
  const endedSession = currentSession;
  setSession(null);
  return endedSession;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Rejects only when no complete answer arrives. A non-JSON body is null. */
export async function sendJson(
  baseUrl: string,
  path: string,
  { method = "GET", body, token }: ApiRequest & { token?: string } = {}
): Promise<ApiResponse> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    // The phone's cookie jar could otherwise send another account's session.
    credentials: "omit",
    headers: {
      "content-type": "application/json",
      "expo-origin": "vplan://",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  return {
    ok: response.ok,
    status: response.status,
    body: parseJson(await response.text()),
  };
}

/** Sends a request as the signed-in user. A 401 answer ends the session. */
export async function requestApi(
  path: string,
  request?: ApiRequest
): Promise<ApiResponse> {
  if (!currentSession) {
    throw new Error("An API request needs an open session");
  }
  const session = currentSession;
  const response = await sendJson(session.baseUrl, path, {
    ...request,
    token: session.token,
  });
  // A late answer to an old session must not end a newer one.
  if (response.status === 401 && session === currentSession) {
    endSession();
  }
  return response;
}
