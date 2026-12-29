import { useSyncExternalStore } from "react";
import { hasSession, subscribeToSession } from "./api";
export function useSignedIn() {
  return useSyncExternalStore(subscribeToSession, hasSession, hasSession);
}
