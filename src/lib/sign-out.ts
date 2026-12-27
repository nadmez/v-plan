function apiBaseUrls(): string[] {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
  const urls = [
    configured,
    "http://127.0.0.1:3000",
    "http://192.168.0.8:3000",
  ].filter((url): url is string => Boolean(url));

  return [...new Set(urls)];
}

async function postSignOut(baseUrl: string): Promise<Response> {
  return fetch(`${baseUrl}/api/auth/sign-out`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "expo-origin": "vplan://",
    },
    body: JSON.stringify({}),
  });
}

export async function signOut(): Promise<void> {
  for (const baseUrl of apiBaseUrls()) {
    try {
      await postSignOut(baseUrl);
      return;
    } catch {
      // Connection failure: try the next API URL, then still sign out locally.
    }
  }
}
