import {
  Children,
  cloneElement,
  createContext,
  createElement,
  Fragment,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { expect, vi } from "vitest";

import { loadDefault } from "./match-screens";
import { renderScreen, unmountScreen, visibleText } from "./screen";

type Href =
  string | { pathname: string; params?: Record<string, string | number> };

type Entry = {
  key: number;
  path: string;
  params: Record<string, string>;
  element: HTMLDivElement;
};

type ScreenContextValue = {
  params: Record<string, string>;
  path: string;
  focused: boolean;
  navigation: ReturnType<typeof screenNavigation>;
};

const ScreenContext = createContext<ScreenContextValue | null>(null);

let stack: Entry[] = [];
let nextKey = 0;
let active = false;
let hiddenRoot: HTMLDivElement | null = null;
let screens: { detail: ComponentType; edit: ComponentType } | null = null;
let initialParams: Record<string, string> = {};
const listeners = new Set<() => void>();
const focusListeners = new Map<
  number,
  Set<{ event: string; callback: () => void }>
>();

export const navigationCalls: { action: string; path: string }[] = [];

function parseHref(href: Href): Pick<Entry, "path" | "params"> {
  let pathname: string;
  const params: Record<string, string> = {};
  if (typeof href === "string") {
    const url = new URL(href, "http://vplan.local");
    pathname = url.pathname;
    url.searchParams.forEach((value, key) => {
      params[key] = value;
    });
  } else {
    pathname = href.pathname;
    for (const [key, value] of Object.entries(href.params ?? {})) {
      const placeholder = `[${key}]`;
      if (pathname.includes(placeholder)) {
        pathname = pathname.replace(placeholder, String(value));
      } else {
        params[key] = String(value);
      }
    }
  }
  const match = /^\/matches\/([^/]+)(\/edit)?\/?$/.exec(pathname);
  if (match) {
    params.id = decodeURIComponent(match[1]);
  }
  return { path: pathname, params };
}

function entry(href: Href): Entry {
  const element = document.createElement("div");
  return { key: nextKey++, ...parseHref(href), element };
}

function setStack(next: Entry[]): void {
  const previous = stack[stack.length - 1];
  stack = next;
  const current = stack[stack.length - 1];
  if (previous?.key !== current?.key) {
    if (previous) emit(previous.key, "blur");
    if (current) emit(current.key, "focus");
  }
  listeners.forEach((listener) => listener());
}

function emit(key: number, event: string): void {
  focusListeners.get(key)?.forEach((listener) => {
    if (listener.event === event) listener.callback();
  });
}

function go(
  action: "push" | "replace" | "navigate" | "dismissTo" | "back",
  href?: Href
): void {
  const target = href === undefined ? null : parseHref(href);
  navigationCalls.push({ action, path: target?.path ?? "" });
  if (!active) return;

  if (action === "back") {
    if (stack.length > 1) setStack(stack.slice(0, -1));
    return;
  }
  if (href === undefined || !target) return;

  const current = stack[stack.length - 1];
  if (action === "push") {
    setStack([...stack, entry(href)]);
  } else if (action === "replace") {
    setStack([...stack.slice(0, -1), entry(href)]);
  } else if (action === "dismissTo") {
    const index = findLast(target.path);
    setStack(
      index >= 0
        ? [...stack.slice(0, index), { ...stack[index], params: target.params }]
        : [...stack.slice(0, -1), entry(href)]
    );
  } else if (current?.path === target.path) {
    setStack([...stack.slice(0, -1), { ...current, params: target.params }]);
  } else {
    setStack([...stack, entry(href)]);
  }
}

function findLast(path: string): number {
  for (let index = stack.length - 1; index >= 0; index--) {
    if (stack[index].path === path) return index;
  }
  return -1;
}

export const router = {
  push: (href: Href) => go("push", href),
  replace: (href: Href) => go("replace", href),
  navigate: (href: Href, options?: { pop?: boolean }) => {
    if (active && options?.pop) {
      const target = parseHref(href);
      const index = findLast(target.path);
      if (index >= 0) {
        go("dismissTo", href);
        return;
      }
    }
    go("navigate", href);
  },
  dismissTo: (href: Href) => go("dismissTo", href),
  back: () => go("back"),
  dismiss: () => go("back"),
  canGoBack: () => stack.length > 1,
  canDismiss: () => stack.length > 1,
  setParams: (params: Record<string, string>) => {
    const current = stack[stack.length - 1];
    if (current) {
      setStack([
        ...stack.slice(0, -1),
        { ...current, params: { ...current.params, ...params } },
      ]);
    }
  },
};

function screenNavigation(key: number) {
  return {
    addListener(event: string, callback: () => void) {
      const listener = { event, callback };
      if (!focusListeners.has(key)) focusListeners.set(key, new Set());
      focusListeners.get(key)!.add(listener);
      return () => {
        focusListeners.get(key)?.delete(listener);
      };
    },
    isFocused: () => stack[stack.length - 1]?.key === key,
    goBack: router.back,
    navigate: router.navigate,
    setOptions: vi.fn(),
    setParams: router.setParams,
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getStack = () => stack;

function useScreenParams(): Record<string, string> {
  return useContext(ScreenContext)?.params ?? initialParams;
}

function useFocusEffect(effect: () => void | (() => void)): void {
  const focused = useContext(ScreenContext)?.focused ?? true;
  useEffect(() => {
    if (focused) {
      const cleanup = effect();
      return typeof cleanup === "function" ? cleanup : undefined;
    }
  }, [effect, focused]);
}

function useIsFocused(): boolean {
  return useContext(ScreenContext)?.focused ?? true;
}

function useNavigation() {
  const context = useContext(ScreenContext);
  return context?.navigation;
}

function Redirect({ href }: { href: Href }) {
  const path = parseHref(href).path;
  useEffect(() => {
    router.replace(href);
    // The redirect happens once for each destination.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return null;
}

function Link({
  href,
  children,
  asChild,
  replace,
}: {
  href: Href;
  children: ReactNode;
  asChild?: boolean;
  replace?: boolean;
}) {
  const onPress = () => (replace ? router.replace(href) : router.push(href));
  if (asChild) {
    return cloneElement(
      Children.only(children) as ReactElement<{ onPress?: () => void }>,
      { onPress }
    );
  }
  return createElement("div", { role: "link", onClick: onPress }, children);
}

export function editRouterMock() {
  return {
    router,
    useRouter: () => router,
    useLocalSearchParams: useScreenParams,
    useGlobalSearchParams: useScreenParams,
    useFocusEffect,
    useIsFocused,
    useNavigation,
    usePathname: () => useContext(ScreenContext)?.path ?? "/",
    Redirect,
    Link,
    Stack: { Screen: () => null },
  };
}

function StackEntry({ item, focused }: { item: Entry; focused: boolean }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [navigation] = useState(() => screenNavigation(item.key));

  useLayoutEffect(() => {
    if (focused && anchor.current) {
      anchor.current.appendChild(item.element);
    } else if (hiddenRoot) {
      hiddenRoot.appendChild(item.element);
    }
  }, [focused, item.element]);

  const Screen = /^\/matches\/[^/]+\/edit$/.test(item.path)
    ? screens!.edit
    : /^\/matches\/[^/]+$/.test(item.path)
      ? screens!.detail
      : null;

  return createElement(
    "div",
    { ref: anchor },
    createPortal(
      createElement(
        ScreenContext.Provider,
        {
          value: {
            params: item.params,
            path: item.path,
            focused,
            navigation,
          },
        },
        Screen
          ? createElement(Screen)
          : createElement("div", null, `Sayfa ${item.path}`)
      ),
      item.element
    )
  );
}

function StackHost() {
  const entries = useSyncExternalStore(subscribe, getStack);
  return createElement(
    Fragment,
    null,
    "·",
    entries.map((item, index) =>
      createElement(StackEntry, {
        key: item.key,
        item,
        focused: index === entries.length - 1,
      })
    )
  );
}

export async function openRoute(path: string): Promise<void> {
  const edit = /^\/matches\/[^/]+\/edit$/.test(path);
  const editScreen = edit
    ? await loadDefault("src/screens/edit-match-screen")
    : await loadDefault("src/screens/edit-match-screen").catch(
        () => () => null
      );
  screens = {
    detail: await loadDefault("src/screens/match-detail-screen"),
    edit: editScreen,
  };
  hiddenRoot = document.createElement("div");
  hiddenRoot.hidden = true;
  document.body.appendChild(hiddenRoot);
  active = true;
  stack = [entry(path)];
  initialParams = stack[0].params;
  await renderScreen(StackHost);
}

export function currentPath(): string | undefined {
  return stack[stack.length - 1]?.path;
}

export function expectPath(path: string): void {
  expect(currentPath(), `görünen: ${visibleText()}`).toBe(path);
}

export function closeRoutes(): void {
  unmountScreen();
  hiddenRoot?.remove();
  hiddenRoot = null;
  stack = [];
  active = false;
  initialParams = {};
  navigationCalls.length = 0;
  focusListeners.clear();
}
