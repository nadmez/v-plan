/** Web and tests. Phones use uuid.native.ts. */
export function newUuid(): string {
  return crypto.randomUUID();
}
