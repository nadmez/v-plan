export const CONNECTION_ERROR = "Bağlantı kurulamadı. Yeniden deneyin.";
let currentSession = null;
const sessionListeners = new Set();
export function apiBaseUrls() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
  const urls = [
    configured,
    "http://127.0.0.1:3000",
    "http://192.168.0.8:3000",
  ].filter((url) => Boolean(url));
  return [...new Set(urls)];
}
function setSession(session) {
  currentSession = session;
  sessionListeners.forEach((listener) => listener());
}
/** Keeps the session in memory only, with the server that opened it. */
export function startSession(session) {
  setSession(session);
}
export function hasSession() {
  return currentSession !== null;
}
/** Calls the listener when a session starts or ends; returns the undo. */
export function subscribeToSession(listener) {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}
/** Forgets the session and returns it, so the caller can revoke it. */
export function endSession() {
  const endedSession = currentSession;
  setSession(null);
  return endedSession;
}
function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
/** Rejects only when no complete answer arrives. A non-JSON body is null. */
export async function sendJson(
  baseUrl,
  path,
  { method = "GET", body, token } = {}
) {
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
export async function requestApi(path, request) {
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
