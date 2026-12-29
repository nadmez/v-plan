import { CONNECTION_ERROR, requestApi } from "./api";
const NAME_REQUIRED_ERROR = "Görünen ad gerekli.";
const SAVE_ERROR = "Görünen ad kaydedilemedi. Yeniden deneyin.";
export async function loadProfile() {
  try {
    const { ok, body } = await requestApi("/api/profile");
    if (ok) {
      const { displayName } = body;
      return { ok: true, displayName };
    }
  } catch {
    // No answer: reported below, like an answer without a profile.
  }
  return { ok: false, message: CONNECTION_ERROR };
}
function isAlreadySet({ body }) {
  const error = body?.error;
  return error === "display_name_already_set";
}
export async function saveDisplayName(displayName) {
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
