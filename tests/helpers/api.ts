import type { Account } from "./accounts";

/** Matches Hono's `app.request`, so tests can use the app or real HTTP. */
export type Send = (
  path: string,
  init?: RequestInit
) => Response | Promise<Response>;

export type Session = { token: string; cookie: string };
export type ApiResult = { status: number; body: unknown };

type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

// Captured on import, so a fetch stub in a screen test does not affect it.
const realFetch = globalThis.fetch;

/** Sends to the API server that Vitest globalSetup started. */
export const sendHttp: Send = (path, init) =>
  realFetch(`${process.env.EXPO_PUBLIC_API_URL}${path}`, init);

export async function requestJson(
  send: Send,
  path: string,
  { method = "GET", body, headers = {} }: RequestOptions = {}
): Promise<ApiResult> {
  const response = await send(path, {
    method,
    headers:
      body === undefined
        ? headers
        : { "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  try {
    return { status: response.status, body: JSON.parse(text) };
  } catch {
    return { status: response.status, body: text };
  }
}

export function bearer(token: string): Record<string, string> {
  return { authorization: `Bearer ${token}` };
}

export async function openSession(
  send: Send,
  { email, password }: Account
): Promise<Session> {
  const response = await send("/api/auth/sign-in/email", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (response.status !== 200) {
    throw new Error(`Test sign-in failed with status ${response.status}`);
  }
  const { token } = (await response.json()) as { token: string };
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  return { token, cookie };
}

export function getProfile(send: Send, token: string): Promise<ApiResult> {
  return requestJson(send, "/api/profile", { headers: bearer(token) });
}

export function putDisplayName(
  send: Send,
  token: string,
  displayName: unknown
): Promise<ApiResult> {
  return requestJson(send, "/api/profile/display-name", {
    method: "PUT",
    headers: bearer(token),
    body: { displayName },
  });
}
