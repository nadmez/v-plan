import { apiBaseUrls, CONNECTION_ERROR, sendJson, startSession } from "./api";

const CREDENTIAL_ERROR =
  "Giriş yapılamadı. E-posta veya parolayı kontrol edin.";

export type SignInResult = { ok: true } | { ok: false; message: string };

function isConnectionFailure(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return true;
  }

  const text = error.message.toLowerCase();
  return (
    error.name === "TypeError" ||
    text.includes("network") ||
    text.includes("fetch") ||
    text.includes("failed")
  );
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<SignInResult> {
  const trimmedEmail = email.trim();

  if (!trimmedEmail || !password) {
    return { ok: false, message: CREDENTIAL_ERROR };
  }

  let lastError: unknown;

  for (const baseUrl of apiBaseUrls()) {
    try {
      const response = await sendJson(baseUrl, "/api/auth/sign-in/email", {
        method: "POST",
        body: { email: trimmedEmail, password },
      });
      if (response.ok) {
        const { token } = response.body as { token: string };
        startSession({ baseUrl, token });
        return { ok: true };
      }
      return { ok: false, message: CREDENTIAL_ERROR };
    } catch (error) {
      lastError = error;
    }
  }

  if (isConnectionFailure(lastError)) {
    return { ok: false, message: CONNECTION_ERROR };
  }

  return { ok: false, message: CONNECTION_ERROR };
}
