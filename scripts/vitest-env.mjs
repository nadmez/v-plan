import { inject } from "vitest";

const apiUrl = inject("apiUrl");
process.env.EXPO_PUBLIC_API_URL = apiUrl;
process.env.BETTER_AUTH_URL = apiUrl;

// Keep client fallbacks from reaching a separately running developer API.
const fetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.origin !== apiUrl) {
    throw new TypeError("Vitest fetch must use its local test API");
  }
  return fetch(input, init);
};
