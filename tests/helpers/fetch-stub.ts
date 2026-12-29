import { vi } from "vitest";

type Respond = (forward: () => Promise<Response>) => Promise<Response>;

/**
 * Replaces the answer to one API request; every other request stays real.
 * `forward` sends the matched request to the server. Undo with
 * vi.unstubAllGlobals().
 */
export function stubRequest(
  method: string,
  path: string,
  respond: Respond
): void {
  const realFetch = globalThis.fetch;
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = input instanceof Request ? input : null;
      const url = new URL(request?.url ?? String(input));
      const sentMethod = init?.method ?? request?.method ?? "GET";
      const forward = () => realFetch(input, init);
      return url.pathname === path && sentMethod.toUpperCase() === method
        ? respond(forward)
        : forward();
    }
  );
}

export const connectionFailure: Respond = async () => {
  throw new TypeError("Network request failed");
};

/** The server handles the request, but its answer never arrives. */
export const lostResponse: Respond = async (forward) => {
  await forward();
  throw new TypeError("Network request failed");
};
