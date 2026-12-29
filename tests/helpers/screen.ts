import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { expect, vi } from "vitest";

let root: Root | null = null;
let container: HTMLDivElement | null = null;

/** Mounts one screen inside PaperProvider. */
export async function renderScreen(Screen: ComponentType): Promise<void> {
  // Loaded here so that the react-native mock is active first.
  const { PaperProvider } = await import("react-native-paper");
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  root.render(createElement(PaperProvider, null, createElement(Screen)));
  await waitFor(() => expect(visibleText()).not.toBe(""));
}

export function unmountScreen(): void {
  root?.unmount();
  root = null;
  container?.remove();
  container = null;
}

export function visibleText(): string {
  return (container?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function elements(parent: Element | null, selector: string): HTMLElement[] {
  return Array.from(parent?.querySelectorAll<HTMLElement>(selector) ?? []);
}

function isLabelled(element: Element, label: string): boolean {
  return (
    element.getAttribute("aria-label") === label ||
    elements(element, "*").some((child) => child.textContent?.trim() === label)
  );
}

/** Finds an input by aria-label or by the label drawn in its own wrapper. */
export function field(label: string): HTMLInputElement | undefined {
  return elements(container, "input, textarea").find((input) => {
    let scope: Element = input;
    while (
      scope.parentElement &&
      scope.parentElement !== container &&
      elements(scope.parentElement, "input, textarea").length === 1
    ) {
      scope = scope.parentElement;
    }
    return (
      input.getAttribute("aria-label") === label || isLabelled(scope, label)
    );
  }) as HTMLInputElement | undefined;
}

export function button(label: string): HTMLElement | undefined {
  return elements(container, "button, [role='button']").find(
    (control) =>
      control.textContent?.trim() === label || isLabelled(control, label)
  );
}

/** Retries until the assertion passes. */
export function waitFor<T>(assertion: () => T): Promise<T> {
  return vi.waitFor(assertion, { timeout: 4000, interval: 20 });
}

async function nextTask(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

export async function fill(label: string, value: string): Promise<void> {
  const input = field(label);
  expect(input, `"${label}" alanı yok: ${visibleText()}`).toBeDefined();
  const prototype = Object.getPrototypeOf(input) as object;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(input, value);
  input!.dispatchEvent(new Event("input", { bubbles: true }));
  await nextTask();
}

export async function press(label: string): Promise<void> {
  const control = button(label);
  expect(control, `"${label}" düğmesi yok: ${visibleText()}`).toBeDefined();
  control!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTask();
}

/**
 * Checks a condition after every DOM change from now on. The returned function
 * tells whether it was ever true, so a short flash is not missed.
 */
export function watch(condition: () => boolean): () => boolean {
  let seen = condition();
  new MutationObserver(() => {
    seen ||= condition();
  }).observe(container!, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  return () => seen;
}

function largestSize(
  nodes: Element[],
  properties: ("minWidth" | "width" | "minHeight" | "height")[]
): number {
  const sizes = nodes.flatMap((node) => {
    const style = window.getComputedStyle(node);
    return properties.map((property) =>
      style[property].endsWith("px") ? Number.parseFloat(style[property]) : 0
    );
  });
  return Math.max(0, ...sizes);
}

/**
 * jsdom has no layout, so this reads the declared sizes. A control is as tall
 * as its tallest content, and is stretched to the width of its own wrapper.
 */
export function touchTarget(control: HTMLElement): {
  width: number;
  height: number;
} {
  const own = [control, ...elements(control, "*")];
  const wrapper = control.parentElement;
  return {
    width: largestSize(wrapper ? [wrapper, ...own] : own, [
      "minWidth",
      "width",
    ]),
    height: largestSize(own, ["minHeight", "height"]),
  };
}
