import { CONNECTION_ERROR, requestApi, type ApiResponse } from "./api";

const NAME_REQUIRED_ERROR = "Görünen ad gerekli.";
const SAVE_ERROR = "Görünen ad kaydedilemedi. Yeniden deneyin.";

type Failure = { ok: false; message: string };
export type ProfileResult = { ok: true; displayName: string | null } | Failure;
export type SaveDisplayNameResult = { ok: true } | Failure;

export async function loadProfile(): Promise<ProfileResult> {
  try {
    const { ok, body } = await requestApi("/api/profile");
    if (ok) {
      const { displayName } = body as { displayName: string | null };
      return { ok: true, displayName };
    }
  } catch {
    // No answer: reported below, like an answer without a profile.
  }
  return { ok: false, message: CONNECTION_ERROR };
}

function isAlreadySet({ body }: ApiResponse): boolean {
  const error = (body as { error?: unknown } | null)?.error;
  return error === "display_name_already_set";
}

export async function saveDisplayName(
  displayName: string
): Promise<SaveDisplayNameResult> {
  if (!displayName.trim()) {
    return { ok: false, message: NAME_REQUIRED_ERROR };
  }

  try {
    const response = await requestApi("/api/profile/display-name", {
      method: "PUT",
      body: { displayName },
    });
    // An earlier save can succeed on the server while its answer is lost.
    return response.ok || isAlreadySet(response)
      ? { ok: true }
      : { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: CONNECTION_ERROR };
  }
}
