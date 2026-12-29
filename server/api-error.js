import { HTTPException } from "hono/http-exception";
/** Throw this to end the request with the body `{ "error": code }`. */
export function apiError(status, code) {
  return new HTTPException(status, {
    message: code,
    res: Response.json({ error: code }),
  });
}
