import { endSession, sendJson } from "./api";

export async function signOut(): Promise<void> {
  const session = endSession();
  if (!session) {
    return;
  }

  try {
    await sendJson(session.baseUrl, "/api/auth/sign-out", {
      method: "POST",
      body: {},
      token: session.token,
    });
  } catch {
    // Connection failure: the user is still signed out on this phone.
  }
}
