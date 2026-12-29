import { HTTPException } from "hono/http-exception";

type ErrorStatus = 400 | 403 | 404 | 409;

/** Throw this to end the request with the body `{ "error": code }`. */
export function apiError(status: ErrorStatus, code: string): HTTPException {
  return new HTTPException(status, {
    message: code,
    res: Response.json({ error: code }),
  });
}
