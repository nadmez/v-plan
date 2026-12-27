type SignInError = {
  message?: string;
  status?: number;
};

const CREDENTIAL_ERROR =
  "Giriş yapılamadı. E-posta veya parolayı kontrol edin.";
const CONNECTION_ERROR = "Bağlantı kurulamadı. Yeniden deneyin.";

export function signInErrorMessage(error: SignInError | null): string {
  if (!error) {
    return "";
  }

  const text = (error.message ?? "").toLowerCase();
  const isConnectionError =
    error.status === 0 ||
    text.includes("network") ||
    text.includes("fetch") ||
    text.includes("failed to fetch");

  return isConnectionError ? CONNECTION_ERROR : CREDENTIAL_ERROR;
}
