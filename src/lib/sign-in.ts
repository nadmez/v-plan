const CREDENTIAL_ERROR =
  "Giriş yapılamadı. E-posta veya parolayı kontrol edin.";
const CONNECTION_ERROR = "Bağlantı kurulamadı. Yeniden deneyin.";

export type SignInResult = { ok: true } | { ok: false; message: string };

function apiBaseUrls(): string[] {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
  const urls = [
    configured,
    "http://127.0.0.1:3000",
    "http://192.168.0.8:3000",
  ].filter((url): url is string => Boolean(url));

  return [...new Set(urls)];
}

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

async function postSignIn(
  baseUrl: string,
  email: string,
  password: string
): Promise<Response> {
  return fetch(`${baseUrl}/api/auth/sign-in/email`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "expo-origin": "vplan://",
    },
    body: JSON.stringify({ email, password }),
  });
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
      const response = await postSignIn(baseUrl, trimmedEmail, password);
      if (response.ok) {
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
