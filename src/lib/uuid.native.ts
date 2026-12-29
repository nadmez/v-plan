import { uuid } from "expo";

/** Hermes has no crypto.randomUUID, so this uses Expo's native generator. */
export function newUuid(): string {
  return uuid.v4();
}
