import { createElement, Fragment } from "react";
import { expect, vi } from "vitest";
import { signInWithEmail } from "../../src/lib/sign-in";
import { createAccount } from "./accounts";
import { navigation } from "./native-modules";
import { button, press, renderScreen, visibleText, waitFor } from "./screen";
export const connectionError = "Bağlantı kurulamadı. Yeniden deneyin.";
export const englishCopy =
  /\b(match|venue|date|time|publish|deadline|leave|main|reserve|capacity|loading|retry|try|again|error|failed|required|invalid|future|not found|sign|session)\b/i;
/** Loads by a runtime path, so a missing screen fails only its own tests. */
export async function loadDefault(pathFromRoot) {
  const path = `../../${pathFromRoot}`;
  return (await import(/* @vite-ignore */ path)).default;
}
/** Opens the client session of a new account, as the sign-in screen does. */
export async function signInNewAccount() {
  const account = await createAccount();
  expect(await signInWithEmail(account.email, account.password)).toEqual({
    ok: true,
  });
  return account;
}
/**
 * Mounts a screen from src/screens. The dot is always there, because
 * renderScreen waits for text and a redirecting screen shows none.
 */
export async function openScreen(name) {
  const Screen = await loadDefault(`src/screens/${name}`);
  await renderScreen(() =>
    createElement(Fragment, null, createElement(Screen), "·")
  );
}
/** Every address that the screen went to, in no particular order. */
export function destinations() {
  const { push, replace, navigate } = navigation.router;
  return [push, replace, navigate].flatMap((go) =>
    go.mock.calls.map(([href]) => href)
  );
}
/** Call in afterEach. */
export function resetNavigation() {
  navigation.params = {};
  Object.values(navigation.router).forEach((go) => go.mockClear());
}
/** Like `watch`, but can start before the screen is mounted. */
export function watchPage(condition) {
  let seen = condition();
  new MutationObserver(() => {
    seen ||= condition();
  }).observe(document.body, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  return () => seen;
}
export function isDisabled(label) {
  return button(label)?.matches(":disabled, [aria-disabled='true']") ?? false;
}
/** For a control that a finished request enables again. */
export async function pressWhenEnabled(label) {
  await waitFor(() => {
    expect(button(label), `düğme yok: ${visibleText()}`).toBeDefined();
    expect(isDisabled(label), `"${label}" devre dışı`).toBe(false);
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  await press(label);
}
/**
 * Collects the JSON bodies sent to one address. Call after stubRequest, which
 * it wraps; vi.unstubAllGlobals() removes both.
 */
export function recordBodies(method, path) {
  const bodies = [];
  const currentFetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.pathname === path && init?.method === method) {
      bodies.push(JSON.parse(String(init.body)));
    }
    return currentFetch(input, init);
  });
  return bodies;
}
/** A stubRequest answer that reaches the server only after `release()`. */
export function heldResponse() {
  let release = () => {};
  const released = new Promise((resolve) => {
    release = resolve;
  });
  const respond = async (forward) => {
    await released;
    return forward();
  };
  return { respond, release };
}
export const sessionExpired = async () =>
  Response.json({ error: "session_required" }, { status: 401 });
