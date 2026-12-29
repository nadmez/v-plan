import { useSyncExternalStore } from "react";

import { hasSession, subscribeToSession } from "./api";

export function useSignedIn(): boolean {
  return useSyncExternalStore(subscribeToSession, hasSession, hasSession);
}
